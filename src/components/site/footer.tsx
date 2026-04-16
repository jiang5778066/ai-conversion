import Link from "next/link";

import { getSiteCopy } from "@/content/site";
import type { LocaleCode } from "@/features/i18n/types";

type FooterProps = {
  locale: LocaleCode;
};

export function Footer({ locale }: FooterProps) {
  const copy = getSiteCopy(locale);

  return (
    <footer className="site-footer">
      <div className="shell footer-grid">
        <div>
          <h2 className="footer-title">AI Conversion Hub</h2>
          <p className="footer-copy">{copy.footerTagline}</p>
        </div>
        <div className="footer-links">
          <Link href={`/${locale}/privacy`}>{copy.legal.privacyTitle}</Link>
          <Link href={`/${locale}/terms`}>{copy.legal.termsTitle}</Link>
          <Link href={`/${locale}/help`}>{copy.legal.helpTitle}</Link>
          <Link href={`/${locale}/contact`}>{copy.legal.contactTitle}</Link>
        </div>
      </div>
    </footer>
  );
}
