import { notFound } from "next/navigation";

import { ToolRunner } from "@/components/tools/tool-runner";
import { readAppSession } from "@/features/auth/session";
import { buildToolStructuredData } from "@/features/seo/structured-data";
import { buildLocalizedMetadata } from "@/features/seo/metadata";
import { isSupportedLocale, locales } from "@/features/i18n/config";
import { getToolBySlug, TOOL_DEFINITIONS } from "@/features/tools/catalog";

type PageProps = {
  params: Promise<{ locale: string; toolSlug: string }>;
};

export async function generateStaticParams() {
  return locales.flatMap((locale) =>
    TOOL_DEFINITIONS.map((tool) => ({
      locale: locale.code,
      toolSlug: tool.slug
    }))
  );
}

export async function generateMetadata({ params }: PageProps) {
  const { locale, toolSlug } = await params;
  const normalizedLocale = isSupportedLocale(locale) ? locale : "en";
  const tool = TOOL_DEFINITIONS.find((entry) => entry.slug === toolSlug);

  if (!tool) {
    return {};
  }

  const copy = tool.copy[normalizedLocale];

  return buildLocalizedMetadata({
    locale: normalizedLocale,
    path: `/${tool.slug}`,
    title: copy.seoTitle,
    description: copy.seoDescription
  });
}

export default async function ToolPage({ params }: PageProps) {
  const { locale, toolSlug } = await params;

  if (!isSupportedLocale(locale)) {
    notFound();
  }

  let tool;

  try {
    tool = getToolBySlug(toolSlug);
  } catch {
    notFound();
  }

  const session = await readAppSession();
  const copy = tool.copy[locale];
  const toolStructuredData = JSON.stringify(buildToolStructuredData(tool, locale)).replace(/</g, "\\u003c");

  return (
    <div className="shell page-stack">
      <section className="tool-hero">
        <div className="section-head">
          <span className="eyebrow">{copy.eyebrow}</span>
          <h1>{copy.heroTitle}</h1>
          <p>{copy.heroBody}</p>
        </div>
        <div className="tool-hero-card">
          <span className="mode-badge">{tool.processing.mode}</span>
          <p>{tool.processing.copy[locale].privacyMessage}</p>
          <p>{tool.processing.copy[locale].retentionSummary}</p>
        </div>
      </section>

      <ToolRunner
        isSignedIn={Boolean(session.userId)}
        locale={locale}
        plan={session.plan}
        tool={tool}
      />

      <section className="tool-content-grid">
        <article className="content-card">
          <h2>Why use it</h2>
          <ul className="faq-list">
            {copy.benefits.map((benefit) => (
              <li key={benefit}>{benefit}</li>
            ))}
          </ul>
        </article>
        <article className="content-card">
          <h2>FAQ</h2>
          <div className="faq-stack">
            {copy.faqs.map((faq) => (
              <div key={faq.question}>
                <h3>{faq.question}</h3>
                <p>{faq.answer}</p>
              </div>
            ))}
          </div>
        </article>
      </section>

      <script
        dangerouslySetInnerHTML={{ __html: toolStructuredData }}
        type="application/ld+json"
      />
    </div>
  );
}
