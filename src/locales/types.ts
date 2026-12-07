import type { NameBox } from '../layout';

export type Direction = 'ltr' | 'rtl';

/** `draft` locales are only reachable in dev and on deploy previews. */
export type LocaleStatus = 'ready' | 'draft';

/** Count-dependent text keyed by Intl.PluralRules category; `other` is the required fallback. */
export type Plural = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };

/**
 * Every user-visible string. Placeholders are written `{name}`; `{count}` is
 * the number that selects the plural form of a `Plural` entry.
 */
export interface Messages {
  title: string;
  heading: string;
  lead: string;
  /** Read out for the language dropdown, which shows only codes. */
  languageLabel: string;
  previewLabel: string;
  /** Under the preview, opposite its label: the paper of the certificates. */
  printFormat: string;
  prevLabel: string;
  nextLabel: string;
  namesLabel: string;
  namesPlaceholder: string;
  uploadButton: string;
  studentCount: string;
  hintCsv: string;
  exampleLink: string;
  hintPrivacy: string;
  generate: string;
  download: string;
  print: string;
  /** Leaves the created certificates and goes back to editing the list. */
  back: string;

  loadingTemplate: string;
  templateLoadFailed: string;
  addAtLeastOneName: string;
  tooManyNames: string;
  generating: string;
  skipTitle: string;
  skipIntro: Plural;
  skipReason: string;
  skipRest: string;
  skipNoneValid: string;
  skipBack: string;
  skipContinue: string;
  generatedSkipped: Plural;
  generated: Plural;
  generateFailed: string;
  listChanged: string;
  noNamesInFile: string;
  importedFromFile: Plural;
  /** Title of every generated PDF (shown in the viewer's title bar); names the initiative, not a student. */
  pdfTitle: string;
  /** Name of the downloaded .zip; written like the entries inside it (see `FileNameStrategy`). */
  archiveFileName: string;
  preparingArchive: string;
  archiveDownloaded: string;
  archiveFailed: string;
  printOpened: string;
  popupBlocked: string;
}

/** How a student's name becomes a zip entry name: transliterate Cyrillic (KMU-2010), or keep the letters as they are. */
export type FileNameStrategy = 'kmu-2010' | 'keep';

export interface CsvRules {
  /** A first row is a header if any of its cells contains one of these words (lower case). */
  headerWords: readonly string[];
  /** Legacy encoding to try when a file is not valid UTF-8: what Excel writes for this language. */
  fallbackEncoding: string;
}

export interface NamePolicy {
  /**
   * Characters rewritten to the typographic apostrophe ’. A name is printed as entered, so this lists only
   * what the font cannot draw (ʼ), or, for uk, the apostrophe variants that were always unified.
   */
  apostrophes: string;
}

/**
 * Colour of the name, in the colour space of the template's own text: sRGB for screen templates, CMYK (DeviceCMYK)
 * for print templates, so the name prints with the same inks as the rest. Components are 0–1.
 */
export type NameColor = { space: 'rgb'; value: [number, number, number] } | { space: 'cmyk'; value: [number, number, number, number] };

/** How the name is printed on this locale's template. */
export interface NameStyle {
  /** Position and size range, in PDF points of the template. */
  box: NameBox;
  color: NameColor;
  /** Synthetic bold for fonts without a bold weight: outline stroke as a fraction of the font size (0 = as is). */
  emboldening: number;
}

/**
 * Another page of a locale for other recipients, at `/<code>/<slug>/`: its own template and the texts that differ.
 * Reached only by its link: language detection never leads there.
 */
export interface Audience {
  templateUrl: string;
  nameStyle: NameStyle;
  messages: Partial<Messages>;
}

/** The initiative's logo at the start of the brand bar (Wix's sits at its end on every page). */
export interface BrandLogo {
  /** Absolute URL under `public/`. */
  src: string;
  /** The initiative's name, read out instead of the picture. */
  alt: string;
  /** Size on the page in CSS pixels (the file may be larger, for sharp screens). */
  width: number;
  height: number;
}

export interface Locale {
  code: string;
  dir: Direction;
  status: LocaleStatus;
  messages: Messages;
  /** Absolute URLs under `public/`; the page lives at `/<code>/`, so relative paths would break. */
  templateUrl: string;
  fontUrl: string;
  exampleCsvUrl: string;
  csv: CsvRules;
  name: NamePolicy;
  fileNameStrategy: FileNameStrategy;
  nameStyle: NameStyle;
  /** Undefined while the initiative has no logo file yet: the bar then shows Wix only. */
  logo?: BrandLogo;
  /** Pages for other recipients, by URL slug (lower case). */
  audiences?: Readonly<Record<string, Audience>>;
  /** Set on the locale of an audience page (see `withAudience`): its slug. Such a page is kept out of search engines. */
  audience?: string;
}
