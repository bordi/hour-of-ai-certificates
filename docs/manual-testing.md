# Manual testing

What to check by hand before a change goes live, and how. Unit tests (`npm test`) cover the pure modules; this list covers what only
a real browser, a real deploy and a real PDF viewer show. Run it on a **Netlify deploy preview** (it has any draft languages and the
real hosting); `vite dev` and `vite preview` serve every path themselves and hide routing and header problems.

`<preview>` below is the deploy preview's address. The lists to upload are in [`tests/fixtures/`](../tests/fixtures/);
`tests/fixtures.test.ts` keeps each of them true to what is promised here.

| File | What it checks |
|---|---|
| `he-excel-windows-1255.csv` | A Hebrew Excel export: `windows-1255`, two columns joined by `;`, header row |
| `he-niqqud.txt` | Hebrew names with niqqud (vowel points, dagesh, shin dot), a mixed one and one without |
| `he-utf8-bom.csv` | UTF-8 with BOM: Hebrew, Latin with accents, Cyrillic, a mixed name |
| `uk-excel-windows-1251.csv` | A Ukrainian Excel export: `windows-1251`, apostrophe `'` |
| `lt-excel-windows-1257.csv` | A Lithuanian Excel export: `windows-1257`, every Lithuanian letter, small and capital |
| `uk-with-hebrew.txt` | A Hebrew name on `uk`/`en`/`lt`, whose font has no Hebrew: the skip dialog |
| `he-300-names.txt`, `he-301-names.txt` | The 300-name limit (one name per line, no header: the first name `נועה כהן` must be in the list) |

Each language also has its own example (`<preview>/locales/<code>/example.csv`, the "download an example" link on the page).

## 1. Routing

| Open | Expected |
|---|---|
| `<preview>/uk/`, `/en/`, `/he/`, `/lt/` | That language; `/he/` right to left |
| `<preview>/UK`, `/LT` | Address becomes `/uk/`, `/lt/` |
| `<preview>/ru/` | Address becomes `/uk/` |
| `<preview>/iw/` | Address becomes `/he/` |
| `<preview>/fr/`, `<preview>/` | The browser's language if supported (Lithuanian browser → `/lt/`), otherwise `/en/` |
| `<preview>/he/any/thing` | The Hebrew page, not a 404 |
| `<preview>/uk/organizers/`, `/UK/Organizers` | The organisers' page (section 6); address `/uk/organizers/` |
| `<preview>/uk/xyz/`, `<preview>/he/organizers/` | Address becomes `/uk/`, `/he/` |
| The dropdown at the top right (top left on `/he/`) | `UK EN HE LT`, the page's language selected; another code opens that page, the list empty; on `/uk/organizers/` it shows `UK` and has no organisers' entry |
| `<preview>/fonts/WMHTV8-SemiBold.ttf`, `<preview>/locales/he/template.pdf` | The file itself, not the page |

On the **production** site (after a merge to `main`) every language opens: `/en/`, `/he/`, `/lt/` stay where they are, and `/` or
`/fr/` in a browser of an unsupported language ends on `/en/`.
`/uk/organizers/` opens there too (by its link only); `/en/organizers/` ends on `/en/`.

## 2. `/he/`

