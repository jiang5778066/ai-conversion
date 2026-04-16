import Link from "next/link";

import { ToolCard } from "@/components/site/tool-card";
import { getSiteCopy } from "@/content/site";
import { getUiCopy } from "@/content/ui";
import { readAppSession } from "@/features/auth/session";
import { isSupportedLocale } from "@/features/i18n/config";
import { buildLocalizedMetadata } from "@/features/seo/metadata";
import { getPrimaryTools, getSecondaryTools } from "@/features/tools/catalog";

type PageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: PageProps) {
  const { locale } = await params;
  const normalizedLocale = isSupportedLocale(locale) ? locale : "en";
  const copy = getSiteCopy(normalizedLocale);

  return buildLocalizedMetadata({
    locale: normalizedLocale,
    path: "",
    title: "AI Conversion Hub",
    description: copy.home.heroBody
  });
}

export default async function HomePage({ params }: PageProps) {
  const { locale } = await params;
  const normalizedLocale = isSupportedLocale(locale) ? locale : "en";
  const copy = getSiteCopy(normalizedLocale);
  const ui = getUiCopy(normalizedLocale);
  const session = await readAppSession();
  const primaryTools = getPrimaryTools();
  const secondaryTools = getSecondaryTools();

  return (
    <div className="shell page-stack">
      <section className="hero-grid">
        <div className="hero-copy">
          <span className="eyebrow">{copy.home.heroEyebrow}</span>
          <h1>{copy.home.heroTitle}</h1>
          <p>{copy.home.heroBody}</p>
          <div className="hero-actions">
            <Link className="primary-button" href={`/${normalizedLocale}/pdf-to-word`}>
              {copy.home.primaryCta}
            </Link>
            <Link className="secondary-button" href={`/${normalizedLocale}/merge-pdf`}>
              {copy.home.secondaryCta}
            </Link>
          </div>
        </div>
        <aside className="trust-panel">
          <span className="panel-label">{copy.home.aiLabel}</span>
          <ul>
            {copy.home.trustItems.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <div className="plan-callout">
            <strong>
              {session.userId ? `${ui.history.currentPlan}: ${ui.planLabels[session.plan]}` : ui.planLabels.free}
            </strong>
            <p>{copy.home.pricingBody}</p>
          </div>
        </aside>
      </section>

      <section className="section-stack">
        <div className="section-head">
          <span className="eyebrow">{copy.home.sectionTitle}</span>
          <h2>Core tools</h2>
          <p>{copy.home.sectionBody}</p>
        </div>
        <div className="tool-grid">
          {primaryTools.map((tool) => (
            <ToolCard key={tool.slug} locale={normalizedLocale} tool={tool} />
          ))}
        </div>
      </section>

      <section className="section-stack">
        <div className="section-head">
          <span className="eyebrow">More Tools</span>
          <h2>Secondary utilities</h2>
          <p>Useful extras stay accessible without distracting from the document-first core.</p>
        </div>
        <div className="tool-grid tool-grid--secondary">
          {secondaryTools.map((tool) => (
            <ToolCard key={tool.slug} locale={normalizedLocale} tool={tool} />
          ))}
        </div>
      </section>

      <section className="pricing-strip">
        <div>
          <span className="eyebrow">{copy.home.pricingTitle}</span>
          <h2>{copy.home.proLabel} unlocks OCR, AI, and larger workflows.</h2>
        </div>
        <Link className="primary-button" href={`/${normalizedLocale}/pricing`}>
          {copy.nav.pricing}
        </Link>
      </section>
    </div>
  );
}
