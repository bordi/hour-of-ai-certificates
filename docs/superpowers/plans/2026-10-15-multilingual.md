# Hour of AI Multilingual Certificates Implementation Plan

**Goal:** Serve the generator per language (`/uk/`, `/en/`, `/he/`, `/lt/`) with per-language UI strings, template, font and import rules, including RTL for Hebrew.

**Architecture:** Same Vite + vanilla TypeScript page. A locale registry (`src/locales/`) replaces hard-coded Ukrainian strings and constants. A pure `detectLocale()` picks the language from the URL or `navigator.languages`. Pure modules stay unit-tested with Vitest; per-locale behaviour is passed in as parameters.

**Tech Stack:** unchanged, plus `bidi-js` (Hebrew visual ordering) — added in Task 10.

**Spec:** `docs/superpowers/specs/2026-10-15-multilingual-design.md`. Read it first.

Branch: `feat/i18n`. Tasks 2–8 must leave `/uk/` fully working with green tests, so they can merge as one PR before any new language exists.

**Status (2026-12-07):** Tasks 1–20 are implemented; every language is `ready`. What is still open is marked `[ ]` below: checks on the deploy preview and on production by the user, and the follow-ups listed in the spec's "Open items".

---

## File map

| File | Responsibility |
|---|---|
| `src/locales/types.ts` | `Locale` / `Messages` / `Plural` types |
| `src/locales/index.ts` | Registry and lookup |
| `src/locales/uk.ts`, `en.ts`, `he.ts` | Messages and per-locale config |
| `src/detect-locale.ts` | `detectLocale(pathname, languages)` |
| `src/i18n.ts` | `t()`, document `lang`/`dir`, `data-i18n` binding |
| `src/bidi.ts` | Logical → visual text for RTL (Task 10) |
| `src/filenames.ts` | Strategies per locale (Task 7) |
| `src/csv.ts`, `src/names.ts` | Take header words, fallback encoding, normalisation policy from the locale |
| `src/layout.ts`, `src/certificate.ts` | Take the locale's name style (box, colour, synthetic bold) and font |
| `public/locales/<lang>/` | `template.pdf`, `example.csv`; `uk` also `template-organizers.pdf` (Task 17) |
| `assets/figma/`, `scripts/flatten-template.ts` | Figma exports, and the script that flattens them into templates (Task 16) |
| `netlify.toml` | Catch-all rewrite `/*` → `/index.html` (200) |
| `README.md` | Project overview, how to add a language |

---

### Task 1: Spec and plan

**Files:** Create the two documents in `docs/superpowers/`.

- [ ] Commit: `docs: multilingual design spec and implementation plan`

### Task 2: Locale registry with Ukrainian messages

**Files:** Create `src/locales/types.ts`, `src/locales/uk.ts`, `src/locales/index.ts`, `tests/locales.test.ts`.

- [x] Define `Messages` and `Locale` (`code`, `dir`, `status`, `messages`). Fields for assets, `nameBox`, csv config, name policy and filename strategy are added by the Tasks that use them (6–8), so no unused code lands early.
- [x] Copy every UI string from `index.html` and `src/main.ts` into `uk.ts`; count-dependent strings are `Plural` entries with `{count}` placeholders. Nothing reads the module yet; Task 3 wires it in.
- [x] Test: registry returns `uk` and rejects unknown/inherited keys; every locale is registered under its own code, has no empty values, and uses the same placeholders in all plural forms. `Messages` completeness is enforced at compile time.
- [ ] Commit: `refactor: move ukrainian ui strings into a locale module`

### Task 3: Localize markup and runtime messages

**Files:** Modify `index.html`, `src/main.ts`; create `src/i18n.ts`.

- [x] `data-i18n`, `data-i18n-placeholder`, `data-i18n-aria-label` attributes in `index.html`; `applyToDocument()` sets text, placeholder, aria-label, `<title>`, `<html lang dir>`. The static `<title>` stays as a pre-JS fallback.
- [x] `main.ts` calls `t()` instead of literals; plural form chosen by `Intl.PluralRules` inside `translate()` (`plural.ts` is removed in Task 4).
- [x] Tests: `translate()` (placeholders, uk plural forms, fallback) and a check that every `data-i18n*` key in `index.html` exists in every locale.
- The active locale is fixed to `uk` until Task 5.
- [ ] Commit: `feat: localize static markup and runtime messages`

### Task 4: Plurals via Intl.PluralRules

**Files:** Delete `src/plural.ts` and `tests/plural.test.ts`; extend `tests/i18n.test.ts`.

- [x] `translate()` (Task 3) already selects forms with `Intl.PluralRules(code)`, so `pluralUk` is simply removed. Its cases (1, 2, 4, 5, 11, 12, 14, 21, 22, 25, 101, 111) moved into `i18n.test.ts`.
- [x] `en` (`one`/`other`) and `he` (`one`/`two`/`other`) are tested with stand-in locales, because those locales do not exist yet (Task 11).
- [ ] Commit: `refactor: use Intl.PluralRules instead of pluralUk`

