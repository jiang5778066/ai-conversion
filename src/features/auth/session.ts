import type { User } from "@supabase/supabase-js";

import type { SubscriptionStatus } from "../billing/types";
import { hasSupabasePublicEnv, isMissingSupabaseEnvError } from "../supabase/env";
import type { PlanId } from "../tools/types";
import { createSupabaseServerClient } from "../supabase/server";

type SubscriptionSnapshot = {
  plan: PlanId;
  status: SubscriptionStatus;
};

export type AppSession = {
  email: string | null;
  isAuthenticated: boolean;
  plan: PlanId;
  subscriptionStatus: SubscriptionStatus;
  user: User | null;
  userId: string | null;
};

const anonymousSession: AppSession = {
  email: null,
  isAuthenticated: false,
  plan: "free",
  subscriptionStatus: "inactive",
  user: null,
  userId: null
};

export function resolvePlanFromSubscription(
  subscription: SubscriptionSnapshot | null | undefined
): PlanId {
  if (!subscription) {
    return "free";
  }

  if (!["active", "trialing", "past_due"].includes(subscription.status)) {
    return "free";
  }

  return subscription.plan === "pro" ? "pro" : "free";
}

export async function readAppSession(): Promise<AppSession> {
  if (!hasSupabasePublicEnv()) {
    return anonymousSession;
  }

  let supabase;

  try {
    supabase = await createSupabaseServerClient();
  } catch (error) {
    if (isMissingSupabaseEnvError(error)) {
      return anonymousSession;
    }

    throw error;
  }

  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return anonymousSession;
  }

  const { data: subscription } = await supabase
    .from("subscriptions")
    .select("plan, status")
    .eq("user_id", user.id)
    .maybeSingle<SubscriptionSnapshot>();

  return {
    email: user.email ?? null,
    isAuthenticated: true,
    plan: resolvePlanFromSubscription(subscription),
    subscriptionStatus: subscription?.status ?? "inactive",
    user,
    userId: user.id
  };
}
