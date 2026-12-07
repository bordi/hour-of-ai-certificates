import { HOUR_OF_AI_LOGO } from './brand';
import { NAME_STYLE_2026 } from './name-styles';
import type { Locale } from './types';

export const uk: Locale = {
  code: 'uk',
  dir: 'ltr',
  status: 'ready',
  templateUrl: '/locales/uk/template.pdf',
  fontUrl: '/fonts/WixMadeforDisplay-Bold.ttf',
  logo: HOUR_OF_AI_LOGO,
  exampleCsvUrl: '/locales/uk/example.csv',
  csv: {
    headerWords: ['піб', 'ім’я', 'імя', 'прізвище', 'учень', 'учні', 'клас', 'name', 'surname', 'student'],
    fallbackEncoding: 'windows-1251',
  },
  name: { apostrophes: "'ʼ`" },
  fileNameStrategy: 'kmu-2010',
  // The 2026 template, flattened from assets/figma/uk-participants.pdf (scripts/flatten-template.ts).
  nameStyle: NAME_STYLE_2026,
  audiences: {
    // Certificates the Hour of AI team makes for event organisers and sends them. The template, flattened from
    // assets/figma/uk-organizers.pdf, has the participants' layout, so the same name style fits it.
    organizers: {
      templateUrl: '/locales/uk/template-organizers.pdf',
      nameStyle: NAME_STYLE_2026,
      messages: {
        title: 'Сертифікати організаторів «Година ШІ»',
        heading: 'Сертифікати організаторів «Година ШІ»',
        lead: 'Вставте список організаторів — по одному імені в рядку — і отримайте іменні сертифікати.',
        namesLabel: 'Список організаторів',
        studentCount: 'Організаторів: {count}',
        hintCsv:
          'Файл CSV або TXT: один організатор у рядку. Якщо колонок кілька (напр. «Прізвище;Ім’я»), їх буде об’єднано через пробіл. Рядок заголовка пропускається.',
        pdfTitle: 'Сертифікати організаторів — Година ШІ',
        archiveFileName: 'sertyfikaty-orhanizatoriv.zip',
      },
    },
  },
  messages: {
    title: 'Сертифікати «Година ШІ»',
    heading: 'Сертифікати «Година ШІ»',
    lead: 'Вставте список учнів — по одному імені в рядку — і отримайте іменні сертифікати для всього класу.',
    languageLabel: 'Мова',
    previewLabel: 'Попередній перегляд',
    printFormat: 'A4 · Альбомна',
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
    back: 'Назад',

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
