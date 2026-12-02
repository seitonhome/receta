/**
 * Culinary-aware portion scaling. Whole-count ingredients (eggs, cloves,
 * fillets...) snap to the nearest half unit so we never show "0.13 eggs".
 * Everything else snaps to a step that keeps the rounding error small:
 * quarters below 10 (spoons, cups), whole units up to 100 and steps of 5
 * above (grams, ml). From 2 upwards the error stays at or under 6.25 %
 * (it used to reach 17 %: 12 g became 10 g).
 */
export function scaleQty(base: number, ratio: number, isCountUnit: boolean): number {
  const value = base * ratio;
  if (isCountUnit) return Math.max(0.5, Math.round(value * 2) / 2);
  if (value < 10) return Math.max(0.25, Math.round(value * 4) / 4);
  if (value < 100) return Math.round(value);
  return Math.round(value / 5) * 5;
}

const FRACTIONS: [number, string][] = [
  [0, ""],
  [0.25, "¼"],
  [0.5, "½"],
  [0.75, "¾"],
  [1, ""],
];

export function formatQty(value: number): string {
  let whole = Math.floor(value);
  const frac = value - whole;
  let best = FRACTIONS[0];
  for (const f of FRACTIONS) {
    if (Math.abs(f[0] - frac) < Math.abs(best[0] - frac)) best = f;
  }
  if (best[0] === 1) {
    whole += 1;
    best = FRACTIONS[0];
  }
  if (whole === 0 && best[1]) return best[1];
  if (!best[1]) return String(whole);
  return `${whole} ${best[1]}`;
}

export function formatMoney(value: number): string {
  return Math.round(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}
