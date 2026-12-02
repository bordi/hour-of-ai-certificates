import './styles.css';
import { parseNames, MAX_NAMES } from './names';
import { decodeText, parseCsvNames } from './csv';
import { renderCertificates, type Assets } from './certificate';
import { certificateFileName } from './filenames';
import { buildZip } from './zip';
import { Preview } from './preview';
import { activeLocale, applyToDocument, isolate, t } from './i18n';
import { createFontCoverage, splitByCoverage, type HasGlyph } from './glyphs';
import { askToSkip } from './skip-dialog';
import { offeredTemplateVariants, type TemplateVariant } from './locales';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const textarea = $<HTMLTextAreaElement>('names');
const fileInput = $<HTMLInputElement>('file');
const count = $('count');
const status = $('status');
const generateBtn = $<HTMLButtonElement>('generate');
const downloadBtn = $<HTMLButtonElement>('download');
const printBtn = $<HTMLButtonElement>('print');
const pager = $('pager');
const pageLabel = $('page-label');
const preview = new Preview($<HTMLCanvasElement>('preview-canvas'));
const variantSelect = $<HTMLSelectElement>('template-variant');

// Print test (dev and deploy previews only): which template certificates are made on. Empty in production.
const variants = offeredTemplateVariants(activeLocale());
let variant: TemplateVariant | undefined = variants[0];
// Set while another template loads: creating certificates waits for it.
let templateLoading = false;
let templateSeq = 0;

let assets: Assets | null = null;
let hasGlyph: HasGlyph | null = null;
let generated: { names: string[]; combinedUrl: string } | null = null;
// Bumped on every list edit; async handlers capture it and bail if it changed.
let version = 0;
// Bumped on every file selection, so only the latest import may fill the list.
let importSeq = 0;

const fetched = new Map<string, Promise<Uint8Array>>();
function fetchBytes(url: string): Promise<Uint8Array> {
  let bytes = fetched.get(url);
  if (!bytes) {
    bytes = fetch(url).then(async (res) => {
      if (!res.ok) throw new Error(`${url}: ${res.status}`);
      return new Uint8Array(await res.arrayBuffer());
    });
    bytes.catch(() => fetched.delete(url)); // a failed load may be tried again
    fetched.set(url, bytes);
  }
  return bytes;
}

function setStatus(text: string, isError = false) {
  status.textContent = text;
  status.classList.toggle('error', isError);
}

function updatePager() {
  pager.hidden = !generated;
  pageLabel.textContent = `${preview.page} / ${preview.pageCount}`;
}

function invalidate() {
  version++;
  if (!generated) return;
  URL.revokeObjectURL(generated.combinedUrl);
  generated = null;
  downloadBtn.disabled = true;
  printBtn.disabled = true;
  updatePager();
  if (assets) void preview.show(assets.template);
  setStatus(t('listChanged'));
}

function updateCount() {
  count.textContent = t('studentCount', { count: parseNames(textarea.value, activeLocale().name).length });
}

textarea.addEventListener('input', () => {
  updateCount();
  invalidate();
});

fileInput.addEventListener('change', async () => {
  const file = fileInput.files?.[0];
  fileInput.value = '';
  if (!file) return;
  const myImport = ++importSeq;
  const myVersion = version;
  const bytes = new Uint8Array(await file.arrayBuffer());
  // The teacher picked another file or edited the list while this one was loading.
  if (myImport !== importSeq || myVersion !== version) return;
  const { csv } = activeLocale();
  const names = parseCsvNames(decodeText(bytes, csv.fallbackEncoding), csv.headerWords, activeLocale().name);
  if (names.length === 0) {
    setStatus(t('noNamesInFile'), true);
    return;
  }
  textarea.value = names.join('\n');
  textarea.dispatchEvent(new Event('input'));
  setStatus(t('importedFromFile', { count: names.length, file: isolate(file.name) }));
});

