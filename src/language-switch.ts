import type { Locale } from './locales';

export interface LanguageOption {
  /** The locale's code: the option's value, its `lang`, and the first segment of its page's URL. */
  code: string;
  /** What the list shows: the code in capitals (UK, EN, HE, LT). */
  label: string;
  selected: boolean;
}

/**
 * The languages the switcher offers: every locale the site serves, by its code. Only the locales' own pages: an audience
 * page such as `/uk/organizers/` is reached by its link alone, and on it the switcher shows its locale (`uk`).
 */
export function languageOptions(locales: readonly Locale[], activeCode: string): LanguageOption[] {
  return locales.map(({ code }) => ({ code, label: code.toUpperCase(), selected: code === activeCode }));
}

/** The page a language's option opens. */
export const languagePath = (code: string): string => `/${code}/`;
