import { readFileSync } from 'node:fs';
import { PDFDict, PDFDocument, PDFName, PDFRawStream, decodePDFRawStream, type PDFObject, type PDFRef } from 'pdf-lib';
import { describe, it, expect } from 'vitest';
import { flattenTemplate, printProblems } from '../scripts/flatten-template';

const N = (name: string) => PDFName.of(name);

/**
 * A page built the way Figma exports one: the artwork is a form in a transparency group, drawn through a graphics state
 * whose soft mask is an alpha group filling one rectangle (`mask`, in the mask form's own coordinates).
 */
async function figmaLike(
  options: { mask?: string; maskMatrix?: number[]; maskType?: string; state?: Record<string, unknown>; secondMask?: string } = {},
): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const page = doc.addPage([842, 595]);
  const { context } = doc;
  const group = () => context.obj({ Type: 'Group', S: 'Transparency' });
  const artwork = context.register(
    context.stream('0 0 1 rg 0 0 842 595 re f', { Type: 'XObject', Subtype: 'Form', BBox: [0, 0, 842, 595], Group: group() }),
  );
  const maskForm = context.register(
    context.stream(options.mask ?? 'q 1 0 0 1 20 533 cm 0 0 0 scn 0 36 m 42 36 l 42 0 l 0 0 l 0 36 l h f n Q', {
      Type: 'XObject',
      Subtype: 'Form',
      BBox: [0, 0, 842, 595],
      Group: group(),
      ...(options.maskMatrix ? { Matrix: options.maskMatrix } : {}),
    }),
  );
  const state = context.obj({ Type: 'ExtGState', SMask: { Type: 'Mask', S: options.maskType ?? 'Alpha', G: maskForm }, ...options.state });
  const states: Record<string, PDFObject> = { E1: state };
  let content = 'q /E1 gs /X1 Do Q';
  if (options.secondMask) {
    const form = context.register(context.stream(options.secondMask, { Type: 'XObject', Subtype: 'Form', BBox: [0, 0, 842, 595] }));
    states.E2 = context.obj({ Type: 'ExtGState', SMask: { Type: 'Mask', S: 'Alpha', G: form } });
    content += ' q /E2 gs /X1 Do Q';
  }
  page.node.set(N('Resources'), context.obj({ XObject: { X1: artwork }, ExtGState: states }));
  page.node.set(N('Contents'), context.register(context.flateStream(content)));
  return doc.save();
}

const pageContent = async (bytes: Uint8Array): Promise<string> => {
  const doc = await PDFDocument.load(bytes);
  const stream = doc.context.lookup(doc.getPage(0).node.get(N('Contents'))) as PDFRawStream;
  return Buffer.from(decodePDFRawStream(stream).decode()).toString('latin1');
};

describe('printProblems', () => {
  it('finds the soft mask and the transparency groups of a Figma export', async () => {
    const problems = printProblems(await PDFDocument.load(await figmaLike()));
    expect(problems.filter((p) => p.endsWith('soft mask'))).toHaveLength(1);
    expect(problems.filter((p) => p.endsWith('transparency group'))).toHaveLength(2);
  });

  it('accepts soft masks of images: the 2025 template has them and prints whole', async () => {
    const template = readFileSync('assets/template-2025.pdf');
    expect(template.includes('/SMask')).toBe(true);
    expect(printProblems(await PDFDocument.load(template))).toEqual([]);
  });
});

describe('flattenTemplate', () => {
  it('turns the alpha mask of one rectangle into a clip to it, where the mask was set', async () => {
    const { bytes, changes } = await flattenTemplate(await figmaLike());
    const content = await pageContent(bytes);
    expect(content).not.toMatch(/\bgs\b/);
    // The mask form's box, then the rectangle it fills (moved by its cm), both as clips, then the artwork.
    expect(content).toBe('q 0 0 m 842 0 l 842 595 l 0 595 l h W n 20 569 m 62 569 l 62 533 l 20 533 l 20 569 l h W n /X1 Do Q');
    expect(changes).toContain('page 1: soft mask /E1 → clip (1 use)');
  });

  it('drops the transparency groups and the mask, leaving nothing Chrome prints wrongly', async () => {
    const { bytes } = await flattenTemplate(await figmaLike());
    const doc = await PDFDocument.load(bytes);
    expect(printProblems(doc)).toEqual([]);
    const resources = doc.getPage(0).node.Resources()!;
    expect(resources.get(N('ExtGState'))).toBeUndefined();
    const artwork = doc.context.lookup((resources.lookup(N('XObject'), PDFDict)).get(N('X1')) as PDFRef) as PDFRawStream;
    expect(artwork.dict.get(N('Group'))).toBeUndefined();
    expect(artwork.dict.get(N('BBox'))?.toString()).toBe('[ 0 0 842 595 ]');
  });

  it('replaces every masked graphics state of one content stream', async () => {
    const { bytes } = await flattenTemplate(await figmaLike({ secondMask: '100 100 10 10 re f' }));
    const content = await pageContent(bytes);
    expect(content).not.toMatch(/\bgs\b/);
    expect(content).toContain('20 533 l 20 569 l h W n /X1 Do Q q ');
    expect(content).toContain('100 100 m 110 100 l 110 110 l 100 110 l h W n /X1 Do Q');
  });

  it("applies the mask form's matrix to the clip", async () => {
    const { bytes } = await flattenTemplate(await figmaLike({ mask: '0 0 10 10 re f', maskMatrix: [2, 0, 0, 2, 100, 50] }));
    expect(await pageContent(bytes)).toContain('100 50 m 120 50 l 120 70 l 100 70 l h W n');
  });

  it('leaves a flat template as it is', async () => {
    const { changes } = await flattenTemplate(new Uint8Array(readFileSync('assets/template-2025.pdf')));
    expect(changes).toEqual([]);
  });

  it.each([
    ['partial transparency next to the mask', { state: { ca: 0.5 } }, /comes with \/ca/],
    ['a luminosity mask', { maskType: 'Luminosity' }, /only \/Alpha/],
    ['a mask with a curve', { mask: '0 0 m 10 10 20 0 30 10 c f' }, /operator c/],
    ['a mask that paints twice', { mask: '0 0 10 10 re f 20 20 10 10 re f' }, /more than one path/],
    ['a mask with an image', { mask: 'q 10 0 0 10 0 0 cm /Im Do Q' }, /operator \/Im/],
  ])('refuses what it cannot replace exactly: %s', async (_label, options, message) => {
    await expect(flattenTemplate(await figmaLike(options))).rejects.toThrow(message);
  });
});
