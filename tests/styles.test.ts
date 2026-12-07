import { existsSync, readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';

const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');

describe('styles.css', () => {
  it('forces the preview canvas to left-to-right (pdf.js text would overlap on rtl pages otherwise)', () => {
    const rule = css.match(/#preview-canvas\s*\{([^}]*)\}/)?.[1] ?? '';
    expect(rule).toMatch(/direction:\s*ltr/);
  });

  it('draws Hebrew interface text with Wix Madefor Hebrew, from files that exist, for Hebrew characters only', () => {
    const faces = [...css.matchAll(/@font-face\s*\{([^}]*)\}/g)].map((m) => m[1]);
    const hebrew = faces.filter((f) => f.includes("'Wix Madefor Hebrew'"));
    expect(hebrew.map((f) => f.match(/font-weight:\s*(\d+)/)?.[1])).toEqual(['400', '600']);
    for (const face of hebrew) {
      const url = face.match(/url\('([^']+)'\)/)?.[1] ?? '';
      expect(existsSync(`public${url}`), url).toBe(true);
      expect(face).toMatch(/unicode-range:\s*U\+0590-05FF/);
    }
    const root = css.match(/:root\s*\{([^}]*)\}/)?.[1] ?? '';
    expect(root).toMatch(/font-family:\s*'Wix Madefor Text',\s*'Wix Madefor Hebrew',/);
  });

  it('uses the colours of the Figma design', () => {
    const root = css.match(/:root\s*\{([^}]*)\}/)?.[1] ?? '';
    for (const [name, value] of Object.entries({ ink: '#06063a', muted: '#596579', line: '#d9e1e9', bg: '#f1f5f9', accent: '#04fba3', 'note-bg': '#ebfbf5', 'preview-bg': '#e6edf3', 'field-bg': '#f8fafc' })) {
      expect(root, name).toMatch(new RegExp(`--${name}:\\s*${value};`));
    }
  });

  it('shows "create" only before certificates exist, and download, print and back only after', () => {
    expect(css).toMatch(/\.layout\[data-step='edit'\] #download, \.layout\[data-step='edit'\] #print, \.layout\[data-step='edit'\] \.back-link \{ display: none; \}/);
    expect(css).toMatch(/\.layout\[data-step='done'\] #generate \{ display: none; \}/);
  });

  it('draws the language dropdown as the design\'s pill, its chevron turned down and letting clicks through', () => {
    const select = css.match(/\.language-switch select\s*\{([^}]*)\}/)?.[1] ?? '';
    expect(select).toMatch(/appearance:\s*none/);
    expect(select).toMatch(/height:\s*52px/);
    expect(select).toMatch(/border-radius:\s*100px/);
    const chevron = css.match(/\.language-switch \.chevron\s*\{([^}]*)\}/)?.[1] ?? '';
    expect(chevron).toMatch(/inset-inline-end:\s*10px/);
    expect(chevron).toMatch(/rotate\(-90deg\)/);
    expect(chevron).toMatch(/pointer-events:\s*none/);
  });

  it('mirrors the arrows on right-to-left pages', () => {
    expect(css).toMatch(/:root\[dir='rtl'\] \.arrow \{ transform: scaleX\(-1\); \}/);
  });
});
