import { en } from './en';
import { he } from './he';
import { lt } from './lt';
import { uk } from './uk';
import type { Locale, TemplateVariant } from './types';

export type { CsvRules, Direction, FileNameStrategy, Locale, LocaleStatus, Messages, NameColor, NamePolicy, NameStyle, Plural, PrintTest, TemplateVariant } from './types';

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

/** The templates a print test may choose on this page: none in production, nor for a locale without a print test. */
export function templateVariants(locale: Locale, includeDrafts: boolean): readonly TemplateVariant[] {
  return includeDrafts && locale.printTest ? locale.printTest.variants : [];
}

/** The print-test templates this build offers for a locale. */
export const offeredTemplateVariants = (locale: Locale): readonly TemplateVariant[] => templateVariants(locale, DRAFTS_ENABLED);