### Task 5: Language detection and routing

**Files:** Create `src/detect-locale.ts`, `src/router.ts`, `tests/detect-locale.test.ts`, `tests/router.test.ts`; rename `src/main.ts` → `src/app.ts` and add a small new `src/main.ts`; modify `src/i18n.ts`.

- [x] Implement spec rules: path segment → `navigator.languages` in order (`ru`→`uk`, `iw`→`he`) → `en`. While `en` is not registered (until Task 11) the fallback is the first supported locale.
- [x] Tests: `/uk/`, `/he` (no slash), `/HE/`, unknown `/fr/`, `['ru-RU','en']`→`uk`, `['de','he-IL']`→`he`, `['de']`→`en`, `[]`→`en`, alias whose target is unsupported, inherited keys (`constructor`).
- [x] `main.ts` is now the entry point: `route()` makes the URL canonical (`/<code>/`, keeps query and hash) via `location.replace` and activates the locale; only then `app.ts` (the former `main.ts`) is imported, so nothing runs on a redirecting page. `i18n.ts` gets `setLocale()`.
- [x] Added after Task 11 (found on the preview: `/ru/` went to English in an English browser): the aliases `ru` → `uk` and `iw` → `he` also apply to the code in the URL, not only to the browser's languages. Tests in `detect-locale` and `router`.
- Not deployable on its own: `/uk/` returns 404 on Netlify until the rewrite of Task 6 is in. Merge Tasks 5 and 6 together.
- The supported set is every registered locale for now; Task 9 restricts it to `ready` locales in production and adds the tests for both sets.

### Task 6: Per-locale assets and Netlify rewrites

**Files:** Move `public/template.pdf` → `public/locales/uk/template.pdf` and `public/examples/spysok-uchniv.csv` → `public/locales/uk/example.csv`; modify `src/locales/types.ts`, `src/locales/uk.ts`, `src/i18n.ts`, `src/app.ts`, `index.html`, `netlify.toml`, `tests/example-csv.test.ts`, `tests/certificate.test.ts`, `tests/locales.test.ts`.

- [x] `Locale` gets `templateUrl`, `fontUrl`, `exampleCsvUrl` (absolute `/locales/...` and `/fonts/...`); `app.ts` loads assets from the active locale and the example link is set from `exampleCsvUrl` (`data-example-csv`). `BASE_URL` is no longer used.
- [x] Tests read assets through the locale; a registry test checks that every referenced file exists under `public/`.
- [x] `netlify.toml`: one catch-all rewrite `/*` → `/index.html` (200), so unknown codes (`/fr/`, `/en/` while draft) reach the page and go through language detection as the spec requires. The first version covered only `/uk` and returned Netlify's 404 for everything else; found on the deploy preview and fixed.
- [x] `vite preview` serves the page for every path, so it cannot confirm rewrites. Verify on the deploy preview: `/`, `/uk`, `/UK/`, `/fr/`, `/en/`, `/he/` all end on a supported language (`/uk/` until `en` exists); template, font and example CSV load from their new paths.
- [x] Commits: `chore: move template and example csv under locales/uk`, `build: netlify rewrites for language routes`, `build: rewrite all paths to the language-aware page`

### Task 7: Per-locale import, normalisation and file names

**Files:** Modify `src/csv.ts`, `src/names.ts`, `src/filenames.ts`, `src/app.ts`, `src/locales/{types,index,uk}.ts` and their tests.

- [x] `decodeText(bytes, fallbackEncoding)`; `parseCsvNames(text, headerWords, policy)`. `Locale.csv` holds the header words and the fallback encoding (`uk`: `windows-1251`). Header words are split with `\p{M}` so niqqud stays attached. Tests for `windows-1255`, `windows-1252`, UTF-8 preferred over the fallback, Hebrew header words, and not borrowing another locale's words.
- [x] `normalizeName(raw, policy)`; `Locale.name.apostrophes` lists the characters rewritten to `’` (`uk`: `'ʼ` and the backtick, as before; a locale whose font draws `'` lists only `ʼ`). Names are NFC-normalised here, so drawing and file naming both get the composed form. Tests: `é ñ ü ø ł ß` kept, decomposed `é` composed, `O'Brien` and `ג'ורג'` untouched under the minimal policy.
- [x] `Locale.fileNameStrategy`: `'kmu-2010'` (`uk`: transliterate Cyrillic, keep every other letter) or `'keep'` (`en`, `he`). Shared sanitiser keeps `\p{L}\p{M}\p{N}`; strips bidi controls; drops apostrophes; collapses the rest to `_`; caps the name at 100 UTF-8 bytes on grapheme boundaries; `student` fallback. Tests include `José` (both strategies), decomposed `é`, Hebrew with and without niqqud, forbidden characters, bidi controls, long names.
- [x] `tests/zip.test.ts`: entries with Hebrew and `é` round-trip and carry the UTF-8 file-name flag. Display in Windows Explorer and macOS Archive Utility still has to be checked by hand (Task 13).
- Behaviour on `/uk/` is unchanged except that `é` and other non-Cyrillic letters now survive in file names (`José` was `Jos`).
- [x] Commits: `refactor: per-locale csv header words and fallback encoding`, `refactor: per-locale name normalization policy`, `feat: per-locale zip entry names`

