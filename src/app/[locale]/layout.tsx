import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { readAppSession } from "@/features/auth/session";
import { buildOrganizationStructuredData } from "@/features/seo/structured-data";
import { buildLocalizedMetadata } from "@/features/seo/metadata";
import { isSupportedLocale, locales } from "@/features/i18n/config";

type LayoutProps = Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>;

export async function generateStaticParams() {
  return locales.map((locale) => ({ locale: locale.code }));
}

export async function generateMetadata({ params }: LayoutProps): Promise<Metadata> {
  const { locale } = await params;

  if (!isSupportedLocale(locale)) {
    return {};
  }

  return buildLocalizedMetadata({
    locale,
    path: "",
    title: "AI Conversion Hub",
    description: "Private, browser-first document tools with AI-enhanced workflows."
  });
}

export default async function LocaleLayout({ children, params }: LayoutProps) {
  const { locale } = await params;

  if (!isSupportedLocale(locale)) {
    notFound();
  }

  const session = await readAppSession();
  const organizationStructuredData = JSON.stringify(buildOrganizationStructuredData()).replace(/</g, "\\u003c");

  return (
      <>
        <Header isSignedIn={Boolean(session.userId)} locale={locale} />
        <main className="page-shell">{children}</main>
        <Footer locale={locale} />
        <script
          dangerouslySetInnerHTML={{ __html: organizationStructuredData }}
          type="application/ld+json"
        />
      </>
  );
}
