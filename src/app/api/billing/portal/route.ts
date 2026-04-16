import { NextResponse } from "next/server";

import { createPaddlePortalOverviewUrl, hasPaddleServerBillingEnv } from "@/features/billing/paddle";
import { normalizeLocale } from "@/features/i18n/config";
import { createSupabaseServerClient } from "@/features/supabase/server";

export const runtime = "nodejs";

function buildBillingRedirect(
  requestUrl: URL,
  locale: string,
  key: "billingError" | "billingMessage",
  value: string
) {
  return new URL(`/${locale}/account/billing?${key}=${encodeURIComponent(value)}`, requestUrl);
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const locale = normalizeLocale(requestUrl.searchParams.get("locale") ?? "en");

  if (!hasPaddleServerBillingEnv()) {
    return NextResponse.redirect(buildBillingRedirect(requestUrl, locale, "billingError", "portal_unavailable"));
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(new URL(`/${locale}/signin`, requestUrl));
  }

  const { data: subscription } = await supabase
    .from("subscriptions")
    .select("provider_customer_id, provider_subscription_id")
    .eq("user_id", user.id)
    .maybeSingle<{
      provider_customer_id: string | null;
      provider_subscription_id: string | null;
    }>();

  if (!subscription?.provider_customer_id) {
    return NextResponse.redirect(buildBillingRedirect(requestUrl, locale, "billingError", "portal_unavailable"));
  }

  const portalUrl = await createPaddlePortalOverviewUrl(
    subscription.provider_customer_id,
    subscription.provider_subscription_id
  );

  return NextResponse.redirect(portalUrl);
}
