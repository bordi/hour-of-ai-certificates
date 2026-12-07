import { describe, it, expect } from 'vitest';
import { MAX_SUPERSAMPLE_WIDTH, downscaleSteps, supersampleWidth } from '../src/supersample';

describe('supersampleWidth', () => {
  it('draws four times as wide as the canvas, up to the cap', () => {
    expect(supersampleWidth(728)).toBe(2912);
    expect(supersampleWidth(1456)).toBe(MAX_SUPERSAMPLE_WIDTH);
  });

  it('never draws narrower than the canvas', () => {
    expect(supersampleWidth(4000)).toBe(4000);
  });
});

describe('downscaleSteps', () => {
  it('halves while that stays above the canvas, then lands on it', () => {
    expect(downscaleSteps(2912, 728)).toEqual([1456, 728]);
    expect(downscaleSteps(3072, 1456)).toEqual([1536, 1456]);
    expect(downscaleSteps(3072, 1000)).toEqual([1536, 1000]);
  });

  it('never shrinks by more than half in one step', () => {
    for (const target of [300, 728, 999, 1456, 2000]) {
      let from = supersampleWidth(target);
      for (const width of downscaleSteps(from, target)) {
        expect(width).toBeGreaterThanOrEqual(from / 2);
        from = width;
      }
    }
  });

  it('still draws onto the canvas when nothing needs shrinking', () => {
    expect(downscaleSteps(4000, 4000)).toEqual([4000]);
  });
});
