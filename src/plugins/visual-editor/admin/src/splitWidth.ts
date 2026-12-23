/** Share of the window, in percent, taken by the live view. */
export const DEFAULT_WIDTH = 55;
export const MIN_WIDTH = 30;
export const MAX_WIDTH = 70;

/** Accepts anything, as the stored value may be missing or broken. */
export function clampWidth(value: unknown): number {
  const width = typeof value === 'number' ? value : Number.parseFloat(String(value));
  if (!Number.isFinite(width)) return DEFAULT_WIDTH;
  return Math.round(Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, width)));
}
