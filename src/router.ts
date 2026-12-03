import { detectLocale } from './detect-locale';
import { setLocale } from './i18n';
import { supportedLocales, withAudience, type Locale } from './locales';

/**
 * Makes the URL canonical (`/<code>/`, or `/<code>/<audience>/` for an audience page of that locale) and activates
 * that locale. Returns false when it redirected instead; the page reloads on the new URL.
 */
export function route(
  loc: Location = location,
  languages: readonly string[] = navigator.languages,
  locales: readonly Locale[] = supportedLocales(),
): boolean {
  const code = detectLocale(
    loc.pathname,
    languages,
    locales.map((locale) => locale.code),
  );
  const locale = locales.find((l) => l.code === code)!;
  // An unknown second segment (`/uk/index.html`, `/uk/xyz/`) leads to the locale's own page.
  const slug = loc.pathname.split('/')[2]?.toLowerCase() ?? '';
  const audience = slug ? withAudience(locale, slug) : undefined;
  const path = audience ? `/${code}/${slug}/` : `/${code}/`;
  if (loc.pathname !== path) {
    loc.replace(path + loc.search + loc.hash);
    return false;
  }
  setLocale(audience ?? locale);
  return true;
}
