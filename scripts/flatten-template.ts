/**
 * Removes the transparency that Figma writes into its PDF exports, so that a template prints whole from Chrome.
 *
 *   node scripts/flatten-template.ts <figma-export.pdf> <public/locales/<lang>/template.pdf>
 *
 * Figma clips with soft masks: an ExtGState whose /SMask is an alpha group holding one filled rectangle (the page, the
 * logo box), and it wraps everything in transparency groups. Chrome prints a landscape page on portrait A4 by turning it,
 * but places such a mask without the turn, so only a 595 × 595 square of the certificate is printed (spec, "Print defect
 * of Figma templates"). An opaque rectangle as an alpha mask is the same as a clip to that rectangle, and opaque content
 * composites the same with or without a group, so the script writes the clip and drops the groups. Anything it cannot
 * replace exactly (partial transparency, blend modes, other masks) stops it with an error instead.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { PDFArray, PDFDict, PDFDocument, PDFName, PDFNumber, PDFRawStream, PDFRef, decodePDFRawStream, type PDFContext, type PDFObject } from 'pdf-lib';

type Matrix = [number, number, number, number, number, number];
type Point = [number, number];

const IDENTITY: Matrix = [1, 0, 0, 1, 0, 0];
const N = (name: string) => PDFName.of(name);

/** `m` applied after `n`: points go through `n` first. */
const multiply = (m: Matrix, n: Matrix): Matrix => [
  n[0] * m[0] + n[1] * m[2],
  n[0] * m[1] + n[1] * m[3],
  n[2] * m[0] + n[3] * m[2],
  n[2] * m[1] + n[3] * m[3],
  n[4] * m[0] + n[5] * m[2] + m[4],
  n[4] * m[1] + n[5] * m[3] + m[5],
];
const apply = (m: Matrix, [x, y]: Point): Point => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
const num = (v: number) => String(Number(v.toFixed(6)));

function numbers(obj: PDFObject | undefined, context: PDFContext): number[] | undefined {
  const arr = obj instanceof PDFRef ? context.lookup(obj) : obj;
  if (!(arr instanceof PDFArray)) return undefined;
  return arr.asArray().map((item) => {
    const n = item instanceof PDFRef ? context.lookup(item) : item;
    if (!(n instanceof PDFNumber)) throw new Error(`expected a number, found ${String(n)}`);
    return n.asNumber();
  });
}

const decode = (stream: PDFRawStream): string => Buffer.from(decodePDFRawStream(stream).decode()).toString('latin1');

/** A closed path through `points`, as content-stream operators. */
const polygon = (points: Point[]): string =>
  points.map(([x, y], i) => `${num(x)} ${num(y)} ${i === 0 ? 'm' : 'l'}`).join(' ') + ' h';

/**
 * The clip that an alpha soft mask stands for, or an error. The mask's group may only fill one path of straight lines
 * with an opaque colour; its area is the clip (within the group's bounding box). Coordinates are those in force where the
 * mask is set, as the PDF spec defines them for /SMask, so the clip goes where the `gs` operator was.
 */
function maskAsClip(mask: PDFDict, context: PDFContext, where: string): string {
  const fail = (why: string): never => {
    throw new Error(`${where}: cannot flatten this soft mask (${why})`);
  };
  if (mask.get(N('S'))?.toString() !== '/Alpha') fail(`/S ${String(mask.get(N('S')))}, only /Alpha is supported`);
  if (mask.get(N('TR'))) fail('it has a transfer function');
  const group = context.lookup(mask.get(N('G')));
  if (!(group instanceof PDFRawStream)) return fail('its /G is not a form');
  const formMatrix = (numbers(group.dict.get(N('Matrix')), context) ?? IDENTITY) as Matrix;
  const bbox = numbers(group.dict.get(N('BBox')), context) ?? fail('its form has no /BBox');
  const content = decode(group);
  if (/[()<>[\]{}%]|\bBI\b/.test(content)) fail('its form has strings, arrays, dictionaries or images');

  const stack: Matrix[] = [];
  let ctm = formMatrix;
  let args: number[] = [];
  let path: Point[][] = [];
  let painted: { path: Point[][]; rule: 'W' | 'W*' } | undefined;
  const take = (count: number, op: string) => {
    if (args.length !== count) fail(`${op} takes ${count} operands, found ${args.length}`);
    const taken = args;
    args = [];
    return taken;
  };
  for (const token of content.split(/\s+/).filter(Boolean)) {
    if (/^[+-]?(\d+\.?\d*|\.\d+)$/.test(token)) {
      args.push(Number(token));
      continue;
    }
    switch (token) {
      case 'q':
        take(0, token);
        stack.push(ctm);
        break;
      case 'Q':
        take(0, token);
        ctm = stack.pop() ?? fail('Q without q');
        break;
      case 'cm':
        ctm = multiply(ctm, take(6, token) as Matrix);
        break;
      case 'g': case 'G': case 'rg': case 'RG': case 'k': case 'K': case 'sc': case 'SC': case 'scn': case 'SCN':
        // An alpha mask takes the opacity of what is painted, not its colour.
        args = [];
        break;
      case 'm': {
        const [x, y] = take(2, token);
        path.push([apply(ctm, [x, y])]);
        break;
      }
      case 'l': {
        const [x, y] = take(2, token);
        (path.at(-1) ?? fail('l without m')).push(apply(ctm, [x, y]));
        break;
      }
      case 're': {
        const [x, y, w, h] = take(4, token);
        path.push(([[x, y], [x + w, y], [x + w, y + h], [x, y + h]] as Point[]).map((p) => apply(ctm, p)));
        break;
      }
      case 'h':
        take(0, token);
        break;
      case 'f': case 'F': case 'f*':
        take(0, token);
        if (painted) fail('it paints more than one path');
        if (path.length === 0) fail('it paints an empty path');
        painted = { path, rule: token === 'f*' ? 'W*' : 'W' };
        path = [];
        break;
      case 'n':
        take(0, token);
        path = [];
        break;
      default:
        fail(`operator ${token}`);
    }
  }
  if (!painted) return fail('it paints nothing');
  const [x0, y0, x1, y1] = bbox;
  const box = ([[x0, y0], [x1, y0], [x1, y1], [x0, y1]] as Point[]).map((p) => apply(formMatrix, p));
  return `${polygon(box)} W n ${painted.path.map(polygon).join(' ')} ${painted.rule} n`;
}

