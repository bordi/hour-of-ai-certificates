import { en } from './en';
import { he } from './he';
import { lt } from './lt';
import { uk } from './uk';
import type { Locale } from './types';

export type { Audience, BrandLogo, CsvRules, Direction, FileNameStrategy, Locale, LocaleStatus, Messages, NameColor, NamePolicy, NameStyle, Plural } from './types';

export const LOCALES = { uk, en, he, lt } satisfies Record<string, Locale>;

export type LocaleCode = keyof typeof LOCALES;

export function getLocale(code: string): Locale | undefined {
  return Object.hasOwn(LOCALES, code) ? LOCALES[code as LocaleCode] : undefined;
}

/** Draft locales (no final template yet) are shown in dev and on Netlify deploy previews, never in production. */
const DRAFTS_ENABLED = import.meta.env.DEV || import.meta.env.VITE_ENABLE_DRAFT_LOCALES === 'true';

export function filterLocales(locales: readonly Locale[], includeDrafts: boolean): Locale[] {
  return locales.filter((locale) => includeDrafts || locale.status === 'ready');
}

/** The locales this build serves: what routing and language detection may pick from. */
export const supportedLocales = (): Locale[] => filterLocales(Object.values(LOCALES), DRAFTS_ENABLED);


/** The locale as its audience page shows it: that page's template, name style and texts; undefined for an unknown slug. */
export function withAudience(locale: Locale, slug: string): Locale | undefined {
  const audience = locale.audiences && Object.hasOwn(locale.audiences, slug) ? locale.audiences[slug] : undefined;
  if (!audience) return undefined;
  return {
    ...locale,
    templateUrl: audience.templateUrl,
    nameStyle: audience.nameStyle,
    messages: { ...locale.messages, ...audience.messages },
    audience: slug,
  };
}
