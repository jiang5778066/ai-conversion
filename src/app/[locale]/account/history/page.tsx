import { redirect } from "next/navigation";

import { HistoryPanel } from "@/components/account/history-panel";
import { getUiCopy } from "@/content/ui";
import { readAppSession } from "@/features/auth/session";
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
    path: "/account/history",
    title: "History",
    description: "Recent local workflow history."
  });
}

export default async function HistoryPage({ params }: PageProps) {
  const { locale } = await params;
  const normalizedLocale = isSupportedLocale(locale) ? locale : "en";
  const ui = getUiCopy(normalizedLocale);
  const session = await readAppSession();

  if (!session.userId) {
    redirect(`/${normalizedLocale}/signin`);
  }

  return (
    <div className="shell page-stack">
      <section className="section-head">
        <span className="eyebrow">{ui.history.title}</span>
        <h1>{ui.history.recentHistory}</h1>
        <p>{ui.history.localStorageNote}</p>
      </section>
      <HistoryPanel locale={normalizedLocale} />
      <p className="subtle-copy">Locale: {normalizedLocale.toUpperCase()}</p>
    </div>
  );
}