/** Content streams drawn with a resource dictionary: a page's /Contents, or a form XObject itself. */
interface Owner {
  where: string;
  resources: PDFDict;
  /** Looked up on every call: a replaced stream is a new object. */
  streams(): PDFRawStream[];
  /** Puts new bytes in place of stream `i`. */
  replace(i: number, content: string): void;
}

function owners(doc: PDFDocument): Owner[] {
  const { context } = doc;
  const found: Owner[] = [];
  doc.getPages().forEach((page, p) => {
    const resources = page.node.Resources();
    const contents = page.node.get(N('Contents'));
    if (!resources || !contents) return;
    const refs = (() => {
      const direct = context.lookup(contents);
      return direct instanceof PDFArray ? direct.asArray() : [contents];
    })();
    found.push({
      where: `page ${p + 1}`,
      resources,
      streams: () => refs.map((ref) => context.lookup(ref) as PDFRawStream),
      replace(i, content) {
        const ref = refs[i];
        if (!(ref instanceof PDFRef)) throw new Error(`page ${p + 1}: a content stream that is not an indirect object`);
        context.assign(ref, context.flateStream(content));
      },
    });
  });
  for (const [ref, obj] of context.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFRawStream) || obj.dict.get(N('Subtype'))?.toString() !== '/Form') continue;
    const resources = context.lookup(obj.dict.get(N('Resources')));
    if (!(resources instanceof PDFDict)) continue;
    found.push({
      where: `form ${ref.toString()}`,
      resources,
      streams: () => [context.lookup(ref) as PDFRawStream],
      replace(_i, content) {
        // Keeps the form's own entries (BBox, Matrix, Resources); the new stream brings its own Filter and Length.
        const stream = context.flateStream(content);
        for (const [key, value] of (context.lookup(ref) as PDFRawStream).dict.entries()) {
          if (!['/Filter', '/Length', '/DecodeParms'].includes(key.toString())) stream.dict.set(key, value);
        }
        context.assign(ref, stream);
      },
    });
  }
  return found;
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * What would make a template print badly from Chrome: soft masks in graphics states, transparency groups on forms,
 * and any transparency (`ca`/`CA` below 1, blend modes) that the script could not take out exactly. Empty when it is flat.
 * Soft masks of images are fine (the 2025 template has them and prints whole).
 */
