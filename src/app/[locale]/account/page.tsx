import Link from "next/link";
import { redirect } from "next/navigation";

import { HistoryPanel } from "@/components/account/history-panel";
import { getSiteCopy } from "@/content/site";
import { getUiCopy } from "@/content/ui";
import { signOutAction } from "@/features/auth/actions";
import { readAppSession } from "@/features/auth/session";
import { getEntitlementState } from "@/features/billing/entitlements";
import { isSupportedLocale } from "@/features/i18n/config";
import { buildLocalizedMetadata } from "@/features/seo/metadata";

type PageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: PageProps) {
  const { locale } = await params;
  const normalizedLocale = isSupportedLocale(locale) ? locale : "en";

  return buildLocalizedMetadata({
    locale: normalizedLocale,
    path: "/account",
    title: "Account",
    description: "Usage, billing, and document workflow history."
  });
}

export default async function AccountPage({ params }: PageProps) {
  const { locale } = await params;
  const normalizedLocale = isSupportedLocale(locale) ? locale : "en";
  const copy = getSiteCopy(normalizedLocale);
  const ui = getUiCopy(normalizedLocale);
  const session = await readAppSession();

  if (!session.userId) {
    redirect(`/${normalizedLocale}/signin`);
  }

  const entitlement = getEntitlementState(session.plan);

  return (
    <div className="shell page-stack">
      <section className="account-hero">
        <div>
          <span className="eyebrow">{copy.account.title}</span>
          <h1>{session.userId ? `${ui.planLabels[session.plan]} ${ui.history.demoWorkspace}` : copy.account.signInTitle}</h1>
          <p>{copy.account.body}</p>
        </div>
        <div className="account-meta">
          <p>{ui.history.maxFileSize}: {entitlement.maxFileSizeMb}MB</p>
          <p>{ui.history.historyRetention}: {entitlement.historyRetentionDays} days</p>
          <p>{ui.history.ocrEnabled}: {entitlement.ocrEnabled ? ui.planLabels.pro : ui.history.ocrUpgrade}</p>
        </div>
      </section>

      <section className="account-grid">
        <article className="account-card">
          <h2>{copy.account.billingTitle}</h2>
          <p>{ui.history.billingBody}</p>
          <Link className="secondary-button" href={`/${normalizedLocale}/account/billing`}>
            {ui.history.openBilling}
          </Link>
        </article>
        <article className="account-card">
          <h2>{copy.account.historyTitle}</h2>
          <HistoryPanel locale={normalizedLocale} />
          <Link className="secondary-button" href={`/${normalizedLocale}/account/history`}>
            {ui.history.openHistory}
          </Link>
        </article>
      </section>

      <form action={async () => {
        "use server";
        await signOutAction(normalizedLocale);
      }}>
        <button className="secondary-button" type="submit">
          {copy.account.signOutButton}
        </button>
      </form>
    </div>
  );
}
