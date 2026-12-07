import { existsSync, readFileSync } from 'node:fs';
import { PDFDocument, type PDFPage } from 'pdf-lib';
import { describe, it, expect } from 'vitest';
import { LOCALES, filterLocales, getLocale, withAudience, type NameStyle, type Plural } from '../src/locales';
import { flattenTemplate, printProblems } from '../scripts/flatten-template';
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
    for (const url of [locale.templateUrl, locale.fontUrl, locale.exampleCsvUrl, ...(locale.logo ? [locale.logo.src] : [])]) {
      expect(url).toMatch(/^\//);
      expect(existsSync(`public${url}`), url).toBe(true);
    }
  });

  it('puts the name inside its own template, which is A4 landscape (by its trim box)', async () => {
    await expectNameInsideTemplate(locale.templateUrl, locale.nameStyle);
  });

  it('has a template that prints whole from Chrome: no soft masks of graphics states, no transparency groups', async () => {
    expect(printProblems(await PDFDocument.load(readFileSync(`public${locale.templateUrl}`)))).toEqual([]);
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

describe('brand logos', () => {
  it('Hour of AI on uk, en and lt; CodeAI on he (the Israeli initiative)', () => {
    expect(Object.values(LOCALES).map((l) => [l.code, l.logo?.alt])).toEqual([
      ['uk', 'Hour of AI'],
      ['en', 'Hour of AI'],
      ['he', 'CodeAI'],
      ['lt', 'Hour of AI'],
    ]);
  });

  it('keeps each logo\'s proportions on the page', () => {
    // SVG: its width and height; PNG: its pixel size from the IHDR chunk.
    for (const { logo } of Object.values(LOCALES)) {
      const file = readFileSync(`public${logo!.src}`);
      const [w, h] = logo!.src.endsWith('.png')
        ? [file.readUInt32BE(16), file.readUInt32BE(20)]
        : [...file.toString().matchAll(/(?:width|height)="([\d.]+)"/g)].slice(0, 2).map((m) => Number(m[1]));
      expect(w / h, logo!.src).toBeCloseTo(logo!.width / logo!.height, 1);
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

/** Templates made from a Figma export in assets/figma/ by `npm run flatten-template -- <export> <template>`. */
const FROM_FIGMA = [
  ['uk-participants.pdf', LOCALES.uk.templateUrl],
  ['en-participants.pdf', LOCALES.en.templateUrl],
  ['lt-participants.pdf', LOCALES.lt.templateUrl],
  ['uk-organizers.pdf', LOCALES.uk.audiences!.organizers.templateUrl],
] as const;

describe.each(FROM_FIGMA)('template from assets/figma/%s', (source, templateUrl) => {
  it(`is ${templateUrl}, flattened (run the script again after replacing the export)`, async () => {
    const { bytes } = await flattenTemplate(new Uint8Array(readFileSync(`assets/figma/${source}`)));
    expect(Buffer.from(bytes).equals(readFileSync(`public${templateUrl}`))).toBe(true);
  });
});

describe.each([LOCALES.uk, LOCALES.en, LOCALES.lt])('$code template', (locale) => {
  it('is the 2026 design, with one calibration for all of them: the name in its navy #06063A, RGB like the template', () => {
    expect(locale.nameStyle).toBe(LOCALES.uk.nameStyle);
    expect(locale.nameStyle.color).toEqual({ space: 'rgb', value: [0.023529, 0.023529, 0.227451] });
  });
});

const audiencePages = Object.values(LOCALES).flatMap((locale) =>
  Object.keys(locale.audiences ?? {}).map((slug) => ({ id: `${locale.code}/${slug}`, locale, page: withAudience(locale, slug)! })),
);

describe('audience pages', () => {
  it('uk has the organisers\' page; no other locale has one yet', () => {
    expect(audiencePages.map((a) => a.id)).toEqual(['uk/organizers']);
  });

  it('withAudience knows only the slugs a locale lists', () => {
    expect(withAudience(LOCALES.uk, 'xyz')).toBeUndefined();
    expect(withAudience(LOCALES.uk, 'toString')).toBeUndefined();
    expect(withAudience(LOCALES.he, 'organizers')).toBeUndefined();
  });

  describe.each(audiencePages)('$id', ({ locale, page }) => {
    it('has a URL slug of lower-case letters, and a template of its own that exists', () => {
      expect(page.audience).toMatch(/^[a-z-]+$/);
      expect(page.templateUrl).not.toBe(locale.templateUrl);
      expect(existsSync(`public${page.templateUrl}`), page.templateUrl).toBe(true);
    });

    it('puts the name inside its template, which is A4 landscape and prints whole from Chrome', async () => {
      await expectNameInsideTemplate(page.templateUrl, page.nameStyle);
      expect(printProblems(await PDFDocument.load(readFileSync(`public${page.templateUrl}`)))).toEqual([]);
    });

    it("keeps the locale's other texts and names its files apart from the locale's", () => {
      expect(page.messages.archiveFileName).not.toBe(locale.messages.archiveFileName);
      expect(page.messages.pdfTitle).not.toBe(locale.messages.pdfTitle);
      expect(page.messages.archiveFileName).toMatch(locale.fileNameStrategy === 'kmu-2010' ? /^[\x21-\x7e]+\.zip$/ : /\.zip$/);
      for (const [key, value] of Object.entries(page.messages)) {
        const own = locale.audiences![page.audience!].messages[key as keyof typeof page.messages];
        expect(value, key).toEqual(own ?? locale.messages[key as keyof typeof page.messages]);
        for (const form of forms(value)) expect(form.trim(), key).not.toBe('');
      }
      expect(placeholders(page.messages.studentCount)).toEqual(['count']);
    });
  });
});
