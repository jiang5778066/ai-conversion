import Link from "next/link";
import { redirect } from "next/navigation";

import { getSiteCopy } from "@/content/site";
import { getUiCopy } from "@/content/ui";
import { PaddleCheckoutButton } from "@/components/billing/paddle-checkout-button";
import { readAppSession } from "@/features/auth/session";
import { hasPaddleClientBillingEnv, readPaddleProPriceId } from "@/features/billing/paddle";
import { getBillingPageState } from "@/features/billing/presentation";
import { isSupportedLocale } from "@/features/i18n/config";
import { buildLocalizedMetadata } from "@/features/seo/metadata";

type PageProps = {
  params: Promise<{ locale: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: PageProps) {
  const { locale } = await params;
  const normalizedLocale = isSupportedLocale(locale) ? locale : "en";

  return buildLocalizedMetadata({
    locale: normalizedLocale,
    path: "/account/billing",
    title: "Billing",
    description: "Review your current plan, launch Paddle checkout, and manage your subscription."
  });
}

function readBillingNotice(
  billingCopy: ReturnType<typeof getUiCopy>["billing"],
  rawValue: string | string[] | undefined,
  key: "billingError" | "billingMessage"
) {
  const value = Array.isArray(rawValue) ? rawValue[0] : rawValue;

  if (!value) {
    return null;
  }

  if (key === "billingError" && value === "portal_unavailable") {
    return billingCopy.portalUnavailable;
  }

  if (key === "billingMessage" && value === "checkout_success") {
    return billingCopy.checkoutSyncing;
  }

  return null;
}

export default async function BillingPage({ params, searchParams }: PageProps) {
  const { locale } = await params;
  const normalizedLocale = isSupportedLocale(locale) ? locale : "en";
  const copy = getSiteCopy(normalizedLocale);
  const ui = getUiCopy(normalizedLocale);
  const session = await readAppSession();
  const resolvedSearchParams = searchParams ? await searchParams : undefined;

  if (!session.userId) {
    redirect(`/${normalizedLocale}/signin`);
  }

  const page = getBillingPageState(normalizedLocale, session.plan);
  const activePlan = page.plans.find((plan) => plan.isCurrent);
  const billingError = readBillingNotice(
    ui.billing,
    resolvedSearchParams?.billingError,
    "billingError"
  );
  const billingMessage = readBillingNotice(
    ui.billing,
    resolvedSearchParams?.billingMessage,
    "billingMessage"
  );
  const portalHref = `/api/billing/portal?locale=${encodeURIComponent(normalizedLocale)}`;
  const proPriceId = hasPaddleClientBillingEnv() ? readPaddleProPriceId() : null;

  return (
    <div className="shell page-stack">
      {billingMessage ? (
        <article className="account-card">
          <span className="eyebrow">{ui.billing.demoTitle}</span>
          <p>{billingMessage}</p>
        </article>
      ) : null}
      {billingError ? (
        <article className="account-card">
          <span className="eyebrow">{copy.account.billingTitle}</span>
          <p className="error-copy">{billingError}</p>
        </article>
      ) : null}
      <section className="billing-hero">
        <div className="billing-hero__copy">
          <span className="eyebrow">{page.eyebrow}</span>
          <h1>{page.title}</h1>
          <p>{page.body}</p>
        </div>
        <div className="billing-hero__summary">
          <span className="plan-badge">{copy.account.billingTitle}</span>
          <strong>{page.currentPlanLabel}</strong>
          <p>{page.availableNowTitle}</p>
          <ul className="billing-hero__chips">
            {activePlan?.metrics.slice(0, 3).map((metric) => <li key={metric}>{metric}</li>)}
          </ul>
        </div>
      </section>

      <section className="billing-plan-grid">
        {page.plans.map((plan) => {
          const buttonClassName = plan.id === "pro" ? "primary-button" : "secondary-button";
          const cardClassName = [
            "pricing-card",
            "billing-plan-card",
            plan.id === "pro" ? "pricing-card--featured" : "",
            plan.isCurrent ? "billing-plan-card--current" : ""
          ]
            .filter(Boolean)
            .join(" ");

          return (
            <article className={cardClassName} key={plan.id}>
              <div className="billing-plan-card__top">
                <div>
                  <div className="billing-plan-card__badges">
                    <span className="plan-badge">{plan.label}</span>
                    {plan.isCurrent ? (
                      <span className="billing-status-badge">{page.currentBadge}</span>
                    ) : null}
                    {plan.isRecommended ? (
                      <span className="billing-status-badge billing-status-badge--recommended">
                        {page.recommendedBadge}
                      </span>
                    ) : null}
                  </div>
                  <h2>{plan.label}</h2>
                  <p>{plan.summary}</p>
                </div>
              </div>

              <ul className="billing-feature-list">
                {plan.features.map((feature) => (
                  <li key={feature}>{feature}</li>
                ))}
              </ul>

              <div className="billing-metric-stack">
                {plan.metrics.map((metric) => (
                  <div className="billing-metric-row" key={metric}>
                    {metric}
                  </div>
                ))}
              </div>

              {plan.action === "current" ? (
                <button className={buttonClassName} disabled type="button">
                  {plan.ctaLabel}
                </button>
              ) : null}
              {plan.action === "portal" ? (
                <Link className={buttonClassName} href={portalHref}>
                  {plan.ctaLabel}
                </Link>
              ) : null}
              {plan.action === "checkout" ? (
                <PaddleCheckoutButton
                  className={buttonClassName}
                  errorMessage={ui.billing.checkoutUnavailable}
                  label={plan.ctaLabel}
                  locale={normalizedLocale}
                  priceId={proPriceId}
                  statusMessage={ui.billing.syncingNotice}
                  userEmail={session.email ?? ""}
                  userId={session.userId!}
                />
              ) : null}
            </article>
          );
        })}
      </section>

      <section className="billing-note-grid">
        <article className="account-card billing-note-card">
          <span className="eyebrow">{page.demoTitle}</span>
          <h2>{page.availableNowTitle}</h2>
          <p>{page.demoBody}</p>
        </article>
        <article className="account-card billing-note-card">
          <span className="eyebrow">{page.futureTitle}</span>
          <h2>{copy.account.billingTitle}</h2>
          <p>{page.futureBody}</p>
        </article>
      </section>
    </div>
  );
}
