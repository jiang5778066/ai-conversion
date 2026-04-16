"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { getLocaleSwitchPath, locales } from "@/features/i18n/config";
import type { LocaleCode } from "@/features/i18n/types";
import { getHeaderNavState } from "@/features/navigation/header-nav";
import { getSiteCopy } from "@/content/site";
import { getUiCopy } from "@/content/ui";
import { ThemeToggle } from "./theme-toggle";

type HeaderProps = {
  locale: LocaleCode;
  isSignedIn: boolean;
};

export function Header({ locale, isSignedIn }: HeaderProps) {
  const copy = getSiteCopy(locale);
  const ui = getUiCopy(locale);
  const pathname = usePathname();
  const activeState = getHeaderNavState(pathname, locale, isSignedIn);

  const navItems = [
    { href: `/${locale}`, label: copy.nav.tools, active: activeState.tools },
    { href: `/${locale}/pricing`, label: copy.nav.pricing, active: activeState.pricing },
    { href: `/${locale}/help`, label: copy.nav.help, active: activeState.help },
    { href: `/${locale}/mp4-to-mp3`, label: copy.nav.moreTools, active: activeState.moreTools },
    {
      href: isSignedIn ? `/${locale}/account` : `/${locale}/signin`,
      label: isSignedIn ? copy.nav.account : copy.nav.signIn,
      active: activeState.account
    }
  ];

  return (
    <header className="site-header">
      <div className="shell header-inner">
        <Link className="brand-mark" href={`/${locale}`}>
          <span className="brand-kicker">AI Conversion Hub</span>
          <span className="brand-tag">{ui.brandTagline}</span>
        </Link>
        <nav className="nav-row" aria-label="Primary">
          {navItems.map((item) => {
            return (
              <Link
                key={item.href}
                className={item.active ? "nav-link nav-link--active" : "nav-link"}
                href={item.href}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="header-actions">
          <ThemeToggle locale={locale} />
          <div className="locale-switcher" aria-label="Locale switcher">
            {locales.map((entry) => (
              <Link
                key={entry.code}
                href={getLocaleSwitchPath(pathname, entry.code)}
                className={entry.code === locale ? "locale-link locale-link--active" : "locale-link"}
              >
                {entry.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </header>
  );
}
