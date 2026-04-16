import { getSiteCopy } from "@/content/site";
import { getUiCopy } from "@/content/ui";
import { isSupportedLocale } from "@/features/i18n/config";
import { buildLocalizedMetadata } from "@/features/seo/metadata";

type PageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: PageProps) {
  const { locale } = await params;
  const normalizedLocale = isSupportedLocale(locale) ? locale : "en";
  const copy = getSiteCopy(normalizedLocale);
  const ui = getUiCopy(normalizedLocale);

  return buildLocalizedMetadata({
    locale: normalizedLocale,
    path: "/terms",
    title: copy.legal.termsTitle,
    description: copy.legal.termsBody
  });
}

export default async function TermsPage({ params }: PageProps) {
  const { locale } = await params;
  const normalizedLocale = isSupportedLocale(locale) ? locale : "en";
  const copy = getSiteCopy(normalizedLocale);
  const ui = getUiCopy(normalizedLocale);

  return (
    <div className="shell prose-page">
      <h1>{copy.legal.termsTitle}</h1>
      <p>{copy.legal.termsBody}</p>
      <p>{ui.legal.termsExtra}</p>
    </div>
  );
}
