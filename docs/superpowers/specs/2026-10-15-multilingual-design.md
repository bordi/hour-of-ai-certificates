# Hour of AI — Multilingual Certificate Generator: Design

Builds on `2026-10-08-pdf-certificates-design.md` (v1, Ukrainian only). Where the two disagree, this document wins.

Initiative context: https://hourofai.com.ua — "Година ШІ", a global initiative that gives students of any age a first hour of
hands-on AI/coding. Anyone can host an event (schools, libraries, communities, parents). This tool is built for the participants
who join the initiative (event hosts and teachers issuing certificates to their students).

In Israel the local initiative is **Hour of Vibe Code**, "שעת הוויב קוד" (https://hourofvibecode.co.il, Code.org and Wix):
events where students write code in plain language with AI. Its site speaks in the plural and pairs gender forms
("תלמידים ותלמידות"); the Hebrew texts follow it (checked 2026-10-21). The Hebrew certificate is that initiative's.

## Goal

The same generator, served per language under its own URL (`/uk/`, `/en/`, `/he/`, `/lt/`). Each language has its own UI strings,
its own certificate template (PDF), its own font, and its own list-import rules. The page follows the 2026 design from Figma
(since 2026-12-07, "UI design 2026"); logic still depends on markup only through element ids and `data-*` attributes.

## Decisions (agreed with stakeholder, 2026-10-15)

| Topic | Decision |
|---|---|
| Language codes | ISO 639-1: `uk`, `en`, `he`, `lt`. No `/ua/` alias. |
| Languages now | `uk`, `en`, `he`, `lt` (`lt` added 2026-11-11: Hour of AI in Lithuania, adapted from the Ukrainian page). All four are `ready` and on production since 2026-12-07. `en` began as a reference page for colleagues (2026-11-11) and is now a page like the others. |
| Languages later | `ar` — **not approved**, may be added in the future. Not implemented, not in the registry. |
| URL scheme | `/<lang>/` on a single static page. A catch-all Netlify rewrite `/*` → `/index.html` (200) serves the page for every path; real files (assets, locales, fonts) still take precedence. The page reads the first path segment. |
| Language detection | See below. Applies only when the URL has no supported language code. |
| Language selection UI | The code in the URL; since 2026-12-07 also a dropdown of the language codes in the page header ("UI design 2026"). |
| Draft languages | A new language starts as a draft: reachable in dev and on Netlify deploy previews, not in production (see "Draft languages"). None is a draft now. Netlify deploys `main` to the live site. |
| Templates | One PDF per language, any size with A4-landscape proportions, measured by its TrimBox (a print file with bleed is larger; the preview shows each page in its own proportions, bleed included). **`he` has its final template** (2026-10-21, 1212.48 × 856.8 pt): one JPEG image (2526 × 1785 px) over the page, with a 3 px black frame along its edges (about 0.35 mm on A4) that is part of the design as supplied; kept (stakeholder, 2026-12-07). `uk`, `en` and `lt` have the 2026 design from Figma (2026-12-03), vector, flattened for print (see "Print defect of Figma templates"). See "Template calibration". |
| Fonts | `uk`, `en`, `lt`: Wix Madefor Display Bold (it has every Lithuanian letter). `he`: Wix Madefor Hebrew SemiBold (`WMHTV8-SemiBold.ttf`, TrueType, SIL OFL, Hebrew + Latin + Cyrillic), no synthetic bold. Web UI: Wix Madefor Text (Google Fonts); Hebrew characters come from Wix Madefor Hebrew Regular and SemiBold (`WMHTV8-*.ttf`, `@font-face` limited to Hebrew by `unicode-range`, so other pages never load them; 700 falls back to 600). |
| Hebrew names on `uk`/`en`/`lt` | Not printed, by decision (2026-10-21): their font has no Hebrew, and Israel has its own initiative and page (`/he/`). The skip dialog names them; no fallback font. |
| Name style | Per locale: position and size range (`box`), colour (the template's own text colour, in its colour space: sRGB, or CMYK on a CMYK print file) and synthetic-bold strength, all in the template's own points. |
| Print test of the 2026 `uk` templates | Done 2026-12-03: **RGB** chosen; the test's selector and the CMYK file are removed (see "Print test of templates"). |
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
   - base subtag supported (`uk`, `en`, `he`, `lt`) → that language.
3. Nothing resolved → `en`.
4. Redirect with `location.replace('/<lang>/')` (no history entry). `/he` → `/he/`.

Unknown segments such as `/fr/` are treated as "no language code". The second segment may name an audience page of the
chosen locale (see "Audience pages"); otherwise it is dropped (`/uk/xyz/` → `/uk/`). Pure function `detectLocale(pathname, languages)`, unit-tested.

This only works if the host serves the page for unknown paths too, hence the catch-all rewrite. A per-language rewrite would answer
`/fr/` with Netlify's 404 before any script runs. Trade-off: a mistyped file path returns the page (200) instead of a 404.

**Verification caveat.** `vite dev` and `vite preview` serve `index.html` for every path, so they hide hosting problems. Anything about
routing, rewrites, headers or redirects is verified on a Netlify deploy preview, not only locally.

## Draft languages

A locale has `status: 'ready' | 'draft'`. **Since 2026-12-07 all four (`uk`, `en`, `he`, `lt`) are `ready`** (stakeholder: production
gets everything implemented; the texts go live without the native-speaker review, fixes follow in the locale files). As a
consequence, a visitor whose browser language is not supported lands on `/en/` instead of `/uk/`. The rest of this section
describes the mechanism, which stays for any new language. Draft locales work in `npm run dev` (so UI and RTL can be built
and tested) and on Netlify deploy previews, so reviewers can open them by editing the language code in the URL. They are **not** reachable on
the production site: there `/en/` or `/he/` is treated like any unsupported code and goes through language detection. They
become `ready` when their real template is placed and calibrated. `uk` is `ready`.

Mechanism: the build flag `VITE_ENABLE_DRAFT_LOCALES`. `npm run dev` enables it; on Netlify it is set per deploy context in
`netlify.toml` (`true` for `deploy-preview` and `branch-deploy`, `false` for `production`). `detectLocale` and the router only
know the locales the flag allows.

Release flow: pushing to `main` deploys production (only `ready` locales). Agreed 2026-11-11: merge after the translation review, with `he` flipped to `ready` in the same pull request; `lt` and `en` follow when their templates exist. Replaced 2026-12-07: all three are `ready` before the merge (plan, Task 13, "Release plan"). Later, a separate push puts the final PDFs in place,
sets the locale's `nameStyle`, and flips a locale to `ready`. Deploy Previews are enabled for the Netlify site (confirmed by the stakeholder).

The language is changed by the code in the URL (`/uk/` → `/en/`) or, since 2026-12-07, by the dropdown in the header, which lists
only the locales the build serves: on production no draft appears in it.

## Print test of templates (done 2026-12-03)

The 2026 Ukrainian design came as an RGB file from Figma (842 × 595) and a CMYK file from Illustrator (A4 + 3 mm bleed). A
selector on `/uk/` in dev and on deploy previews let the stakeholder print both. Decision (stakeholder, 2026-12-03): **RGB**. The
selector, `printTest` and the CMYK file are removed. What stays from the test:
- **Colour space of the name** (`nameStyle.color.space`: `rgb` or `cmyk`), so a future print file can take the name in its own inks.
- **A4 by the trim box**, so a template with bleed passes the checks.
- **Several content streams.** The Illustrator file kept its page contents as a direct array of streams. pdf-lib copies an object
  shared by the copied pages only once, so every page got the same list and every name landed on every page (found 2026-12-02).
  Each copied page now gets its own copy of the array.

## Print defect of Figma templates (fixed 2026-12-03)

Printing the RGB certificates from Chrome on A4 lost the right part of the page: only a 595 × 595 square came out. Cause: Figma
writes its clipping as soft masks (an ExtGState `/SMask` with an `/Alpha` group that fills one rectangle: the whole page, and the
logo box) and puts the artwork in transparency groups. Chrome turns a landscape page to print it on portrait A4 but places such
a mask without the turn. Soft masks of images (the 2025 template) do not have this problem.

Fix: `scripts/flatten-template.ts` (`npm run flatten-template -- <export> <template>`). An opaque rectangle as an alpha mask is the
same as a clip to it, so each such mask becomes `… re W n` where the mask was set, and the groups are dropped (opaque content
composites the same without them). Anything else (partial transparency, blend modes, luminosity masks, curves or images in a
mask) stops the script with an error. macOS renders of each template before and after differ by at most 3 of 255 per channel
(anti-aliasing). The stakeholder confirmed the print of a flattened file (2026-12-03). The Figma exports are kept in
`assets/figma/`; tests check that no template has soft masks of graphics states or transparency groups, and that each template
is exactly the flattened form of its export.

## Audience pages

A locale may have pages for other recipients at `/<code>/<slug>/` (`audiences` in the locale file): a template, a name style and
the messages that differ; the rest are the locale's. `withAudience(locale, slug)` builds that page's locale, and the router
activates it, so the app works unchanged.

- **`/uk/organizers/`** (agreed 2026-12-03): certificates the Hour of AI team makes for event organisers and sends them. Template
  `public/locales/uk/template-organizers.pdf` (flattened from `assets/figma/uk-organizers.pdf`; the participants' layout, so the
  same name style). Texts: heading «Сертифікати організаторів «Година ШІ»», «Список організаторів», «Організаторів: {count}»,
  PDF title «Сертифікати організаторів — Година ШІ», archive `sertyfikaty-orhanizatoriv.zip`.
- **Visibility.** On production, reached only by its link: nothing links to it, language detection never leads there, and the
  page sets `<meta name="robots" content="noindex">`.
- **URLs.** Case-insensitive and canonical with a slash (`/UK/Organizers` → `/uk/organizers/`). An unknown slug, or a locale
  without that audience (`/he/organizers/`), leads to the locale's page. An unsupported code keeps the slug if the detected locale
  has it (`/fr/organizers/` with a Ukrainian browser → `/uk/organizers/`); `/en/organizers/` → `/en/`, since `en` has no organisers' page.
- No Netlify change: the catch-all rewrite already serves every path.

## UI design 2026

The page follows the Figma design of the site (file `0TP3AhIOIOeCd2BsbeNzyP`, page «Сертифікат», frames 975:63035 before
creating and 975:63661 after), the same for every language and mirrored for `rtl`. Its colours, text styles (Heading 36/1.1,
Title 20/1.3 bold, Body 16/1.4, Label 14), radii and 52 px buttons are in `src/styles.css`.

- **Layout.** A brand bar (the initiative's logo at its start, Wix at its end), the heading and lead, then two cards: the
  preview with its label, the pager (`1/N`) and the paper format ("A4 · Альбомна"), and the panel with the list.
- **Two steps** (`data-step` on `#layout`). Before creating only "create" shows; after it, "download", "print" and "back", and
  the privacy note moves above the file hint, as in the design. "Back" returns to the same list, editable, and drops the
  certificates; any edit of the list does the same (decided 2026-12-07).
- **Logos.** `logo` in the locale (`src/locales/brand.ts`): Hour of AI on `uk`, `en`, `lt`; **CodeAI** on `he` (the Israeli
  initiative; the stakeholder's PNG, cropped and scaled to 3× its 21 px height). Wix on every page.
- **Language dropdown** (decided 2026-12-07): in the design's place for the "Сертифікат для учня" dropdown, at the end of the
  heading's row (Frame 5: a 52 px outlined pill, Label 14, the chevron `public/icons/chevron-left.svg` turned down). It lists the
  codes of the served languages in capitals (UK, EN, HE, LT), the page's own selected; choosing one opens `/<code>/`, a fresh
  page with an empty list. A native `<select>` named "Мова" / "Language" / "שפה" / "Kalba" (`languageLabel`). The organisers'
  page is never in it: it shows `UK` there and stays reachable by its URL only. Hidden when the build serves one language.
- **Not taken from the design** (decided 2026-12-07): the certificate-type choice ("Сертифікат для учня"); a placeholder name on
  the blank preview (the clean template shows); the footer.
- The design has no error state; errors use a red (`--error`) that reads on white.
- **Preview drawn larger, then shrunk** (2026-12-07, `src/supersample.ts`). pdf.js drew the page straight at the canvas size;
  the Hebrew template's image (2526 px) shrunk about 3.5 times turned its 2 px line under the name into a pale trace at 1×
  pixel density, while the signature line stayed dark (which canvas pixels a line falls on decides it). The page is now drawn
  off screen at four times the canvas width (at most 3072 px) and halved step by step with smoothing onto the canvas.
  Measured in Chrome on `/he/` at 1×: the line under the name went from darkness 95 to 200 (the signature line 199). PDFs are
  unchanged.

## Locale registry

`src/locales/index.ts` is the single place that knows which languages exist. Each locale provides:

| Field | Purpose |
|---|---|
| `code`, `dir` (`ltr`/`rtl`), `status` | Identity, `<html lang dir>`, draft gating |
| `messages` | All UI strings; typed by a shared `Messages` interface so a missing key fails `tsc` |
| `templateUrl` | `/locales/<lang>/template.pdf` |
| `fontUrl` | Font able to render this script (and Latin, for foreign names) |
| `nameStyle` | `box` (name position/size range for this template), `color`, `emboldening` |
| `logo` (optional) | The initiative's logo in the brand bar: file, alt text, size on the page |
| `audiences` (optional) | Pages for other recipients by URL slug: template, name style, messages that differ |
| `csv.headerWords`, `csv.fallbackEncoding` | Header detection: the first row is a header when every column with letters has a header word and no column has a number. Changed 2026-11-11: "any word of any column" dropped real first students (`תלמיד 1`, a surname such as "Клас"). A header that slips through stays visible and is easy to delete; a lost student is not noticed; legacy Excel encoding (`windows-1251` / `windows-1255` / `windows-1252` / `windows-1257`) |
| `normalizeName` policy | Which characters are rewritten (see below) |
| `fileNameStrategy` | How zip entry names are built (see below) |

Plurals use `Intl.PluralRules(code)`; message entries that depend on a count take the plural category. `pluralUk` is removed.

## File layout

```
public/locales/<lang>/template.pdf
public/locales/<lang>/example.csv
public/locales/uk/template-organizers.pdf
assets/figma/<lang>-participants.pdf, uk-organizers.pdf   Figma exports the templates are flattened from
scripts/flatten-template.ts   removes Figma's soft masks and transparency groups
public/fonts/<font files + licences>
public/brand/, public/icons/  logos of the brand bar, the arrow and chevron icons (from the Figma design)
src/locales/index.ts          registry, lookup
src/locales/<lang>.ts         messages + locale config
src/locales/brand.ts          the initiatives' logos (`logo` of a locale)
src/locales/name-styles.ts    NAME_STYLE_2026, shared by the 2026 templates
src/language-switch.ts        the language dropdown's options
src/supersample.ts            sizes for drawing the preview larger and shrinking it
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
- The font must contain Hebrew **and** Latin (and `׳`, `״`, `’`). `WixMadeforDisplay-Bold.ttf` (uk, en, lt) has no Hebrew at all.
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
  (all apostrophe variants → `’`); `en`, `he` and `lt` do not touch `'` (`O'Brien` stays as typed), only `ʼ`, which the font lacks.

**UI**
- `<html lang="he" dir="rtl">`; layout moves to logical CSS properties (`margin-inline`, `text-align: start`, `inset-inline`).
  The grid mirrors automatically.
- The preview canvas always shows the PDF as-is: it is forced to `direction: ltr`. pdf.js draws text with `fillText`, which follows the
  canvas's CSS direction; on an rtl page every glyph of the name would be anchored at its right edge and the letters would overlap
  (found while checking Task 8). Only the surroundings of the preview mirror. Since 2026-12-07 pdf.js draws on an off-screen
  canvas that is not in the page (below), which takes `ltr`; checked in Chrome with Hebrew names on `/he/`.
- Pager: "previous/next" arrows swap direction in RTL (use logical meaning, not fixed `◀ ▶`). The counter ("2/4") is forced left to right;
  otherwise the bidi algorithm shows it as "4/2".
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
tools may not. The manual check on Windows and macOS was meant to come before `he` became `ready`; `he` went live without it (stakeholder,
2026-12-07), so it is an open item. If a platform garbles names, fall back to Unicode-path extra fields or to numbered ASCII for
that platform.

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
| `uk`, `en`, `lt`, `uk/organizers` | 2026 design from Figma, 842 × 595, the same layout in each | x 167.0–674.9; top 159.0 (left) to 157.9 (right): it slopes by 1 pt; label down to y 217.1 (uk), 218.9 (en), 216.1 (lt); green dot x 652–680, y 200–228 | `NAME_STYLE_2026`: centre 421, width 460, baseline 171, 36–20 pt, two lines 22 pt from 168; colour `#06063A` |
| `he` | 2026 Hebrew, 1212.48 × 856.8 | y 437, x 394.5–818; label from y 495 | centre 606.25, width 408, baseline 450, 36–20 pt, two lines 22 pt from 447; colour `#116DFF`; SemiBold, no synthetic bold |

The 2026 box (measured 2026-12-02 and 2026-12-03 on macOS renders): Wix Madefor Display Bold reaches 0.21 em below the baseline
(g, у, р), 0.252 em with ogoneks (ą ę į ų) and 0.988 em above it (Å; Lithuanian capitals 0.943 em). One line at 36 pt keeps
descenders 4.4 pt and ogoneks 3 pt above the line; two lines at 22 pt keep ogoneks 3.6 pt above it, Lithuanian capitals 2.1 pt
below the lowest label (lt) and Å 2 pt below the uk label; two lines at 26 pt (as on the 2025 template) would reach the label. The
width is 460 pt, not 96 % of the line, so a wide name with a tall last letter stays clear of the green dot. The line's slope is
to be checked and, if needed, fixed in the PDF later (user). The 2025 template (`assets/template-2025.pdf`, line y 337, x 151–691;
centre 421, width 520, baseline 350, two lines 26 pt from 346) is no longer used; `NAME_BOX` in `src/layout.ts` keeps its box as
the layout's default.

A test checks that every box (and every audience page's box) lies inside its template's trim box and that every template is
A4 landscape by its trim box.

## Out of scope

Arabic (`ar`), a choice of certificate type (student or organiser) in the page, `/ua/` alias, per-language SEO/`hreflang`, language persistence beyond the URL, mobile layout, any server-side processing.

## Open items

All four languages went live on 2026-12-07 without waiting for the items below (stakeholder); they are follow-ups on production.

- Native-speaker review of the English, Hebrew and Lithuanian texts; the Lithuanian name of the initiative, „DI valanda“, is
  confirmed by the Lithuanian representative with them.
- Zip check on Windows (Explorer) and macOS (Archive Utility): Hebrew, Lithuanian, accented and Ukrainian entry names.
- A Hebrew PDF in Acrobat and on a printer.
- The name line of the 2026 templates slopes by about 1 pt; the stakeholder fixes it in the PDF if needed (the calibration
  takes the higher end, so names stay clear of it).