export function printProblems(doc: PDFDocument): string[] {
  const { context } = doc;
  const problems = new Set<string>();
  const checked = new Set<PDFDict>();
  const checkState = (state: PDFDict, label: string) => {
    if (checked.has(state)) return;
    checked.add(state);
    const smask = state.get(N('SMask'));
    if (smask && smask.toString() !== '/None') problems.add(`${label}: soft mask`);
    for (const key of ['ca', 'CA']) {
      const alpha = context.lookup(state.get(N(key)));
      if (alpha instanceof PDFNumber && alpha.asNumber() < 1) problems.add(`${label}: ${key} ${alpha.asNumber()}`);
    }
    const blend = context.lookup(state.get(N('BM')));
    const modes = blend instanceof PDFArray ? blend.asArray().map(String) : blend ? [String(blend)] : [];
    if (modes.length > 0 && !['/Normal', '/Compatible'].includes(modes[0])) problems.add(`${label}: blend mode ${modes.join(' ')}`);
  };
  // Resources are often direct dictionaries inside a page or a form, so every object is searched all the way down.
  const visit = (obj: PDFObject | undefined, where: string, seen: Set<PDFObject>) => {
    if (!obj || seen.has(obj)) return;
    seen.add(obj);
    if (obj instanceof PDFArray) return obj.asArray().forEach((item) => visit(item, where, seen));
    const dict = obj instanceof PDFRawStream ? obj.dict : obj instanceof PDFDict ? obj : undefined;
    if (!dict) return;
    if (obj instanceof PDFRawStream && dict.get(N('Subtype'))?.toString() === '/Form') {
      const group = context.lookup(dict.get(N('Group')));
      if (group instanceof PDFDict && group.get(N('S'))?.toString() === '/Transparency') problems.add(`form ${where}: transparency group`);
    }
    const states = context.lookup(dict.get(N('ExtGState')));
    if (states instanceof PDFDict) {
      for (const [name, value] of states.entries()) {
        const state = context.lookup(value);
        if (state instanceof PDFDict) checkState(state, `graphics state ${name.toString()} in ${where}`);
      }
    }
    if (dict.get(N('Type'))?.toString() === '/ExtGState') checkState(dict, `graphics state in ${where}`);
    for (const [, value] of dict.entries()) if (!(value instanceof PDFRef)) visit(value, where, seen);
  };
  for (const [ref, obj] of context.enumerateIndirectObjects()) visit(obj, ref.toString(), new Set());
  return [...problems];
}

/** Takes Figma's soft masks and transparency groups out of a template (see the top of this file). */
export async function flattenTemplate(bytes: Uint8Array): Promise<{ bytes: Uint8Array; changes: string[] }> {
  const doc = await PDFDocument.load(bytes, { updateMetadata: false });
  const { context } = doc;
  const changes: string[] = [];
  const maskForms = new Set<PDFRef>();

  for (const owner of owners(doc)) {
    const states = context.lookup(owner.resources.get(N('ExtGState')));
    if (!(states instanceof PDFDict)) continue;
    for (const [name, value] of states.entries()) {
      const state = context.lookup(value);
      const mask = state instanceof PDFDict ? context.lookup(state.get(N('SMask'))) : undefined;
      if (!(state instanceof PDFDict) || !(mask instanceof PDFDict)) continue;
      const clip = maskAsClip(mask, context, `${owner.where}, ${name.toString()}`);
      const others = state.keys().map(String).filter((key) => !['/Type', '/SMask'].includes(key));
      if (others.length > 0) throw new Error(`${owner.where}, ${name.toString()}: the soft mask comes with ${others.join(' ')}`);
      const use = new RegExp(`(^|\\s)${escapeRegExp(name.toString())}\\s+gs(?=\\s|$)`, 'g');
      let uses = 0;
      owner.streams().forEach((stream, i) => {
        const content = decode(stream);
        const replaced = content.replace(use, (_m, before: string) => {
          uses++;
          return `${before}${clip}`;
        });
        if (replaced !== content) owner.replace(i, replaced);
      });
      states.delete(name);
      const group = mask.get(N('G'));
      if (group instanceof PDFRef) maskForms.add(group);
      changes.push(`${owner.where}: soft mask ${name.toString()} → clip (${uses} use${uses === 1 ? '' : 's'})`);
    }
    if (states.keys().length === 0) owner.resources.delete(N('ExtGState'));
  }
  for (const ref of maskForms) context.delete(ref);

  for (const [ref, obj] of context.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFRawStream) || obj.dict.get(N('Subtype'))?.toString() !== '/Form') continue;
    const group = context.lookup(obj.dict.get(N('Group')));
    if (group instanceof PDFDict && group.get(N('S'))?.toString() === '/Transparency') {
      obj.dict.delete(N('Group'));
      changes.push(`form ${ref.toString()}: transparency group dropped`);
    }
  }

  const left = printProblems(doc);
  if (left.length > 0) throw new Error(`cannot flatten: ${left.join('; ')}`);
  return { bytes: await doc.save({ useObjectStreams: false }), changes };
}

if (import.meta.main) {
  const [input, output] = process.argv.slice(2);
  if (!input || !output) {
    console.error('usage: node scripts/flatten-template.ts <figma-export.pdf> <template.pdf>');
    process.exit(2);
  }
  const { bytes, changes } = await flattenTemplate(new Uint8Array(readFileSync(input)));
  writeFileSync(output, bytes);
  console.log(changes.length > 0 ? changes.join('\n') : 'already flat, nothing changed');
  console.log(`${output}: ${bytes.byteLength} bytes`);
}
