import { NAME_BOX } from '../layout';
import type { NameStyle } from './types';

/** The 2025 Ukrainian template: its name line and its blue. */
export const TEMPLATE_2025_NAME_STYLE: NameStyle = {
  box: NAME_BOX,
  color: { space: 'rgb', value: [0.180392, 0.317647, 0.956863] },
  emboldening: 0,
};

/**
 * The 2026 design from Figma (sRGB, 842 × 595), the same layout in every language. Measured on macOS renders: the name
 * line runs x 167.0–674.9, its top at y 159.0 on the left and 157.9 on the right (it slopes by 1 pt); the label above it
 * reaches down to y 216.1 (lt, "pažymėjimas įteikiamas") to 218.9 (en); a green dot right of the label covers
 * x 652–680, y 200–228.
 * Wix Madefor Display Bold: descenders 0.21 em, ogoneks (ą ę į ų) 0.252 em, the tallest accented capital 0.988 em (Å),
 * Lithuanian ones 0.943 em. One line at 36 pt keeps ogoneks 3 pt above the line; two lines at 22 pt keep them 3.6 pt above
 * it and Lithuanian capitals 2.1 pt below the lowest label. 460 pt (not 96 % of the line) keeps clear of the dot.
 * The name is in the template's navy #06063A.
 */
export const NAME_STYLE_2026: NameStyle = {
  box: { centerX: 421, maxWidth: 460, baselineY: 171, maxSize: 36, minSize: 20, twoLineMaxSize: 22, twoLineBottomY: 168, lineHeight: 1.15 },
  color: { space: 'rgb', value: [0.023529, 0.023529, 0.227451] },
  emboldening: 0,
};
