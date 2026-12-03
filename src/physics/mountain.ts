/**
 * Newton's mountain: a solid hill of height h whose summit is the launch point
 * (0, R + h). Shared by the physics (where the ball lands) and the drawing.
 */

/** Half-width of the mountain along the surface, in units of its height. */
export const MOUNTAIN_SPREAD = 3;

/** Mountain profile f(u), u ∈ [−1, 1]; f(0) = 1 is the summit where the cannon stands. */
export function profile(u: number): number {
  const a = Math.abs(u);
  const base = (1 - a) ** 1.4;
  const ridge = 1 + 0.07 * Math.sin(19 * u + 1) * a + 0.04 * Math.sin(47 * u) * a;
  return base * ridge;
}

/**
 * Distance from the planet's centre to the ground under the point (x, y).
 * Every orbit from v₁ to v₂ passes exactly through the launch point, so the
 * solid summit sits a hair (10⁻⁵ of the radius) lower: otherwise rounding
 * would let an orbiting ball hit the cannon after one lap.
 */
export function groundRadius(x: number, y: number, R: number, h: number): number {
  if (h <= 0) return R;
  const s = R * Math.atan2(x, y); // along the surface from the summit, + = downrange
  const half = MOUNTAIN_SPREAD * h;
  if (Math.abs(s) >= half) return R;
  return Math.max(R, R + h * profile(s / half) - 1e-5 * (R + h));
}