### Task 8: RTL-ready UI

**Files:** Modify `src/styles.css`, `index.html`, `src/i18n.ts`, `src/app.ts`, tests.

- [x] CSS: the grid, flex rows and `text-align` already follow `dir`, so only physical names needed changing (`.actions`: `inset-inline` / `inset-block-end`). Pager arrows sit in `<span class="arrow" aria-hidden="true">` and are mirrored with `scaleX(-1)` under `:root[dir='rtl']`.
- [x] `<textarea dir="auto">`, so lines in Hebrew and Latin align naturally.
- [x] Found by forcing `dir=rtl` on the Ukrainian page: the name on the preview canvas had overlapping letters, because pdf.js `fillText` follows the canvas's CSS direction. Fixed with `direction: ltr` on `#preview-canvas` (test in `tests/styles.test.ts`). The page counter is `dir="ltr"` too, otherwise "2 / 4" shows as "4 / 2".
- [x] `isolate()` (FSI…PDI) around the imported file name in the status message.
- [x] Tests: `isolate`, and `index.html` has `dir="auto"` on the names list and two aria-hidden arrows.
- To check by eye: `npm run dev`, then in the browser console `document.documentElement.dir = 'rtl'`: the page mirrors (preview to the right, pager and buttons reversed, arrows pointing the right way, and the name on the certificate still drawn correctly). Ukrainian text on a forced-rtl page shows displaced quotes and full stops; that is the bidi algorithm on left-to-right text and disappears with real Hebrew text.
- [x] Commits: `feat: rtl-ready layout with logical css properties`, `feat: isolate user data in status messages`

### Task 9: Draft locale gating

There is no language switcher: the language is chosen only by the code in the URL. (Changed 2026-12-07: a dropdown of the codes, Task 19.)

**Files:** Modify `src/locales/index.ts`, `src/router.ts`, `netlify.toml`; tests `locales`, `router`, new `netlify-config`.

- [x] `supportedLocales()` = registered locales filtered by `filterLocales(locales, includeDrafts)`. Drafts are included when `import.meta.env.DEV` (`npm run dev`) or `VITE_ENABLE_DRAFT_LOCALES === 'true'`; a local `vite build` + `vite preview` behaves like production. `route()` takes the locale list as a parameter, so tests can use stand-in drafts.
- [x] `netlify.toml`: `[context.production.environment]` `false`; `[context.deploy-preview.environment]` and `[context.branch-deploy.environment]` `true`.
- [x] Tests: production set is ready-only and `uk` is ready; `/en/` in production falls through to detection; with drafts `/en/` is served and English is the fallback for unknown codes; `netlify.toml` has the three contexts and the catch-all rewrite.
- [x] Verify on Netlify now that Task 11 added `en` and `he` (see the checklist in Task 11): the preview serves `/en/` and `/he/` (verified 2026-11-11); production redirects both to a ready locale (after the merge, tracked in Task 11). Until Task 11 the only visible check is that nothing regressed on `/uk/`, and that the build still succeeds with the new `[context.*]` tables.
- [x] Pull request description lists the known limits (rewritten 2026-11-11 for `uk`/`en`/`he`/`lt`): `en` and `lt` carry the Ukrainian certificate text; texts await review; Hebrew names cannot be printed on `uk`/`en`/`lt`; niqqud; the one-column header case. It also lists what changes for `uk` on merge.
- [x] Commit: `feat: gate draft locales to dev and deploy previews`

### Task 10: Hebrew rendering in PDF

**Files:** `package.json`, `package-lock.json`; create `src/bidi.ts`, `src/glyphs.ts`, `tests/bidi.test.ts`, `tests/glyphs.test.ts`; modify `src/certificate.ts`, `src/names.ts`, `src/filenames.ts`, `src/app.ts`, `src/locales/{types,uk}.ts`, tests.

