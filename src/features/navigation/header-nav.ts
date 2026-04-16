import type { LocaleCode } from "../i18n/types";
import { TOOL_DEFINITIONS } from "../tools/catalog";

type HeaderNavState = {
  account: boolean;
  help: boolean;
  moreTools: boolean;
  pricing: boolean;
  tools: boolean;
};

const primaryToolSlugs = new Set(
  TOOL_DEFINITIONS.filter((tool) => tool.isPrimary).map((tool) => tool.slug)
);

const secondaryToolSlugs = new Set(
  TOOL_DEFINITIONS.filter((tool) => !tool.isPrimary).map((tool) => tool.slug)
);

function getLocalizedLeaf(pathname: string, locale: LocaleCode) {
  const segments = pathname.split("/").filter(Boolean);

  if (segments[0] !== locale) {
    return null;
  }

  return segments[1] ?? null;
}

export function getHeaderNavState(
  pathname: string,
  locale: LocaleCode,
  isSignedIn: boolean
): HeaderNavState {
  const leaf = getLocalizedLeaf(pathname, locale);
  const accountRoot = `/${locale}/account`;
  const signInPath = `/${locale}/signin`;

  return {
    tools: pathname === `/${locale}` || (leaf !== null && primaryToolSlugs.has(leaf)),
    pricing: pathname === `/${locale}/pricing`,
    help: pathname === `/${locale}/help`,
    moreTools: leaf !== null && secondaryToolSlugs.has(leaf),
    account: isSignedIn
      ? pathname.startsWith(accountRoot)
      : pathname === signInPath
  };
}
