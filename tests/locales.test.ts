import { existsSync, readFileSync } from 'node:fs';
import { PDFDocument, type PDFPage } from 'pdf-lib';
import { describe, it, expect } from 'vitest';
import { LOCALES, filterLocales, getLocale, templateVariants, type NameStyle, type Plural } from '../src/locales';
import { decodeText, parseCsvNames } from '../src/csv';
import { createFontCoverage, splitByCoverage } from '../src/glyphs';

const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
const forms = (value: string | Plural): string[] =>
  typeof value === 'string' ? [value] : (Object.values(value) as string[]);

/**
 * The finished size of a page: its TrimBox, which a print file with bleed sets inside a larger MediaBox
 * (A4 + 3 mm on every side). pdf-lib falls back to the CropBox, then the MediaBox, when there is none.
 */
function trimSize(page: PDFPage): { width: number; height: number } {
  const { width, height } = page.getTrimBox();
  return { width, height };
}

/** The name's box lies within the finished page (the trim box, so never in the bleed), and the page is A4 landscape. */
async function expectNameInsideTemplate(templateUrl: string, style: NameStyle): Promise<void> {
  const page = (await PDFDocument.load(readFileSync(`public${templateUrl}`))).getPage(0);
  const trim = page.getTrimBox();
  expect(trim.width / trim.height, templateUrl).toBeCloseTo(842 / 595, 2);
  const { box } = style;
  expect(box.centerX - box.maxWidth / 2).toBeGreaterThan(trim.x);
  expect(box.centerX + box.maxWidth / 2).toBeLessThan(trim.x + trim.width);
  expect(Math.min(box.baselineY, box.twoLineBottomY) - box.maxSize * 0.3).toBeGreaterThan(trim.y);
  expect(box.baselineY + box.maxSize).toBeLessThan(trim.y + trim.height);
  expect(box.twoLineBottomY + box.twoLineMaxSize * box.lineHeight + box.twoLineMaxSize).toBeLessThan(trim.y + trim.height);
  expect(box.minSize).toBeLessThanOrEqual(box.maxSize);
  expect(box.twoLineMaxSize).toBeLessThanOrEqual(box.maxSize);
}

describe('trimSize', () => {
  it('is the trim box of a print file with bleed, and the page itself without one', async () => {
    const doc = await PDFDocument.create();
    const bleed = doc.addPage([858.898, 612.283]);
    bleed.setTrimBox(8.504, 8.504, 841.89, 595.276);
    const plain = doc.addPage([842, 595]);
    expect(trimSize(bleed).width / trimSize(bleed).height).toBeCloseTo(842 / 595, 2);
    expect(bleed.getWidth() / bleed.getHeight()).not.toBeCloseTo(842 / 595, 2);
    expect(trimSize(plain)).toEqual({ width: 842, height: 595 });
  });
});

describe('filterLocales', () => {
  const ready = LOCALES.uk;
  const draft = { ...ready, code: 'en', status: 'draft' as const };

  it('production: only ready locales', () => {
    expect(filterLocales([ready, draft], false)).toEqual([ready]);
  });

  it('dev and deploy previews: drafts too', () => {
    expect(filterLocales([ready, draft], true)).toEqual([ready, draft]);
  });

  it('uk is ready, so production always has a language to serve', () => {
    expect(filterLocales(Object.values(LOCALES), false).map((l) => l.code)).toContain('uk');
  });
});

describe('locale registry', () => {
  it('looks up registered locales by code', () => {
    expect(getLocale('uk')).toBe(LOCALES.uk);
  });

  it('returns undefined for unknown codes, including inherited object keys', () => {
    expect(getLocale('xx')).toBeUndefined();
    expect(getLocale('toString')).toBeUndefined();
  });
});