- [x] `npm install bidi-js` (1.1.0; pulls in `require-from-string`).
- [x] Finding while checking real output: fontkit (inside pdf-lib) reverses all glyphs of a text whose first lettered character is from a right-to-left script. A ready-made visual string is therefore reversed twice (a Latin word inside Hebrew came out mirrored). The plan's `toVisual(text)` became `visualRuns(text, dir)`: runs of one direction in visual order, each handed over in logical order, and `glyphOrderInput(run, engineReverses)` compensates where the engine disagrees with the run. `certificate.ts` probes fontkit (`createEngineProbe`) and draws run by run; layout and sizing stay on the logical text.
- [x] Bidi control characters are stripped when names are read (shared `BIDI_CONTROLS`, also used for file names).
- [x] Glyph coverage check before generation: a missing glyph prints as an empty box without any error (seen with a Hebrew name and the current font). `splitByCoverage()` separates the names the font can draw from those it cannot, with the missing characters of each. First version refused the whole list with a line in the status bar; changed after trying it (one bad name blocked a whole class and the line went unnoticed).
- [x] Skip dialog (`src/skip-dialog.ts`, native `<dialog>` in `index.html`): lists each name that cannot be drawn with its missing characters, and offers "back to editing" (default focus) or "create for the rest (N)"; only "back" when nothing can be drawn. After carrying on, the status line reports how many names were left out (`generatedSkipped`). All texts are locale messages; the markup and styles are minimal because the design will change.
- [x] Tests: `visualRuns` (pure Hebrew, niqqud, geresh/gershayim, Latin and digits inside Hebrew, brackets, decomposed é, emoji, ltr locale), `glyphOrderInput`, the fontkit probe (Hebrew/Arabic first letter, neutrals, empty), stripping of bidi controls, coverage with fake and bundled fonts, and Latin/Cyrillic names under an rtl locale.
- Checked by eye with a system font that has Hebrew (not part of the repo): `דני כהן`, `Ivan דני`, `דני Ivan`, `דני 12`, `דני (שלום)`, niqqud, `José Müller`, Cyrillic all come out in the right order. There is no Hebrew font in the repo, so rendering tests with real glyphs wait for Task 13.
- [x] Commits: `build: add bidi-js`, `feat: refuse names the font cannot draw`, `feat: draw right-to-left names run by run`, `docs: record the fontkit reversal and finish plan task 10`, `feat: let the teacher skip names the font cannot draw`

### Task 11: `en` and `he` locales (draft)

**Files:** Create `src/locales/en.ts`, `src/locales/he.ts`, `public/locales/{en,he}/template.pdf`, `public/locales/{en,he}/example.csv`; modify `src/locales/index.ts` and tests.

- [x] Messages translated into English and Hebrew (every key; plural forms `one`/`other` for English and `one`/`two`/`other` for Hebrew, a test checks that each language defines all the forms it needs). The wording is a first draft: **a native speaker must review the Hebrew and the English before `ready`** (Task 13). The Hebrew name of the initiative, "שעה של בינה מלאכותית", is my best guess and also needs checking.
- [x] `template.pdf` for `en` and `he` is a copy of the current template; same `nameBox`. Font is the current Wix Madefor Display Bold for every locale (it has no Hebrew; see spec).
- [x] `csv`: `en` uses `windows-1252` and English header words; `he` uses `windows-1255` and Hebrew header words (also the Latin ones). `name.apostrophes` is `ʼ` only for both, so `O'Brien` and `ג'ורג'` stay as typed; `fileNameStrategy` is `keep`.
- [x] Example CSVs: Latin names with diacritics for `en`; Hebrew names under a Hebrew header for `he`. The check for unsupported characters only looks at the names in the list when certificates are created, not at the example file, so with the current font (no Hebrew) uploading the Hebrew example and creating certificates shows the skip dialog until a Hebrew font is chosen (Task 13). `he` is a draft, so only previews show this.
- [x] Both are `draft`: reachable in dev and on deploy previews, not in production. Tests: every plural form present, registry order and directions, only `uk` ready, example CSVs parse.
- [x] Verified on the deploy preview by the user (2026-11-11), which also closes the check left open in Task 9: sections 1–5 of `docs/manual-testing.md` (routing, every language, examples and fixtures) pass. The one failure found, a first name lost as a header row, is fixed (see "Notes" at the end).
- [ ] On the production site (`main`), after the merge: `/en/`, `/he/`, `/lt/` open (all `ready` since 2026-12-07, Task 13); `/fr/` ends on `/en/`.
- [x] Commits: `feat: add english locale (draft)`, `feat: add hebrew locale (draft)`

### Task 12: README

**Files:** Create `README.md`.

