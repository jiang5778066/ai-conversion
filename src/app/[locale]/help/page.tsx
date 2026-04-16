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
    path: "/help",
    title: copy.legal.helpTitle,
    description: copy.legal.helpBody
  });
}

export default async function HelpPage({ params }: PageProps) {
  const { locale } = await params;
  const normalizedLocale = isSupportedLocale(locale) ? locale : "en";
  const copy = getSiteCopy(normalizedLocale);
  const ui = getUiCopy(normalizedLocale);

  return (
    <div className="shell prose-page">
      <h1>{copy.legal.helpTitle}</h1>
      <p>{copy.legal.helpBody}</p>
      <ul className="faq-list">
        {ui.legal.helpItems.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
