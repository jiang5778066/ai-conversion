import type { PostgrestError } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

import {
  deriveSubscriptionUpdateFromPaddleEvent,
  hasPaddleServerBillingEnv,
  readPaddleProPriceId,
  readPaddleWebhookSecret,
  verifyPaddleWebhookSignature
} from "@/features/billing/paddle";
import { createSupabaseAdminClient } from "@/features/supabase/admin";

export const runtime = "nodejs";

async function resolveWebhookUserId(
  admin: ReturnType<typeof createSupabaseAdminClient>,
  subscriptionId: string,
  customerId: string,
  directUserId: string | null
) {
  if (directUserId) {
    return directUserId;
  }

  const { data: subscription } = await admin
    .from("subscriptions")
    .select("user_id")
    .eq("provider_subscription_id", subscriptionId)
    .maybeSingle<{ user_id: string }>();

  if (subscription?.user_id) {
    return subscription.user_id;
  }

  const { data: customerSubscription } = await admin
    .from("subscriptions")
    .select("user_id")
    .eq("provider_customer_id", customerId)
    .maybeSingle<{ user_id: string }>();

  return customerSubscription?.user_id ?? null;
}

function isDuplicateKeyError(error: PostgrestError | null) {
  return error?.code === "23505";
}

export async function POST(request: Request) {
  if (!hasPaddleServerBillingEnv()) {
    return NextResponse.json({ error: "Paddle billing is not configured." }, { status: 503 });
  }

  const rawBody = await request.text();
  const signatureHeader = request.headers.get("Paddle-Signature");
  const webhookSecret = readPaddleWebhookSecret();

  if (!verifyPaddleWebhookSignature(rawBody, signatureHeader, webhookSecret)) {
    return NextResponse.json({ error: "Invalid Paddle webhook signature." }, { status: 400 });
  }

  const event = JSON.parse(rawBody) as {
    data?: Record<string, unknown>;
    event_id: string;
    event_type: string;
    occurred_at?: string;
  };
  const admin = createSupabaseAdminClient();
  const { error: eventInsertError } = await admin.from("billing_webhook_events").insert({
    event_id: event.event_id,
    event_type: event.event_type,
    payload: event,
    processed_at: new Date().toISOString(),
    provider: "paddle"
  });

  if (isDuplicateKeyError(eventInsertError)) {
    return NextResponse.json({ ok: true, duplicate: true });
  }

  if (eventInsertError) {
    throw new Error(eventInsertError.message);
  }

  const subscriptionUpdate = deriveSubscriptionUpdateFromPaddleEvent(event, readPaddleProPriceId());

  if (!subscriptionUpdate) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  const userId = await resolveWebhookUserId(
    admin,
    subscriptionUpdate.providerSubscriptionId,
    subscriptionUpdate.providerCustomerId,
    subscriptionUpdate.userId
  );

  if (!userId) {
    return NextResponse.json({ ok: true, ignored: true, reason: "unknown-user" }, { status: 202 });
  }

  const { error: upsertError } = await admin.from("subscriptions").upsert(
    {
      user_id: userId,
      plan: subscriptionUpdate.plan,
      status: subscriptionUpdate.status,
      provider: "paddle",
      provider_customer_id: subscriptionUpdate.providerCustomerId,
      provider_subscription_id: subscriptionUpdate.providerSubscriptionId,
      provider_price_id: subscriptionUpdate.providerPriceId,
      provider_status: subscriptionUpdate.providerStatus,
      current_period_end: subscriptionUpdate.currentPeriodEnd,
      cancel_at_period_end: subscriptionUpdate.cancelAtPeriodEnd,
      canceled_at: subscriptionUpdate.canceledAt,
      last_event_at: subscriptionUpdate.lastEventAt,
      raw_provider_snapshot: subscriptionUpdate.rawProviderSnapshot
    },
    {
      onConflict: "user_id"
    }
  );

  if (upsertError) {
    throw new Error(upsertError.message);
  }

  return NextResponse.json({ ok: true });
}
