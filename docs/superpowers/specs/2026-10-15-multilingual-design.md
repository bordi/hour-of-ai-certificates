# Hour of AI — Multilingual Certificate Generator: Design

Builds on `2026-10-08-pdf-certificates-design.md` (v1, Ukrainian only). Where the two disagree, this document wins.

Initiative context: https://hourofai.com.ua — "Година ШІ", a global initiative that gives students of any age a first hour of
hands-on AI/coding. Anyone can host an event (schools, libraries, communities, parents). This tool is built for the participants
who join the initiative (event hosts and teachers issuing certificates to their students).

In Israel the local initiative is **Hour of Vibe Code**, "שעת הוויב קוד" (https://hourofvibecode.co.il, Code.org and Wix):
events where students write code in plain language with AI. Its site speaks in the plural and pairs gender forms
("תלמידים ותלמידות"); the Hebrew texts follow it (checked 2026-10-21). The Hebrew certificate is that initiative's.

## Goal

The same generator, served per language under its own URL (`/uk/`, `/en/`, `/he/`). Each language has its own UI strings,
its own certificate template (PDF), its own font, and its own list-import rules. The UI design is **not final** and will be
replaced, so logic must not depend on markup beyond element ids.

## Decisions (agreed with stakeholder, 2026-10-15)

| Topic | Decision |
|---|---|
| Language codes | ISO 639-1: `uk`, `en`, `he`, `lt`. No `/ua/` alias. |
| Languages now | `uk`, `en`, `he`; `lt` added 2026-11-11. `en` is a reference page: colleagues use it to check the translation and how the site works (decided 2026-11-11); it stays a draft (Hour of AI in Lithuania, adapted from the Ukrainian page; the Lithuanian representative reviews the texts). |
| Languages later | `ar` — **not approved**, may be added in the future. Not implemented, not in the registry. |
| URL scheme | `/<lang>/` on a single static page. A catch-all Netlify rewrite `/*` → `/index.html` (200) serves the page for every path; real files (assets, locales, fonts) still take precedence. The page reads the first path segment. |
| Language detection | See below. Applies only when the URL has no supported language code. |
| Language selection UI | None. No dropdown or switcher; the language is chosen only by the code in the URL. |
| Draft languages | `en`, `he`, `lt` are reachable in dev and on Netlify deploy previews, not in production (see "Draft languages"). Netlify deploys `main` to the live site. |
| Templates | One PDF per language, any size with A4-landscape proportions, measured by its TrimBox (a print file with bleed is larger; the preview shows each page in its own proportions, bleed included). **`he` has its final template** (2026-10-21, 1212.48 × 856.8 pt). `uk` (redesign), `en` and `lt` still use a copy of the 2025 Ukrainian template. See "Template calibration". |
| Fonts | `uk`, `en`, `lt`: Wix Madefor Display Bold (it has every Lithuanian letter). `he`: Wix Madefor Hebrew SemiBold (`WMHTV8-SemiBold.ttf`, TrueType, SIL OFL, Hebrew + Latin + Cyrillic), no synthetic bold. Web UI: Wix Madefor Text (Google Fonts); Hebrew characters come from Wix Madefor Hebrew Regular and SemiBold (`WMHTV8-*.ttf`, `@font-face` limited to Hebrew by `unicode-range`, so other pages never load them; 700 falls back to 600). |
| Hebrew names on `uk`/`en`/`lt` | Not printed, by decision (2026-10-21): their font has no Hebrew, and Israel has its own initiative and page (`/he/`). The skip dialog names them; no fallback font. |
| Name style | Per locale: position and size range (`box`), colour (the template's own text colour, in its colour space: sRGB, or CMYK on a CMYK print file) and synthetic-bold strength, all in the template's own points. |
| Print test of the 2026 `uk` templates | Decided 2026-12-02. A selector "Шаблон (тест друку)" on `/uk/` in draft-enabled builds only (see "Print test of templates"). The user chooses between RGB and CMYK after printing. |
| Name on certificate | Printed exactly as entered (no reordering, no case changes). Locale-specific normalisation only where the font cannot render the character. Letters with diacritics (`é`, `ñ`, `ü`, `ø`, `ł`, …) are never stripped or replaced. |
| Zip entry names | Option B: keep the student's name with its original letters (including diacritics and Hebrew), with a leading number. Correct names matter more than ASCII-only. Must be verified on Windows and macOS. The archive itself is named in the page's language (`messages.archiveFileName`). |
| PDF title | Per language, the same for every file and never a student's name (decided 2026-11-11): `Сертифікати — Година ШІ`, `Certificates — Hour of AI`, `תעודות — שעת הוויב קוד`, `Sertifikatai — DI valanda` (`messages.pdfTitle`). Before, every language had the Ukrainian title, and a single certificate was titled with the name. |
| README | Added (`README.md`), including "How to add a language". |
| Everything else | Unchanged from v1: client-side only, no analytics, desktop only, 300-name limit. |

## Language detection (root and unknown paths)

1. First path segment is a supported language, or an alias of one (`ru` → `uk`, `iw` → `he`) → use it. So `/ru/` always ends on `/uk/`.
2. Otherwise walk `navigator.languages` in order and take the **first** entry that resolves:
   - base subtag `ru` → `uk`;
   - legacy `iw` → `he`;
   - base subtag supported (`uk`, `en`, `he`) → that language.
3. Nothing resolved → `en`.
4. Redirect with `location.replace('/<lang>/')` (no history entry). `/he` → `/he/`.

Unknown segments such as `/fr/` are treated as "no language code". Pure function `detectLocale(pathname, languages)`, unit-tested.

This only works if the host serves the page for unknown paths too, hence the catch-all rewrite. A per-language rewrite would answer
`/fr/` with Netlify's 404 before any script runs. Trade-off: a mistyped file path returns the page (200) instead of a 404.

**Verification caveat.** `vite dev` and `vite preview` serve `index.html` for every path, so they hide hosting problems. Anything about
routing, rewrites, headers or redirects is verified on a Netlify deploy preview, not only locally.

## Draft languages

A locale has `status: 'ready' | 'draft'`. While `en` and `lt` use a copy of the Ukrainian template, and until their texts are reviewed (`he` too), they are `draft`: the
certificate text would be Ukrainian on an English or Hebrew page. Draft locales work in `npm run dev` (so UI and RTL can be built
and tested) and on Netlify deploy previews, so reviewers can open them by editing the language code in the URL. They are **not** reachable on
the production site: there `/en/` or `/he/` is treated like any unsupported code and goes through language detection. They
become `ready` when their real template is placed and calibrated. `uk` is `ready`.

Mechanism: the build flag `VITE_ENABLE_DRAFT_LOCALES`. `npm run dev` enables it; on Netlify it is set per deploy context in
`netlify.toml` (`true` for `deploy-preview` and `branch-deploy`, `false` for `production`). `detectLocale` and the router only
know the locales the flag allows.

Release flow: pushing to `main` deploys production (only `ready` locales). Agreed 2026-11-11: merge after the translation review, with `he` flipped to `ready` in the same pull request; `lt` and `en` follow when their templates exist (plan, Task 13, "Release plan"). Later, a separate push puts the final PDFs in place,
sets the locale's `nameStyle`, and flips a locale to `ready`. Deploy Previews are enabled for the Netlify site (confirmed by the stakeholder).

**There is no language switcher.** The language is changed only by editing the code in the URL (`/uk/` → `/en/`). Reviewers get
a deploy-preview link and change the code themselves.

## Print test of templates

The 2026 Ukrainian design came as two files: `template-2026-rgb.pdf` (from Figma: sRGB, 842 × 595, text in outlines, 63 KB) and
`template-2026-cmyk.pdf` (from Illustrator: DeviceCMYK without an output profile, not PDF/X; A4 + 3 mm bleed, MediaBox
858.898 × 612.283, TrimBox 8.504–850.394 × 8.504–603.78; 943 KB). Which one replaces the 2025 template is decided after a print test.

- **Where.** A selector above the generate button, only on `/uk/` and only where draft locales are (`VITE_ENABLE_DRAFT_LOCALES`:
  dev and deploy previews). Production has no selector and prints the 2025 template, as before.
- **Variants** (`printTest` in `src/locales/uk.ts`, its texts in Ukrainian only, not in `Messages`: it is a temporary tool):
  "Поточний (2025)" (default, equal to the locale's own template and style), "Новий, RGB (A4)", "Новий, CMYK (A4 + 3 мм на обріз)".
- **Changing the variant** drops created certificates (as a list edit does), loads that template and its name style.
- **Colour.** The name takes the template's own navy: `#06063A` in RGB on the RGB file, `0.992 0.945 0.406 0.563` in DeviceCMYK on the
  CMYK file (`nameStyle.color.space`), so it prints with the same inks as the rest of the certificate.
- **File names.** The archive is `sertyfikaty-rgb-2026.zip` / `sertyfikaty-cmyk-2026.zip` (the 2025 one stays `sertyfikaty.zip`); the
  PDF title is `Сертифікати — Година ШІ (RGB 2026)` / `(CMYK 2026)`.
- **Several content streams.** The Illustrator file keeps its page contents as a direct array of streams. pdf-lib copies an object shared
  by the copied pages only once, so every page got the same list and every name landed on every page (found in the preview,
  2026-12-02). Each copied page now gets its own copy of the array.
- The CMYK file is public for now (it is in `public/`, so production serves it as a file, unused). After the test the unused files are
  removed and the chosen one becomes `public/locales/uk/template.pdf`.

## Locale registry

`src/locales/index.ts` is the single place that knows which languages exist. Each locale provides:

| Field | Purpose |
|---|---|
| `code`, `dir` (`ltr`/`rtl`), `status` | Identity, `<html lang dir>`, draft gating |
| `messages` | All UI strings; typed by a shared `Messages` interface so a missing key fails `tsc` |
| `templateUrl` | `/locales/<lang>/template.pdf` |
| `fontUrl` | Font able to render this script (and Latin, for foreign names) |
| `nameStyle` | `box` (name position/size range for this template), `color`, `emboldening` |
| `csv.headerWords`, `csv.fallbackEncoding` | Header detection: the first row is a header when every column with letters has a header word and no column has a number. Changed 2026-11-11: "any word of any column" dropped real first students (`תלמיד 1`, a surname such as "Клас"). A header that slips through stays visible and is easy to delete; a lost student is not noticed; legacy Excel encoding (`windows-1251` / `windows-1255` / `windows-1252` / `windows-1257`) |
| `normalizeName` policy | Which characters are rewritten (see below) |
| `fileNameStrategy` | How zip entry names are built (see below) |

Plurals use `Intl.PluralRules(code)`; message entries that depend on a count take the plural category. `pluralUk` is removed.

## File layout

```
public/locales/<lang>/template.pdf
public/locales/<lang>/example.csv
public/fonts/<font files + licences>
src/locales/index.ts          registry, lookup
src/locales/<lang>.ts         messages + locale config
src/i18n.ts                   t(), applyToDocument()
src/detect-locale.ts          detectLocale()
```

Asset URLs are absolute (`/locales/...`), because the page now lives under nested paths.

## RTL (Hebrew) — checklist

The PDF side and the UI side are separate problems.

**PDF name rendering**
- pdf-lib draws glyphs in the order given and has no bidirectional algorithm. Its shaping engine (fontkit) does one naive thing of its
  own: if the first lettered character of a text is from a right-to-left script (Hebrew, Arabic), it **reverses every glyph of that text**,
  Latin words and digits included. Feeding it a correctly ordered visual string therefore reverses it a second time (found by rendering
  `Ivan דני`: the Latin word came out mirrored).
- So a name is split with `bidi-js` (Unicode UAX #9, base direction = the locale's) into runs of one direction, in visual order, and drawn
  run by run. A right-to-left run is handed over in logical order and fontkit's reversal turns it into visual order; where the engine
  would do the opposite of what the run needs (a left-to-right run, or a right-to-left run without letters to detect the script from)
  the text is reversed beforehand. Digits and Latin words inside Hebrew keep their own order.
- Splitting works on grapheme clusters, so niqqud and accents stay with their letter; brackets in right-to-left runs are swapped for their
  mirror image. Bidi control characters (LRM, RLM, embeddings, isolates) are stripped from names when they are read.
- Wrapping to two lines and the font-size fit work on the logical text (glyph widths do not depend on order), so the first logical words
  go on the top line whatever the direction; each line is then drawn run by run.
- Name order is never swapped ("as entered").
- The font must contain Hebrew **and** Latin (and `׳`, `״`, `’`). `WixMadeforDisplay-Bold.ttf` (uk, en) has no Hebrew at all.
  `WMHTV8-SemiBold.ttf` (he) has Hebrew letters, niqqud, `׳ ״ ־`, Latin with diacritics, Cyrillic, digits, `'` and `’` (not `ʼ`,
  which the `he` name policy rewrites to `’`); it is checked by a test that every name of the locale's example list can be drawn.
- **Use TrueType (.ttf) fonts.** pdf-lib's subset of a CFF font (.otf) prints the wrong glyphs (`!"#$%…`) in macOS Preview, while
  pdf.js (the page preview) shows it correctly, so the bug is easy to miss. CFF fonts are therefore embedded whole (`canSubset`), and
  pdf-lib then labels them as TrueType (`CIDFontType2`/`FontFile2`), which only macOS Preview and pdf.js are verified to accept. All
  fonts in use are TrueType and subset (the first Hebrew font, `WMHT-V7-Regular.otf`, was replaced on 2026-10-28). Check PDFs outside pdf.js.
- **Niqqud and other combining marks are positioned (2026-11-11).** The font places marks with GPOS offsets; fontkit computes
  them, but pdf-lib draws glyphs by advance width only, so marks landed beside their letter. A run that contains combining marks
  (`\p{M}`) is now drawn glyph by glyph at fontkit's positions (`placeGlyphs`). Runs without marks are drawn as a whole, exactly as
  before (the PDF is byte-identical). If a glyph cannot be drawn on its own (pdf-lib would encode another glyph for its text), the run
  falls back to the old drawing. A mark the font has no anchor for (e.g. a tilde over `ū` in Wix Madefor Display) stays where it was.
  Such a name is split into single glyphs in the PDF's text layer, so searching or copying it there may not find it whole.
- Before generating, check glyph coverage per name: a glyph the font lacks is printed as an empty box, silently. Names that cannot be
  drawn are not printed. If there are any, a dialog (native `<dialog>`, Escape or "back" cancel) lists each such name with the characters
  that are missing and offers two choices: **go back to editing the list** (the default), or **create certificates for the remaining
  names** (the button shows how many). When no name passes, only "back" is offered. After "create for the rest" the status line says how
  many names were left out. This is what users see today's font limitation as (Hebrew names), and it stays useful afterwards (for example
  for characters no font covers).
- Names are NFC-normalised before drawing, so a decomposed `é` (`e` + U+0301) typed or pasted on macOS is drawn as one glyph.

**Input**
- Textarea uses `dir="auto"` so Hebrew and Latin lines align naturally.
- CSV fallback encoding for Hebrew Excel exports is `windows-1255` (today's code falls back to `windows-1251` for everything).
- Header words: `שם`, `שם פרטי`, `שם משפחה`, `תלמיד`, `תלמידים`, `כיתה`.
- Apostrophe normalisation (`'` → `’`) exists because the Ukrainian font lacks `ʼ`. It must not run blindly on Hebrew:
  `ג'ורג'` is legitimate. Rule: rewrite a character only if the locale's font cannot render it. `uk` keeps its v1 behaviour
  (all apostrophe variants → `’`); `en` and `he` do not touch `'` (`O'Brien` stays as typed), only `ʼ`, which the font lacks.

**UI**
- `<html lang="he" dir="rtl">`; layout moves to logical CSS properties (`margin-inline`, `text-align: start`, `inset-inline`).
  The grid mirrors automatically.
- The preview canvas always shows the PDF as-is: it is forced to `direction: ltr`. pdf.js draws text with `fillText`, which follows the
  canvas's CSS direction; on an rtl page every glyph of the name would be anchored at its right edge and the letters would overlap
  (found while checking Task 8). Only the surroundings of the preview mirror.
- Pager: "previous/next" arrows swap direction in RTL (use logical meaning, not fixed `◀ ▶`). The counter ("2 / 4") is forced left to right;
  otherwise the bidi algorithm shows it as "4 / 2".
- User data inside status messages (the imported file name) is wrapped in Unicode FSI…PDI (`isolate()`), the plain-text form of `<bdi>`
  (status text is set with `textContent`, so markup is not an option), so Latin/Hebrew runs do not scramble the sentence.
- Counters and plurals use the Hebrew categories from `Intl.PluralRules`.

**Zip entry names** (Hebrew-relevant details below)

## Zip entry names (option B)

Format stays `NN_<name>.pdf`; the number comes first (it is a stable anchor in mixed RTL/LTR display and keeps entries unique).

Per-locale strategy:

| Locale | Strategy |
|---|---|
| `uk` | Cyrillic is transliterated (KMU-2010) as today. Any other letter is **kept as is** (`José Шевченко` → `José_Shevchenko`). Fixes today's behaviour, where `é` is dropped (`Jos`). |
| `en` | Keep Unicode letters, including diacritics (`José` stays `José`). No transliteration. |
| `he` | Keep Unicode letters. NFC-normalise (macOS filesystems use NFD), replace whitespace runs with `_`. |
| `lt` | Keep Unicode letters (`Žemaitė` stays `Žemaitė`), as `en`. |

The archive is named per language, written like its entries: `sertyfikaty.zip` (uk, ASCII), `certificates.zip` (en),
`תעודות.zip` (he), `sertifikatai.zip` (lt). A test keeps it a valid file name ending in `.zip`, ASCII for `kmu-2010`.

Sanitising (shared by all strategies): keep letters, combining marks and digits (`\p{L}\p{M}\p{N}`); collapse everything else to `_`.
Nothing is transliterated or stripped unless it is illegal in a file name. Apostrophes (`' ʼ ’` `` ` `` and the Hebrew geresh `׳`) are dropped
rather than turned into `_`, so `O'Brien` becomes `OBrien` in every language (as the Ukrainian transliteration already did):
- remove `\ / : * ? " < > |`, control characters, and **bidi control characters** (U+200E/F, U+202A–E, U+2066–9);
- trim trailing dots/spaces (Windows rejects them); cap the name part at 100 bytes of UTF-8, cutting on grapheme boundaries;
- empty result → `student`.

Compatibility: JSZip sets the zip UTF-8 flag for non-ASCII names. Windows 10+ Explorer and macOS Archive Utility read it; older
tools may not. **Manual check on Windows and macOS is mandatory before `he` becomes `ready`.** If a platform garbles names, fall
back to Unicode-path extra fields or to numbered ASCII for that platform.

## Template calibration

Each template has its own `nameStyle.box` (centre, max width, baselines, size range) in that template's points. How it is measured:
1. render the template and find the name line and the label above it (pixel scan of a high-resolution render);
2. from the font's metrics, put the baseline so descenders clear the line by about 4 pt and the tallest letters (accented
   capitals) stay below the label, for one line at `maxSize` and for two lines at `twoLineMaxSize`;
3. `maxWidth` ≈ 96 % of the line (as on the 2025 template);
4. render a short, a long (one line, shrunk), a very long (two lines), a mixed Hebrew/Latin and a Latin/Cyrillic name with
   descenders, and look at them.

| Locale | Template | Line | Box |
|---|---|---|---|
| `uk`, `en`, `lt` | 2025 Ukrainian, 842 × 595 | y 337, x 151–691 | centre 421, width 520, baseline 350, 36–20 pt, two lines 26 pt from 346 |
| `he` | 2026 Hebrew, 1212.48 × 856.8 | y 437, x 394.5–818; label from y 495 | centre 606.25, width 408, baseline 450, 36–20 pt, two lines 22 pt from 447; colour `#116DFF`; SemiBold, no synthetic bold |
| `uk` print test | 2026 RGB, 842 × 595 | x 167.0–674.9; top 159.0 (left) to 157.9 (right): it slopes by 1 pt; label down to y 217.2; green dot x 652–680, y 200–228 | centre 421, width 460, baseline 171, 36–20 pt, two lines 22 pt from 168; colour `#06063A` |
| `uk` print test | 2026 CMYK, 858.898 × 612.283 (trim from 8.504) | x 174.7–683.2; top 166.8 to 165.7; label down to 225.2; dot x 660–688, y 208–236 | centre 429, width 460, baseline 179, 36–20 pt, two lines 22 pt from 176; CMYK 0.992 0.945 0.406 0.563 |

The 2026 Ukrainian boxes (measured 2026-12-02 on macOS renders): Wix Madefor Display Bold reaches 0.21 em below the baseline (g, у, р)
and 0.988 em above it (Å). One line at 36 pt and two at 22 pt keep descenders 4.4 pt above the line and accents at least 2 pt below
the label; two lines at 26 pt (as on the 2025 template) would reach the label. The width is 460 pt, not 96 % of the line, so a wide
name with a tall last letter stays clear of the green dot. The CMYK artwork sits about 7.9 pt up and right of the RGB one (not exactly
the 8.504 pt bleed), so each file is measured on its own. The line's slope is to be checked and, if needed, fixed in the PDF later (user).

A test checks that every box (and every print-test variant's box) lies inside its template's trim box and that every template is
A4 landscape by its trim box. Still to do (plan,
Task 13): the final `uk` (redesign), `en` and `lt` templates, their boxes, and moving the 2025 template to `assets/` when it is replaced.

## Out of scope

Arabic (`ar`), a language switcher or dropdown, `/ua/` alias, per-language SEO/`hreflang`, language persistence beyond the URL, mobile layout, the final UI
design, any server-side processing.

## Open items

- Final templates for `uk` (redesign: RGB or CMYK, chosen after the print test), `en` and `lt`, and their calibration; their fonts (Hebrew is settled).
- The Lithuanian name of the initiative, „DI valanda“, is a draft; the Lithuanian representative confirms it with the texts.
- UI design (will replace markup and CSS only).
