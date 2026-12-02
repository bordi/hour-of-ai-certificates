import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { LOCALES } from '../src/locales';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const used = [...html.matchAll(/data-i18n(?:-placeholder|-aria-label)?="(\w+)"/g)].map((m) => m[1]);

describe('index.html', () => {
  it('references only message keys that every locale defines', () => {
    expect(used.length).toBeGreaterThan(0);
    for (const locale of Object.values(LOCALES)) {
      for (const key of used) expect(Object.keys(locale.messages), key).toContain(key);
    }
  });

  it('lets the browser pick the direction of the names list (Hebrew and Latin lines mix)', () => {
    expect(html).toMatch(/<textarea[^>]*id="names"[^>]*dir="auto"/);
  });

  it('keeps the pager arrows out of the accessible name, so they can be mirrored', () => {
    expect(html.match(/<span class="arrow" aria-hidden="true">/g)).toHaveLength(2);
  });

  it('keeps the page counter left to right, so "2 / 4" is not shown as "4 / 2" on rtl pages', () => {
    expect(html).toMatch(/id="page-label"[^>]*dir="ltr"/);
  });

  it('has a skip dialog whose two buttons submit "back" first (the safe default) and "continue"', () => {
    const form = html.match(/<dialog id="skip-dialog"[\s\S]*?<\/dialog>/)?.[0] ?? '';
    expect(form).toContain('<form method="dialog">');
    expect([...form.matchAll(/<button type="submit" value="(\w+)"/g)].map((m) => m[1])).toEqual(['back', 'continue']);
    for (const id of ['skip-intro', 'skip-list', 'skip-rest']) expect(form).toContain(`id="${id}"`);
  });

  it('has a hidden template selector for print tests above the generate button, without texts of its own', () => {
    const footer = html.match(/<footer class="actions">[\s\S]*?<\/footer>/)?.[0] ?? '';
    const row = footer.match(/<div class="print-test" id="print-test" hidden>[\s\S]*?<\/div>/)?.[0] ?? '';
    expect(row).toMatch(/<label for="template-variant" id="template-variant-label"><\/label>/);
    expect(row).toMatch(/<select id="template-variant"><\/select>/);
    expect(footer.indexOf('id="print-test"')).toBeLessThan(footer.indexOf('id="generate"'));
  });
});