- [x] Contents as agreed: purpose, languages and URL scheme, run/test/build, structure, which language a visitor gets, **how to add a language**, where the name goes, deployment, privacy, known limits, links to spec and plan. Written for developers and designers new to the repository; English like the other documents.
- [x] It describes what exists: the name position is **one shared `NAME_BOX`** in `src/layout.ts` for now (the spec's per-locale box arrives with Task 13), and production falls back to Ukrainian while English is a draft.
- [x] Commit: `docs: add readme with instructions for adding a language`

### Task 13: Place final templates, choose fonts, calibrate, go live

Final templates for every language since 2026-12-03 (`he` since 2026-10-21); every language `ready` since 2026-12-07.

**Hebrew (done 2026-10-21)**
- [x] Final `he` template (1212.48 × 856.8 pt, A4 proportions) and font `WMHT-V7-Regular.otf` (Wix Madefor Hebrew, SIL OFL; the existing `public/fonts/OFL.txt` is the same project's licence) committed as provided.
- [x] Per-locale `nameStyle` replaces the single `NAME_BOX`: `box`, `color`, `emboldening`. `uk` and `en` share the 2025 Ukrainian style; `he` is calibrated for its template (values and method in the spec, "Template calibration"), colour `#116DFF` from the template, synthetic bold 0.025 em because only Regular exists (fill and outline, `2 Tr`).
- [x] Tests: every box lies inside its template, every template has A4-landscape proportions, every locale's font draws all names of its example list, Hebrew certificates render with real glyphs, the synthetic bold is applied only where asked.
- [x] Hebrew texts name the Israeli initiative, "שעת הוויב קוד" (Hour of Vibe Code, hourofvibecode.co.il), and follow its style: plural, paired or neutral gender forms.
- Checked by eye: short, mixed Hebrew/Latin, digits and brackets, geresh, Latin with accents, Cyrillic with descenders, a long name (one line, shrunk) and a very long one (two lines).
- Found when the user opened a zip in macOS Preview: with the `.otf` font every name printed as `!"#$%…`. pdf-lib's subset of a CFF font is broken outside pdf.js, and my checks had used pdf.js only. Fixed by embedding CFF fonts whole (`canSubset`, +≈45 KB per PDF; TrueType is still subset); checked with macOS's own renderer (`sips`, `qlmanage`), and a test rejects the broken subset form (`CIDFontType0C`). From now on PDFs are also checked with the macOS renderer, not only pdf.js.
- Decided with the user: on `uk`/`en` Hebrew names stay unsupported (skip dialog), no fallback font; Israel has its own initiative and page.
- Confirmed by the user: the Hebrew zip opens correctly in macOS Preview after the fix.
- Found: **niqqud is misplaced** (pdf-lib ignores the font's GPOS mark offsets). Names without niqqud are fine. Fixed 2026-11-11 (see below).

**Hebrew fonts in TrueType (done 2026-10-28)**
- [x] `WMHTV8-Regular.ttf` and `WMHTV8-SemiBold.ttf` (Wix Madefor Hebrew, SIL OFL) replace `WMHT-V7-Regular.otf`. Same metrics, so the calibration holds.
- [x] The certificate name prints in SemiBold, synthetic bold off (`emboldening: 0`); the font is subset again (≈272 KB instead of ≈315 KB per PDF). Checked with the macOS renderer: Hebrew, Latin with accents, Cyrillic, geresh, a long name.
- [x] Web UI: Hebrew characters in Wix Madefor Hebrew 400/600 (`@font-face` with a Hebrew `unicode-range`) instead of the system fallback (Lucida Grande in Chrome on macOS). Checked in Chrome: `/he/` loads both files, `/uk/` none.
- [x] Commits: `feat: print hebrew names with Wix Madefor Hebrew SemiBold`, `feat: show hebrew interface text in Wix Madefor Hebrew`

**Before the merge into `main`** (on the deploy preview of the latest push)
- [x] `tests/fixtures/he-300-names.txt` on `/he/` keeps its first name `נועה כהן` (header-row fix). Verified by the user, 2026-11-11.
- [x] `tests/fixtures/he-niqqud.txt` on `/he/`: the marks sit on their letters in macOS Preview. Verified by the user, 2026-11-11.

Nothing blocks the merge any more: the functionality is verified on the deploy preview of `8a2df0b`. The items below were meant to decide when a draft became `ready`; since 2026-12-07 every language is `ready` and the open ones are follow-ups on production (spec, "Open items").

**Not blocking the merge** (needed before a locale becomes `ready`)
- [x] Final `uk` (redesign), `en` and `lt` templates at `public/locales/<lang>/template.pdf` (2026-12-03, from Figma, flattened: Task 16), one calibration `NAME_STYLE_2026`, Wix Madefor Display Bold. The 2025 template stays only in `assets/template-2025.pdf`.
- [x] Niqqud positioned (2026-11-11): runs with combining marks are drawn glyph by glyph at fontkit's GPOS positions, runs without marks exactly as before. Checked in the macOS renderer (`שָׁלוֹם כֹּהֵן`, `דָּנִיֵּאל לֵוִי`, mixed `יוֹסֵף Cohen 2`); tests check that vowel points and dagesh are centred on their letter and the shin dot is on the right, and fail without the offsets. Commit: `feat: position niqqud and other combining marks in the pdf`
- [x] Ask for a TrueType (.ttf) build of Wix Madefor Hebrew (and Bold): received Regular and SemiBold (see above).
- [ ] Check a Hebrew PDF in Acrobat and on a printer.
- [ ] On the deploy preview: the second request for `WMHTV8-SemiBold.ttf` on `/he/` (CSS and generator both fetch it) is served from cache or `304` (`docs/manual-testing.md`, section 7).
- [x] What the English page is for (2026-11-11): a reference for colleagues, to check the translation and how the site works. It stays a draft. Its own template stays planned: the Ukrainian design will be translated into English for anyone who needs an English certificate.
- [ ] **Zip check on Windows and macOS** (Hebrew, accented, Lithuanian and Ukrainian names; the archive names too): names correct in Explorer/Finder/Archive Utility.
- [ ] Native-speaker review of the Hebrew, English and Lithuanian UI strings (Lithuanian: the Lithuanian representative, including the name „DI valanda“).
- [x] Flip `status` to `ready` (user, 2026-12-07: production gets everything implemented, the reviews and checks above are not waited for). Checked on a production build in Chrome: every language opens, `/iw/` → `/he/`, `/ru/` → `/uk/`, `/` and `/fr/` with a French browser → `/en/`, Lithuanian and Hebrew browsers → `/lt/`, `/he/`. Commits: `feat: enable english locale`, `feat: enable hebrew locale`, `feat: enable lithuanian locale`

**After the merge**: the production check is in Task 11.

**Release plan (agreed 2026-11-11; replaced 2026-12-07)**

Replaced by the user on 2026-12-07: `en`, `he` and `lt` are `ready` before the merge, without waiting for the native-speaker
review or the Windows zip check (both stay open above, as follow-ups on production). Item 4 below now applies. The original plan:

1. Merge only after the native-speaker review of the translations. Until then the pull request stays a draft.
2. `he` goes live together with the merge: after its review and the Windows zip check, a separate commit `feat: enable hebrew locale`
   flips it to `ready` before merging. Its template is final.
3. `lt` and `en` stay drafts until their own templates exist (a copy of the Ukrainian one would give Lithuanian or English teachers
   a certificate with Ukrainian text); each goes live later with its own commit.
4. Opening `en` changes production for every visitor whose browser language is not supported: they land on `/en/` instead of `/uk/`.
5. Not planned, only noted: an `unlisted` status (reachable by its URL on production, never chosen by language detection), if
   colleagues need a link without the deploy preview's team login.

### Task 14: `lt` locale (draft), archive names, manual-check lists

Requested 2026-11-11: Hour of AI in Lithuania, adapted from the Ukrainian page; a copy of the Ukrainian template until the design arrives.

- [x] `src/locales/lt.ts`: messages modelled on `uk` (structure and tone), four plural forms (`one`/`few`/`many`/`other`; `many` is for fractions only); counts after a colon where the noun would need a case. Initiative named „DI valanda“ (draft). Wix Madefor Display Bold (every Lithuanian letter and „“), `windows-1257`, Lithuanian header words, `ʼ` only, `keep`, the Ukrainian template's name style.
- [x] `public/locales/lt/`: copy of the Ukrainian template; example with ą č ę ė į š ū ž. Registered after `he`; a Lithuanian browser lands on `/lt/`.
- [x] Checked: certificates with every Lithuanian letter (capitals and small, one and two lines) in the macOS renderer; `/lt/` in Chrome.
- [x] The zip archive is named in the page's language (`messages.archiveFileName`): `sertyfikaty.zip`, `certificates.zip`, `תעודות.zip`, `sertifikatai.zip`. Checked with a real download in Chrome on every locale; entries carry the UTF-8 flag (macOS's command-line `unzip` shows them garbled, Archive Utility does not).
- [x] `tests/fixtures/`: class lists for checking the site by hand (Excel encodings `windows-1251`/`1255`/`1257`, UTF-8 with BOM, a Hebrew name on `uk`/`en`, 300 and 301 names); `tests/fixtures.test.ts` keeps each one true to what it promises.
- [x] PDF title per language (`messages.pdfTitle`), the same for one certificate and for many, never a student's name: `Сертифікати — Година ШІ`, `Certificates — Hour of AI`, `תעודות — שעת הוויב קוד`, `Sertifikatai — DI valanda`. Read back with pdf.js for every locale. Commit: `feat: title the pdf in the language of the page`
- [x] `ready` since 2026-12-07 (Task 13). Still open as follow-ups: review of the texts by the Lithuanian representative, zip check on Windows.
- [x] Commits: `test: add class lists for checking the site by hand`, `feat: add lithuanian locale (draft)`, `feat: name the zip archive in the language of the page`

### Task 15: Print test of the 2026 Ukrainian templates

Requested 2026-12-02: the new `uk` design came as an RGB file (Figma) and a CMYK file with bleed (Illustrator). Both are printed and
compared before one of them replaces the 2025 template. Spec: "Print test of templates", "Template calibration".

- [x] Files renamed to `public/locales/uk/template-2026-rgb.pdf` and `template-2026-cmyk.pdf` (the CMYK file is public for now).
- [x] `nameStyle.color` is sRGB or CMYK; on a CMYK template the name is drawn in DeviceCMYK (`k`). Commit: `feat: draw the name in cmyk on cmyk templates`
- [x] A4 is checked by the TrimBox; the preview takes each page's own proportions (the bleed is shown). Commit: `feat: check a4 by the trim box and keep the page's proportions in the preview`
- [x] Both templates calibrated (values in the spec): centre 421 / 429, width 460, baseline 171 / 179, 36–20 pt, two lines 22 pt from 168 / 176; navy `#06063A` / CMYK 0.992 0.945 0.406 0.563. Commit: `feat: add the 2026 ukrainian templates with calibrated name styles`
- [x] Found in the preview: on the CMYK file every name landed on every page (a direct `/Contents` array shared by the copied pages). Commit: `fix: keep each name on its own page when the template has several content streams`
- [x] Selector "Шаблон (тест друку)" on `/uk/` where drafts are: "Поточний (2025)" (default), "Новий, RGB (A4)", "Новий, CMYK (A4 + 3 мм на обріз)"; changing it drops created certificates and loads the template; `sertyfikaty-rgb-2026.zip` / `sertyfikaty-cmyk-2026.zip` and the PDF title marked with the variant. Commit: `feat: choose the certificate template for a print test on uk previews`
- [x] Checked in the macOS renderer on every variant: a short name, a very long one (two lines), `José Núñez`, `Мар’яна Ґудзь`, a wide capitalised name ending in `Å` (clear of the green dot). Checked in Chrome: the selector on `/uk/` in dev, none on `/he/`, `/en/`, `/lt/`, none in a production build (`/he/` ends on `/uk/` there); downloads carry the variant's archive name, title and colour operator.
- [x] **Print test (user).** It showed the print defect of Figma files (Task 16).
- [x] **Decision (user, 2026-12-03): RGB.** The flattened RGB file is `public/locales/uk/template.pdf` with `NAME_STYLE_2026`; the CMYK file, the selector and `printTest` are removed; the archive and the PDF title are `sertyfikaty.zip` and `Сертифікати — Година ШІ` again. The colour space of the name, A4 by the trim box and the `/Contents` fix stay. Commit: `fix: print ukrainian certificates on the flattened 2026 rgb template`
- [ ] The name line slopes by about 1 pt over its length in both files; the user checks it and fixes it in the PDF if needed (the calibration takes the highest end, so it holds).
- [x] After that: the website design from Figma (done 2026-12-07, Task 18).

### Task 16: Print defect of Figma templates

Found 2026-12-03 by the user: printed from Chrome on A4, the RGB certificates lost their right part. Spec: "Print defect of Figma templates".

- [x] Cause found: Figma's soft masks (alpha groups of one rectangle) and transparency groups; Chrome places the mask unrotated when it turns a landscape page onto portrait A4. A flattened file printed whole (confirmed by the user).
- [x] `scripts/flatten-template.ts` (`npm run flatten-template -- <export> <template>`): each mask → the same clip, groups dropped; anything else stops it. `printProblems()` lists what would print badly. Tests on synthetic Figma-like files (12). Commit: `feat: add a script that removes figma's soft masks from templates`
- [x] Figma exports kept in `assets/figma/`; tests check that every template (and audience template) prints whole and is exactly the flattened form of its export. macOS renders before and after differ by at most 3/255 (anti-aliasing).
- [x] `en` and `lt` 2026 templates from the user (Figma, the same layout), flattened, `NAME_STYLE_2026` (ogoneks and Lithuanian capitals measured). Checked in the macOS renderer with long two-line English and Lithuanian names. The Lithuanian template showed `hourofai.com.ua`; kept for now (user). Commit: `feat: add the 2026 english and lithuanian templates`
- [x] New Lithuanian export from the user without `hourofai.com.ua` (2026-12-07), flattened; otherwise identical in the macOS render, so `NAME_STYLE_2026` stands. Commit: `fix: drop the ukrainian site's address from the lithuanian template`
- [ ] **Print check (user)** on the deploy preview: `/uk/`, `/en/`, `/lt/`, `/uk/organizers/` from Chrome on A4 come out whole (`docs/manual-testing.md`, section 6).

### Task 17: Organisers' certificates at `/uk/organizers/`

Requested 2026-12-03: a separate URL where the user makes certificates for event organisers and sends them the files. Spec: "Audience pages".

- [x] Decisions (user, 2026-12-03): the URL `/uk/organizers/`; on production after the deploy preview is checked, reached by its link only; the texts as proposed.
- [x] `audiences` in the locale, `withAudience()`, the router reads the second segment; `noindex` on audience pages. Template flattened from `assets/figma/uk-organizers.pdf` (the participants' layout, the same name style). Commit: `feat: certificates for event organisers at /uk/organizers/`
- [x] Checked in Chrome on a production build: `/uk/organizers/` (texts, `noindex`, its template), `/UK/Organizers` → `/uk/organizers/`, `/uk/xyz/` → `/uk/`, `/en/organizers/` → `/uk/organizers/` (no `en` in production); a download is `sertyfikaty-orhanizatoriv.zip` with `01_Olena_Kovalenko.pdf`, `02_Mariana_Gudz.pdf`. In dev `/en/organizers/` → `/en/`. macOS render of an organiser's certificate.
- [ ] On the deploy preview (user): the same, then a print from Chrome.

### Task 18: The 2026 page design from Figma

Requested 2026-12-07: the site design from Figma (frames 975:63035 and 975:63661) for every language. Spec: "UI design 2026".

- [x] Decisions (user, 2026-12-07): no audience dropdown; the clean template on the blank preview; "back" returns to editing the
  same list; CodeAI instead of Hour of AI on `/he/` (the user's PNG).
- [x] Logos per locale (`logo`, `src/locales/brand.ts`), Wix and the arrow icon from Figma. Commit: `feat: brand logos of the 2026 design, per locale`
- [x] "Back" and paper-format texts in every language. Commit: `feat: back and paper-format texts in every language`
- [x] Markup, styles and the two steps. Commit: `feat: the 2026 page design from figma, in two steps`
- [x] Checked in headless Chrome at 1280 × 845: `/uk/` (both steps against the frames), `/he/` (mirrored, CodeAI at the start),
  `/lt/`, the skip dialog; "back" keeps the list and focuses it; the pager reads `2/2`.
- [ ] On the deploy preview (user): `docs/manual-testing.md`, section 2 item 1 and section 3 item 4.

### Task 19: Language dropdown

Requested 2026-12-07: a dropdown above the list, opposite the heading (the design's Frame 5). Spec: "UI design 2026".

- [x] Decisions (user, 2026-12-07): it lists only the language codes; choosing one opens that language's page with an empty
  list; the organisers' page cannot be reached from it, only by its URL.
- [x] `src/language-switch.ts` (the options, the page they open), the `languageLabel` text in every language, a native
  `<select>` styled as the pill with the Figma chevron. Commit: `feat: switch the language from a dropdown in the header`
- [x] Checked on a production build in Chrome at 1280 × 845: the pill is 52 px, level with the heading and with the panel's end,
  the lead 54 px below the top; on `/he/` it sits on the left; options `UK EN HE LT` with the page's own selected (`UK` on
  `/uk/organizers/`); switching from `/uk/organizers/` with a name typed in opens `/lt/` with an empty list, and Back returns.
- [ ] On the deploy preview (user): `docs/manual-testing.md`, section 1.

### Task 20: Thin lines in the preview

Found by the user 2026-12-07: on `/he/` the line under the name looked transparent in the preview (the PDF was right). Spec: "UI design 2026", "Preview drawn larger, then shrunk".

- [x] Cause measured: the template and the generated PDF match the original (macOS render); in the preview at 1× the line under the name had darkness 95 against 241 for the signature line, both 2 px and the same blue in the template.
- [x] `src/supersample.ts` (sizes, tested) and `src/preview.ts`: drawn off screen at up to four times the width, halved with smoothing. Measured again in Chrome: 200 and 199 at 1×, 441 and 400 at 2×; a Hebrew name drawn right; `/uk/` and `/lt/` sharp. Commit: `fix: keep thin template lines visible in the preview`
- [ ] On the deploy preview (user): `docs/manual-testing.md`, section 2 item 2.

### Notes

- **Netlify did not build new commits (2026-10-28).** The deploy preview stayed on `10812d1` although newer commits were pushed (an
  empty `chore: trigger netlify deploy` did not help either). Nothing was changed: about a day later Netlify built on its own. If it
  happens again, check the Deploys list and the build status first, and wait before changing settings.
- **Manual test list**: `docs/manual-testing.md` (added 2026-11-11), with the fixtures in `tests/fixtures/`.
- **Header row (2026-11-11).** On the deploy preview a one-column list starting with `תלמיד 1` lost its first name (`תלמיד`, "student",
  is a header word). Header detection now needs a header word in every column with letters and no number anywhere; the limit
  fixtures use realistic names without numbers. Commit: `fix: take a first row for a header only if every column is labelled`
- Commit: `docs: manual test list, header-row rule and netlify notes`
