import { existsSync, readFileSync } from 'node:fs';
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

  it('keeps the arrows (pager, back) out of the accessible name: pictures with an empty alt, mirrored by CSS', () => {
    const arrows = [...html.matchAll(/<img class="arrow[^"]*" src="([^"]+)"[^>]*alt=""/g)].map((m) => m[1]);
    expect(arrows).toHaveLength(3);
    for (const src of arrows) expect(existsSync(`public${src}`), src).toBe(true);
  });

  it('has the brand bar of the design: the locale\'s logo (filled in by i18n) and Wix\'s, from files that exist', () => {
    const bar = html.match(/<div class="brand-bar">[\s\S]*?<\/div>/)?.[0] ?? '';
    expect(bar).toMatch(/<img class="brand-initiative" data-locale-logo[^>]*hidden/);
    const wix = bar.match(/<img class="brand-wix" src="([^"]+)"[^>]*alt="Wix"/)?.[1] ?? '';
    expect(existsSync(`public${wix}`), wix).toBe(true);
  });

  it('starts on the edit step, and has the buttons of both steps in the panel (no fixed footer)', () => {
    expect(html).toMatch(/<main class="layout" id="layout" data-step="edit">/);
    const panel = html.match(/<section class="panel">[\s\S]*?<\/section>/)?.[0] ?? '';
    for (const id of ['generate', 'download', 'print', 'back', 'status', 'names', 'file', 'count']) expect(panel, id).toContain(`id="${id}"`);
    expect(html).not.toContain('<footer');
  });

  it('has the language dropdown in the header, named for screen readers, its chevron a picture with an empty alt', () => {
    const header = html.match(/<header class="page-header">([\s\S]*?)<\/header>/)?.[1] ?? '';
    expect(header).toMatch(/<select id="language" data-i18n-aria-label="languageLabel"><\/select>/);
    expect(header).toMatch(/<img class="chevron" src="\/icons\/chevron-left.svg" width="24" height="24" alt="" \/>/);
    expect(existsSync('public/icons/chevron-left.svg')).toBe(true);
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
});
