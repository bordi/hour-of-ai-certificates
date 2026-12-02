import { NAME_BOX } from '../layout';
import type { Locale, NameStyle } from './types';

/** The 2025 Ukrainian template: its name line and its blue. */
export const UK_TEMPLATE_NAME_STYLE: NameStyle = {
  box: NAME_BOX,
  color: { space: 'rgb', value: [0.180392, 0.317647, 0.956863] },
  emboldening: 0,
};

// The 2026 design (print test; plan, Task 15). Measured on macOS renders, in each file's own points:
// - RGB (Figma, 842 × 595): name line x 167.0–674.9, its top at y 159.0 on the left, 157.9 on the right (it slopes by 1 pt);
//   the label above it ("Сертифікат отримує") reaches down to y 217.2; a green dot right of the label covers x 652–680, y 200–228.
// - CMYK (Illustrator, A4 + 3 mm bleed: MediaBox 858.898 × 612.283, TrimBox from 8.504): the artwork sits about 7.9 pt (not
//   exactly 8.504) up and right of the RGB one: line x 174.7–683.2, top 166.8 to 165.7; label down to 225.2; dot x 660–688, y 208–236.
// Wix Madefor Display Bold: descenders 0.21 em, the tallest accented capital 0.988 em. One line at 36 pt and two at 22 pt keep
// descenders 4.4 pt above the line and accents 2 pt or more below the label; 460 pt (not 96 % of the line) keeps clear of the dot.
const NAME_BOX_2026 = { maxWidth: 460, maxSize: 36, minSize: 20, twoLineMaxSize: 22, lineHeight: 1.15 };

/** The 2026 template from Figma (sRGB), its navy #06063A. */
const UK_2026_RGB_NAME_STYLE: NameStyle = {
  box: { ...NAME_BOX_2026, centerX: 421, baselineY: 171, twoLineBottomY: 168 },
  color: { space: 'rgb', value: [0.023529, 0.023529, 0.227451] },
  emboldening: 0,
};

/** The 2026 template from Illustrator for print (DeviceCMYK); the name in the template's own navy inks. */
const UK_2026_CMYK_NAME_STYLE: NameStyle = {
  box: { ...NAME_BOX_2026, centerX: 429, baselineY: 179, twoLineBottomY: 176 },
  color: { space: 'cmyk', value: [0.992, 0.945, 0.406, 0.563] },
  emboldening: 0,
};