describe.each(Object.entries(LOCALES))('locale %s', (key, locale) => {
  it('is registered under its own code', () => {
    expect(locale.code).toBe(key);
  });

  it('points at assets that exist under public/', () => {
    for (const url of [locale.templateUrl, locale.fontUrl, locale.exampleCsvUrl]) {
      expect(url).toMatch(/^\//);
      expect(existsSync(`public${url}`), url).toBe(true);
    }
  });

  it('puts the name inside its own template, which is A4 landscape (by its trim box)', async () => {
    await expectNameInsideTemplate(locale.templateUrl, locale.nameStyle);
  });

  it('its font can draw every name of its example list', () => {
    const hasGlyph = createFontCoverage(new Uint8Array(readFileSync(`public${locale.fontUrl}`)));
    const text = decodeText(new Uint8Array(readFileSync(`public${locale.exampleCsvUrl}`)), locale.csv.fallbackEncoding);
    expect(splitByCoverage(hasGlyph, parseCsvNames(text, locale.csv.headerWords, locale.name)).unsupported).toEqual([]);
  });

  it('has a valid name colour and emboldening', () => {
    const { color, emboldening } = locale.nameStyle;
    expect(color.value).toHaveLength(color.space === 'cmyk' ? 4 : 3);
    for (const c of color.value) expect(c >= 0 && c <= 1, String(c)).toBe(true);
    expect(emboldening).toBeGreaterThanOrEqual(0);
    expect(emboldening).toBeLessThan(0.1);
  });

  it('names its .zip in its own language, as safely as the entries inside it', () => {
    const name = locale.messages.archiveFileName;
    expect(name).toMatch(/^[^\\/:*?"<>|\s]+\.zip$/);
    if (locale.fileNameStrategy === 'kmu-2010') expect(name).toMatch(/^[\x21-\x7e]+$/);
  });

  it('has usable csv rules', () => {
    expect(locale.csv.headerWords.length).toBeGreaterThan(0);
    for (const word of locale.csv.headerWords) expect(word, word).toBe(word.toLowerCase());
    expect(() => new TextDecoder(locale.csv.fallbackEncoding)).not.toThrow();
  });

  it('defines every plural form its language needs', () => {
    const needed = new Intl.PluralRules(locale.code).resolvedOptions().pluralCategories;
    for (const [name, value] of Object.entries(locale.messages)) {
      if (typeof value !== 'string') expect(Object.keys(value).sort(), name).toEqual(expect.arrayContaining([...needed].sort()));
    }
  });

  it('has no empty messages', () => {
    for (const [name, value] of Object.entries(locale.messages)) {
      for (const form of forms(value)) expect(form.trim(), name).not.toBe('');
    }
  });

  it('uses the same placeholders in every plural form', () => {
    for (const [name, value] of Object.entries(locale.messages)) {
      if (typeof value === 'string') continue;
      const [first, ...rest] = forms(value).map(placeholders);
      expect(first, name).toContain('count');
      for (const p of rest) expect(p, name).toEqual(first);
    }
  });
});

describe('registered locales', () => {
  it('knows uk, en, he and lt, with the direction of each language', () => {
    expect(Object.keys(LOCALES)).toEqual(['uk', 'en', 'he', 'lt']);
    expect(Object.values(LOCALES).map((l) => l.dir)).toEqual(['ltr', 'ltr', 'rtl', 'ltr']);
  });

  it('only uk is ready; en, he and lt are drafts until they are reviewed and have their final templates', () => {
    expect(filterLocales(Object.values(LOCALES), false).map((l) => l.code)).toEqual(['uk']);
    expect(filterLocales(Object.values(LOCALES), true).map((l) => l.code)).toEqual(['uk', 'en', 'he', 'lt']);
  });
});

describe('print-test templates', () => {
  it('are offered only where drafts are (dev, deploy previews), and only on /uk/', () => {
    expect(templateVariants(LOCALES.uk, true).map((v) => v.id)).toEqual(['2025', 'rgb-2026', 'cmyk-2026']);
    expect(templateVariants(LOCALES.uk, false)).toEqual([]);
    for (const locale of [LOCALES.en, LOCALES.he, LOCALES.lt]) expect(templateVariants(locale, true)).toEqual([]);
  });

  const variants = LOCALES.uk.printTest!.variants;

  it('start with what /uk/ prints without them, so production is unchanged', () => {
    const [first] = variants;
    const { uk } = LOCALES;
    expect(first).toMatchObject({
      templateUrl: uk.templateUrl,
      nameStyle: uk.nameStyle,
      archiveFileName: uk.messages.archiveFileName,
      pdfTitle: uk.messages.pdfTitle,
    });
  });

  it.each(variants)('$id: puts the name inside its own template, A4 landscape by its trim box', async (variant) => {
    expect(existsSync(`public${variant.templateUrl}`), variant.templateUrl).toBe(true);
    await expectNameInsideTemplate(variant.templateUrl, variant.nameStyle);
  });

  it('draw the name in the colour space of the template: CMYK on the print file, RGB on the others', () => {
    expect(variants.map((v) => [v.id, v.nameStyle.color.space])).toEqual([
      ['2025', 'rgb'],
      ['rgb-2026', 'rgb'],
      ['cmyk-2026', 'cmyk'],
    ]);
    expect(variants[1].nameStyle.color.value).toEqual([0.023529, 0.023529, 0.227451]); // #06063A, the template's navy
    expect(variants[2].nameStyle.color.value).toEqual([0.992, 0.945, 0.406, 0.563]); // its navy inks
  });

  it('mark the archive and the PDF title with the variant', () => {
    expect(variants.map((v) => v.archiveFileName)).toEqual(['sertyfikaty.zip', 'sertyfikaty-rgb-2026.zip', 'sertyfikaty-cmyk-2026.zip']);
    expect(variants.map((v) => v.pdfTitle)).toEqual([
      'Сертифікати — Година ШІ',
      'Сертифікати — Година ШІ (RGB 2026)',
      'Сертифікати — Година ШІ (CMYK 2026)',
    ]);
    for (const { archiveFileName } of variants) expect(archiveFileName).toMatch(/^[\x21-\x7e]+\.zip$/);
    expect(new Set(variants.map((v) => v.id)).size).toBe(variants.length);
  });
});
