import { LOCALES, type Locale, type Messages } from './locales';

export type MessageKey = keyof Messages;
export type Vars = Record<string, string | number>;

/** Pure lookup: picks the plural form by `vars.count` (if the entry has forms) and fills `{placeholders}`. */
export function translate(locale: Locale, key: MessageKey, vars: Vars = {}): string {
  const entry = locale.messages[key];
  const template =
    typeof entry === 'string' ? entry : (entry[new Intl.PluralRules(locale.code).select(Number(vars.count))] ?? entry.other);
  return template.replace(/\{(\w+)\}/g, (placeholder, name: string) => (name in vars ? String(vars[name]) : placeholder));
}

/** Wraps user-supplied text in a first-strong isolate (FSI…PDI), the plain-text form of <bdi>, so it cannot reorder the sentence around it. */
export const isolate = (text: string): string => `\u2068${text}\u2069`;

// Set once at startup from the URL (see router.ts) before anything is rendered.
let active: Locale = LOCALES.uk;

export function setLocale(locale: Locale): void {
  active = locale;
}

export const activeLocale = (): Locale => active;

export const t = (key: MessageKey, vars?: Vars): string => translate(active, key, vars);

/** Sets <html lang dir>, the page title, and fills every `data-i18n*` element. */
export function applyToDocument(doc: Document = document): void {
  doc.documentElement.lang = active.code;
  doc.documentElement.dir = active.dir;
  doc.title = t('title');
  if (active.audience) {
    // An audience page is shared by link only.
    const robots = doc.createElement('meta');
    robots.name = 'robots';
    robots.content = 'noindex';
    doc.head.append(robots);
  }
  doc.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n as MessageKey);
  });
  doc.querySelectorAll<HTMLElement>('[data-i18n-placeholder]').forEach((el) => {
    el.setAttribute('placeholder', t(el.dataset.i18nPlaceholder as MessageKey));
  });
  doc.querySelectorAll<HTMLElement>('[data-i18n-aria-label]').forEach((el) => {
    el.setAttribute('aria-label', t(el.dataset.i18nAriaLabel as MessageKey));
  });
  doc.querySelectorAll<HTMLImageElement>('img[data-locale-logo]').forEach((img) => {
    img.hidden = !active.logo;
    if (active.logo) {
      img.src = active.logo.src;
      img.alt = active.logo.alt;
      img.width = active.logo.width;
      img.height = active.logo.height;
    }
  });
  doc.querySelectorAll<HTMLElement>('[data-example-csv]').forEach((el) => {
    el.setAttribute('href', active.exampleCsvUrl);
  });
}
