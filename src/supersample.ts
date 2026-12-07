/**
 * Sizes for drawing the preview sharper than the canvas and then shrinking it. pdf.js draws a page image straight at the
 * canvas size; shrunk about 3.5 times (the Hebrew template is a 2526 px JPEG), a 2 px line kept its colour or faded to a
 * pale trace depending on which canvas pixels it fell on. Drawn at up to four times the size and halved step by step with
 * smoothing, every source pixel counts and thin lines keep their colour.
 */

/** Widest the off-screen drawing may be, in pixels (about 27 MB at A4 proportions). */
export const MAX_SUPERSAMPLE_WIDTH = 3072;

/** Width of the off-screen drawing for a canvas `target` pixels wide: four times as wide, capped, never narrower. */
export function supersampleWidth(target: number): number {
  return Math.max(target, Math.min(target * 4, MAX_SUPERSAMPLE_WIDTH));
}

/**
 * Widths of the shrinking steps from `from` down to `target`: halves while that stays above the target, then the target.
 * The last step is always the target (the visible canvas), even when nothing needs shrinking.
 */
export function downscaleSteps(from: number, target: number): number[] {
  const steps: number[] = [];
  let width = from;
  while (width / 2 > target) {
    width = Math.round(width / 2);
    steps.push(width);
  }
  steps.push(target);
  return steps;
}
