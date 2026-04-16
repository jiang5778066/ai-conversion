import { getSiteCopy } from "@/content/site";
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
    path: "/contact",
    title: copy.legal.contactTitle,
    description: copy.legal.contactBody
  });
}

export default async function ContactPage({ params }: PageProps) {
  const { locale } = await params;
  const normalizedLocale = isSupportedLocale(locale) ? locale : "en";
  const copy = getSiteCopy(normalizedLocale);

  return (
    <div className="shell prose-page">
      <h1>{copy.legal.contactTitle}</h1>
      <p>{copy.legal.contactBody}</p>
      <p>Email: hello@aiconversionhub.com</p>
    </div>
  );
}