generateBtn.addEventListener('click', async () => {
  if (!assets || templateLoading) return;
  const listed = parseNames(textarea.value, activeLocale().name);
  if (listed.length === 0) return setStatus(t('addAtLeastOneName'), true);
  if (listed.length > MAX_NAMES) return setStatus(t('tooManyNames', { max: MAX_NAMES }), true);

  // A glyph the font lacks prints as an empty box: let the teacher decide what to do with those names.
  const { supported: names, unsupported: skipped } = hasGlyph ? splitByCoverage(hasGlyph, listed) : { supported: listed, unsupported: [] };
  if (skipped.length > 0 && !(await askToSkip($<HTMLDialogElement>('skip-dialog'), skipped, names.length))) {
    return setStatus('');
  }
  if (names.length === 0) return;

  const myVersion = version;
  const stale = () => myVersion !== version;
  generateBtn.disabled = true;
  setStatus(t('generating'));
  let url: string | null = null;
  try {
    const combined = await renderCertificates(assets, names);
    if (stale()) return;
    url = URL.createObjectURL(new Blob([combined as Uint8Array<ArrayBuffer>], { type: 'application/pdf' }));
    await preview.show(combined);
    if (stale()) {
      // List changed while the preview loaded: discard and restore the blank template.
      URL.revokeObjectURL(url);
      url = null;
      await preview.show(assets.template);
      return;
    }
    if (generated) URL.revokeObjectURL(generated.combinedUrl);
    generated = { names, combinedUrl: url };
    url = null;
    downloadBtn.disabled = false;
    printBtn.disabled = false;
    updatePager();
    setStatus(skipped.length > 0 ? t('generatedSkipped', { count: names.length, skipped: skipped.length }) : t('generated', { count: names.length }));
  } catch (e) {
    if (url) URL.revokeObjectURL(url);
    console.error(e);
    if (!stale()) setStatus(t('generateFailed'), true);
  } finally {
    generateBtn.disabled = templateLoading;
  }
});

downloadBtn.addEventListener('click', async () => {
  if (!generated || !assets) return;
  const gen = generated;
  const { names } = gen;
  const { fileNameStrategy } = activeLocale();
  const archiveFileName = variant?.archiveFileName ?? t('archiveFileName');
  const myVersion = version;
  const stale = () => myVersion !== version || generated !== gen;
  downloadBtn.disabled = true;
  try {
    const entries = [];
    for (let i = 0; i < names.length; i++) {
      if (stale()) return;
      setStatus(t('preparingArchive', { current: i + 1, total: names.length }));
      const data = await renderCertificates(assets, [names[i]]);
      if (stale()) return;
      entries.push({ name: certificateFileName(i, names.length, names[i], fileNameStrategy), data });
    }
    const zip = await buildZip(entries);
    if (stale()) return;
    const url = URL.createObjectURL(new Blob([zip as Uint8Array<ArrayBuffer>], { type: 'application/zip' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = archiveFileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
    setStatus(t('archiveDownloaded'));
  } catch (e) {
    console.error(e);
    if (!stale()) setStatus(t('archiveFailed'), true);
  } finally {
    downloadBtn.disabled = !generated;
  }
});

printBtn.addEventListener('click', () => {
  if (!generated) return;
  const win = window.open(generated.combinedUrl, '_blank');
  setStatus(t(win ? 'printOpened' : 'popupBlocked'), !win);
});

variantSelect.addEventListener('change', async () => {
  const chosen = variants.find((v) => v.id === variantSelect.value);
  const { printTest } = activeLocale();
  if (!chosen || !printTest) return;
  variant = chosen;
  const mine = ++templateSeq;
  // Certificates made on the other template are dropped, as after a list edit.
  invalidate();
  templateLoading = true;
  generateBtn.disabled = true;
  setStatus(t('loadingTemplate'));
  try {
    const template = await fetchBytes(chosen.templateUrl);
    if (mine !== templateSeq || !assets) return;
    assets = { ...assets, template, name: chosen.nameStyle, title: chosen.pdfTitle };
    await preview.show(template);
    if (mine !== templateSeq) return;
    templateLoading = false;
    generateBtn.disabled = false;
    setStatus(printTest.changed);
  } catch (e) {
    console.error(e);
    if (mine === templateSeq) setStatus(t('templateLoadFailed'), true);
  }
});

function showTemplateSelector() {
  const { printTest } = activeLocale();
  if (!printTest || variants.length === 0) return;
  $('template-variant-label').textContent = printTest.label;
  variantSelect.replaceChildren(...variants.map((v) => new Option(v.label, v.id)));
  variantSelect.value = variants[0].id;
  $('print-test').hidden = false;
}

$('prev').addEventListener('click', () => preview.go(-1).then(updatePager));
$('next').addEventListener('click', () => preview.go(1).then(updatePager));

async function init() {
  applyToDocument();
  generateBtn.disabled = true;
  setStatus(t('loadingTemplate'));
  try {
    const { fontUrl, dir } = activeLocale();
    // The first print-test variant is the locale's own template, so this is what production does.
    const templateUrl = variant?.templateUrl ?? activeLocale().templateUrl;
    const [template, font] = await Promise.all([templateUrl, fontUrl].map(fetchBytes));
    assets = {
      template,
      font,
      dir,
      name: variant?.nameStyle ?? activeLocale().nameStyle,
      title: variant?.pdfTitle ?? t('pdfTitle'),
    };
    hasGlyph = createFontCoverage(font);
    await preview.show(template);
    generateBtn.disabled = false;
    setStatus('');
    showTemplateSelector();
  } catch (e) {
    console.error(e);
    setStatus(t('templateLoadFailed'), true);
  }
  updateCount();
}

void init();
