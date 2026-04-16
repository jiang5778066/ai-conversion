import Link from "next/link";

import { getSiteCopy } from "@/content/site";
import { getUiCopy } from "@/content/ui";
import { PaddleCheckoutButton } from "@/components/billing/paddle-checkout-button";
import { readAppSession } from "@/features/auth/session";
import { hasPaddleClientBillingEnv, readPaddleProPriceId } from "@/features/billing/paddle";
import { isSupportedLocale } from "@/features/i18n/config";
import { buildLocalizedMetadata } from "@/features/seo/metadata";

type PageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: PageProps) {
  const { locale } = await params;
  const normalizedLocale = isSupportedLocale(locale) ? locale : "en";
  const copy = getSiteCopy(normalizedLocale);

  return buildLocalizedMetadata({
    locale: normalizedLocale,
    path: "/pricing",
    title: copy.pricing.title,
    description: copy.pricing.body
  });
}

export default async function PricingPage({ params }: PageProps) {
  const { locale } = await params;
  const normalizedLocale = isSupportedLocale(locale) ? locale : "en";
  const copy = getSiteCopy(normalizedLocale);
  const ui = getUiCopy(normalizedLocale);
  const session = await readAppSession();
  const proPriceId = hasPaddleClientBillingEnv() ? readPaddleProPriceId() : null;
  const portalHref = `/api/billing/portal?locale=${encodeURIComponent(normalizedLocale)}`;
  const isSignedIn = Boolean(session.userId);
  const isPro = session.plan === "pro";

  return (
    <div className="shell page-stack">
      <section className="section-head">
        <span className="eyebrow">{copy.home.pricingTitle}</span>
        <h1>{copy.pricing.title}</h1>
        <p>{copy.pricing.body}</p>
      </section>
      <section className="pricing-grid">
        <article className="pricing-card">
          <span className="plan-badge">{copy.home.freeLabel}</span>
          <h2>$0</h2>
          <ul>
            {copy.pricing.freeFeatures.map((feature) => (
              <li key={feature}>{feature}</li>
            ))}
          </ul>
          {isPro ? (
            <Link className="secondary-button" href={portalHref}>
              {ui.billing.manageSubscriptionCta}
            </Link>
          ) : (
            <button className="secondary-button" disabled type="button">
              {ui.billing.currentPlanCta}
            </button>
          )}
        </article>
        <article className="pricing-card pricing-card--featured">
          <span className="plan-badge plan-badge--featured">{copy.home.proLabel}</span>
          <h2>$19</h2>
          <ul>
            {copy.pricing.proFeatures.map((feature) => (
              <li key={feature}>{feature}</li>
            ))}
          </ul>
          {!isSignedIn ? (
            <Link className="primary-button" href={`/${normalizedLocale}/signin`}>
              Continue with email sign-in
            </Link>
          ) : null}
          {isSignedIn && isPro ? (
            <Link className="primary-button" href={portalHref}>
              {ui.billing.manageSubscriptionCta}
            </Link>
          ) : null}
          {isSignedIn && !isPro ? (
            <PaddleCheckoutButton
              className="primary-button"
              errorMessage={ui.billing.checkoutUnavailable}
              label={ui.billing.upgradeCta}
              locale={normalizedLocale}
              priceId={proPriceId}
              statusMessage={ui.billing.syncingNotice}
              userEmail={session.email ?? ""}
              userId={session.userId!}
            />
          ) : null}
        </article>
      </section>
      {!isSignedIn ? (
        <Link className="secondary-button" href={`/${normalizedLocale}/signin`}>
          Continue with email sign-in
        </Link>
      ) : null}
    </div>
  );
}