export const uk: Locale = {
  code: 'uk',
  dir: 'ltr',
  status: 'ready',
  templateUrl: '/locales/uk/template.pdf',
  fontUrl: '/fonts/WixMadeforDisplay-Bold.ttf',
  exampleCsvUrl: '/locales/uk/example.csv',
  csv: {
    headerWords: ['піб', 'ім’я', 'імя', 'прізвище', 'учень', 'учні', 'клас', 'name', 'surname', 'student'],
    fallbackEncoding: 'windows-1251',
  },
  name: { apostrophes: "'ʼ`" },
  fileNameStrategy: 'kmu-2010',
  nameStyle: UK_TEMPLATE_NAME_STYLE,
  // Temporary: the RGB and CMYK files of the 2026 design are printed and compared; then one of them replaces the 2025 template.
  printTest: {
    label: 'Шаблон (тест друку)',
    changed: 'Шаблон змінено — сформуйте сертифікати ще раз.',
    variants: [
      {
        id: '2025',
        label: 'Поточний (2025)',
        templateUrl: '/locales/uk/template.pdf',
        nameStyle: UK_TEMPLATE_NAME_STYLE,
        archiveFileName: 'sertyfikaty.zip',
        pdfTitle: 'Сертифікати — Година ШІ',
      },
      {
        id: 'rgb-2026',
        label: 'Новий, RGB (A4)',
        templateUrl: '/locales/uk/template-2026-rgb.pdf',
        nameStyle: UK_2026_RGB_NAME_STYLE,
        archiveFileName: 'sertyfikaty-rgb-2026.zip',
        pdfTitle: 'Сертифікати — Година ШІ (RGB 2026)',
      },
      {
        id: 'cmyk-2026',
        label: 'Новий, CMYK (A4 + 3 мм на обріз)',
        templateUrl: '/locales/uk/template-2026-cmyk.pdf',
        nameStyle: UK_2026_CMYK_NAME_STYLE,
        archiveFileName: 'sertyfikaty-cmyk-2026.zip',
        pdfTitle: 'Сертифікати — Година ШІ (CMYK 2026)',
      },
    ],
  },
  messages: {
    title: 'Сертифікати «Година ШІ»',
    heading: 'Сертифікати «Година ШІ»',
    lead: 'Вставте список учнів — по одному імені в рядку — і отримайте іменні сертифікати для всього класу.',
    previewLabel: 'Попередній перегляд',
    prevLabel: 'Попередній',
    nextLabel: 'Наступний',
    namesLabel: 'Список учнів',
    namesPlaceholder: 'Шевченко Тарас\nУкраїнка Леся\nФранко Іван',
    uploadButton: 'Завантажити CSV / TXT',
    studentCount: 'Учнів: {count}',
    hintCsv:
      'Файл CSV або TXT: один учень у рядку. Якщо колонок кілька (напр. «Прізвище;Ім’я»), їх буде об’єднано через пробіл. Рядок заголовка пропускається.',
    exampleLink: 'Завантажити приклад',
    hintPrivacy: 'Імена друкуються саме так, як ви їх ввели. Дані не залишають ваш комп’ютер.',
    generate: 'Сформувати сертифікати',
    download: 'Завантажити (.zip)',
    print: 'Друкувати',

    loadingTemplate: 'Завантаження шаблону…',
    templateLoadFailed: 'Не вдалося завантажити шаблон. Оновіть сторінку.',
    addAtLeastOneName: 'Додайте хоча б одне ім’я.',
    tooManyNames: 'Забагато імен: максимум {max}.',
    generating: 'Формуємо сертифікати…',
    skipTitle: 'Не для всіх імен можна створити сертифікат',
    skipIntro: {
      one: 'Для {count} імені не можна створити сертифікат: у шрифті сертифіката немає деяких символів.',
      few: 'Для {count} імен не можна створити сертифікат: у шрифті сертифіката немає деяких символів.',
      many: 'Для {count} імен не можна створити сертифікат: у шрифті сертифіката немає деяких символів.',
      other: 'Для {count} імен не можна створити сертифікат: у шрифті сертифіката немає деяких символів.',
    },
    skipReason: 'немає символів: {chars}',
    skipRest: 'Решта імен ({count}) пройшла перевірку, для них сертифікати можна створити.',
    skipNoneValid: 'Жодне з імен не можна надрукувати цим шрифтом. Поверніться до редагування списку.',
    skipBack: 'Повернутися до редагування',
    skipContinue: 'Створити для решти ({count})',
    generatedSkipped: {
      one: 'Готово: {count} сертифікат. Не включено імен: {skipped}.',
      few: 'Готово: {count} сертифікати. Не включено імен: {skipped}.',
      many: 'Готово: {count} сертифікатів. Не включено імен: {skipped}.',
      other: 'Готово: {count} сертифікатів. Не включено імен: {skipped}.',
    },
    generated: {
      one: 'Готово: {count} сертифікат.',
      few: 'Готово: {count} сертифікати.',
      many: 'Готово: {count} сертифікатів.',
      other: 'Готово: {count} сертифікатів.',
    },
    generateFailed: 'Не вдалося сформувати сертифікати. Спробуйте ще раз.',
    listChanged: 'Список змінено — сформуйте сертифікати ще раз.',
    noNamesInFile: 'У файлі не знайдено жодного імені.',
    importedFromFile: {
      one: 'Завантажено {count} ім’я з файлу «{file}». Перевірте список.',
      few: 'Завантажено {count} імені з файлу «{file}». Перевірте список.',
      many: 'Завантажено {count} імен з файлу «{file}». Перевірте список.',
      other: 'Завантажено {count} імен з файлу «{file}». Перевірте список.',
    },
    pdfTitle: 'Сертифікати — Година ШІ',
    archiveFileName: 'sertyfikaty.zip',
    preparingArchive: 'Готуємо архів… {current} / {total}',
    archiveDownloaded: 'Архів завантажено.',
    archiveFailed: 'Не вдалося створити архів.',
    printOpened: 'Файл для друку відкрито в новій вкладці — натисніть «Друк» (Ctrl/Cmd + P).',
    popupBlocked: 'Браузер заблокував нову вкладку. Дозвольте спливаючі вікна для цього сайту.',
  },
};