1. **Interface**: Hebrew text in Wix Madefor Hebrew (shapes like the template's, not Lucida Grande or another system font); headings
   and buttons heavier than body text; pager arrows mirrored; page counter reads `1/N`; the **CodeAI** logo at the
   right of the top bar, Wix at its left, both the same height.
2. **Example**: download it, upload it, create certificates. The preview shows the names on the Hebrew template; the line
   under the name is as clear as the signature line below (not a pale trace).
3. **`he-excel-windows-1255.csv`**: 5 names, header skipped — `נועה בן-דוד`, `ג'ורג' אבו-חצירא`, `יעל כהן`,
   `אלכסנדרה וולקובסקי-רוזנברג בן עמי` (long: shrinks or wraps to two lines), `מיכאל (מיקי) לוי 2` (brackets the right way
   round, the digit at the end).
4. **`he-utf8-bom.csv`**: 5 names, no skip dialog — `דני כהן`, `שרה לוי`, `José Núñez`, `Мар’яна Ґудзь`, `Ivan דני`.
5. **Download (.zip)**: the archive is `תעודות.zip`; entries keep their letters (`01_נועה_בן_דוד.pdf`). Open several PDFs in **macOS
   Preview** (not only the browser): the name in SemiBold, in the template's blue, no boxes, no `!"#$%`. The thin black frame
   along the edges belongs to the Hebrew template (kept on purpose), not to the generator.
6. **Print**: a new tab with one PDF of all pages. If the browser blocks it, a message asks to allow pop-ups.
7. **Edit after creating**: a message says the list changed; download and print stay off until certificates are created again.
8. **Niqqud**: `he-niqqud.txt`; in macOS Preview every vowel point sits under or over its own letter, the dot of `ש` on its
   upper right, the dagesh inside the letter. `נועה בן-דוד` (no marks) looks as it always did.
9. **Limit**: `he-300-names.txt` generates (a few seconds); `he-301-names.txt` gives the "maximum 300" error.

## 3. `/uk/`

1. **`uk-excel-windows-1251.csv`**: 4 names — `Шевченко Тарас`, `Мар’яненко Ґанна` (`'` became `’`), `Їжакевич-Сірко Євгенія`,
   `Йосипенко Юрій`.
2. **Zip**: `sertyfikaty.zip`; entries in Latin letters (KMU-2010), e.g. `01_Shevchenko_Taras.pdf`; PDFs open in Preview.
3. **`uk-with-hebrew.txt`**: the skip dialog names `דני כהן` and its missing letters. "Back" or Escape returns to the list;
   "create for the rest (3)" gives 3 certificates and the status names the skipped one.
4. **Page design** (as in Figma): Hour of AI logo left, Wix right; before creating only "Сформувати сертифікати"; after it
   "Завантажити (.zip)", "Друкувати" and "← Назад", the green note above the file hint. "Назад" returns the same list, editable,
   with download and print gone; editing the list after creating does the same. The counter under the preview reads `1/N`.

## 4. `/lt/`

1. Interface in Lithuanian, every letter drawn (ą č ę ė į š ų ū ž, „“).
2. **`lt-excel-windows-1257.csv`**: 5 names — `Ąžuolas Čiurlionis`, `Kęstutis Šimkus`, `Rūta Petraitytė-Žemaitienė`,
   `Įgaudė Mažylienė`, `ąčęėįšųūž ĄČĘĖĮŠŲŪŽ`; no skip dialog. Accents sit on their letters in the PDF (macOS Preview).
3. **Zip**: `sertifikatai.zip`; entries keep the letters, e.g. `03_Rūta_Petraitytė_Žemaitienė.pdf`.
4. `uk-with-hebrew.txt` gives the skip dialog, as on `/uk/`.
5. The template is the Lithuanian 2026 one ("Šis pažymėjimas įteikiamas"). A long name in two lines stays under the label
   (its capitals' accents about 2 pt below it) and its ogoneks above the line.

## 5. `/en/`

Opens with the English 2026 template ("This certificate is awarded to"), creates certificates (`certificates.zip`), and
`uk-with-hebrew.txt` gives the skip dialog.

## 6. `/uk/organizers/` and printing from Chrome

1. **Page**: heading "Сертифікати організаторів «Година ШІ»", "Список організаторів", counter "Організаторів: N"; the preview
   shows the organisers' template ("Усе починається з вас!"). Nothing on `/uk/` links to it.
2. **Search engines**: DevTools → Elements, `<head>` has `<meta name="robots" content="noindex">`; `/uk/` has none.
3. `Олена Коваленко`, `Мар’яна Ґудзь-Їжакевич`, `Олександра-Анастасія Костянтинопольська-Вишневецька Святославівна` (two
   lines): the name sits on the line under "Сертифікат отримує", in the navy of the template text, clear of the green dot.
4. **Zip**: `sertyfikaty-orhanizatoriv.zip`, entries like `01_Olena_Kovalenko.pdf`; the PDF's title (Preview → Tools → Show
   Inspector) is "Сертифікати організаторів — Година ШІ".
5. **Print from Chrome** on A4 ("Друкувати", then Ctrl/Cmd + P), on `/uk/`, `/en/`, `/lt/` and `/uk/organizers/`: the whole
   certificate comes out, with the right part and the logo (not only a square on the left). A template exported from Figma
   again must be flattened first (README, "Templates from Figma").

## 7. Netlify only (DevTools → Network, filter Font)

- `/he/` loads `WMHTV8-Regular.ttf` and `WMHTV8-SemiBold.ttf`; `/uk/` and `/lt/` load neither.
- `WMHTV8-SemiBold.ttf` is requested twice on `/he/` (by the CSS and by the certificate generator); the second request should be
  answered from cache or with `304`, not downloaded again.

## 8. Outside the browser

- **Windows**: unpack a zip with Hebrew, Lithuanian, accented and Ukrainian names in Explorer; file and archive names are right.
- **Acrobat Reader and a printer**: open and print one certificate of each template.

## Tips for checking

- Check PDFs with a viewer other than pdf.js (the page preview): macOS Preview, or `sips -s format png file.pdf --out file.png`
  / `qlmanage -t -s 2000 -o . file.pdf`. pdf.js hid a broken font once.
- macOS's command-line `unzip` shows UTF-8 entry names garbled even when they are right; Archive Utility, Explorer or Python's
  `zipfile` show the real names.
- Headless Chrome ignores `--lang`; to simulate a browser language use `--accept-lang=lt-LT,lt`.
