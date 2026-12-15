// The opening flight: while the hero is pinned, scrolling flies the Cessna through one full
// steep turn (a 360° turn at 45° of bank, a private pilot checkride maneuver).
export const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** f is scroll progress through the pinned hero, 0 to 1. */
export function flight(f: number) {
  // How far around the circle (0 to 1), and how much of the 45° bank is rolled in (0 to 1).
  const turn = smooth(0.04, 0.96, f);
  const bank = smooth(0, 0.14, f) * (1 - smooth(0.86, 1, f));
  return { turn, bank, heading: Math.round((((270 - 360 * turn) % 360) + 360) % 360) || 360, degrees: Math.round(45 * bank) };
}
