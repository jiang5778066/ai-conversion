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
    path: "/privacy",
    title: copy.legal.privacyTitle,
    description: copy.legal.privacyBody
  });
}

export default async function PrivacyPage({ params }: PageProps) {
  const { locale } = await params;
  const normalizedLocale = isSupportedLocale(locale) ? locale : "en";
  const copy = getSiteCopy(normalizedLocale);
  const ui = getUiCopy(normalizedLocale);

  return (
    <div className="shell prose-page">
      <h1>{copy.legal.privacyTitle}</h1>
      <p>{copy.legal.privacyBody}</p>
      <p>{ui.legal.privacyExtra}</p>
    </div>
  );
}
