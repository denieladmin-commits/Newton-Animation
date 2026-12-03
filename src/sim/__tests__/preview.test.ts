import { describe, expect, it } from 'vitest';
import { BODIES, circularSpeed } from '../../physics/bodies';
import { Simulation } from '../simulation';

const R = BODIES.earth.radius;
const end = (sim: Simulation) => {
  const tr = sim.preview;
  return { x: tr.xs[tr.length - 1]!, y: tr.ys[tr.length - 1]! };
};

describe('predicted path', () => {
  it('a circular shot closes one full revolution at the cannon', () => {
    const h = 400_000;
    const sim = new Simulation({ bodyId: 'earth', altitude: h, v0: circularSpeed(BODIES.earth, R + h), drag: false });
    const e = end(sim);
    expect(Math.hypot(e.x, e.y - (R + h))).toBeLessThan(5_000);
    expect(sim.preview.length).toBeGreaterThan(100);
  });

  it('a slow shot ends on the ground', () => {
    const sim = new Simulation({ bodyId: 'earth', altitude: 8848, v0: 2000, drag: false });
    const e = end(sim);
    expect(Math.hypot(e.x, e.y) - R).toBeLessThan(9000);
    expect(e.x).toBeGreaterThan(0);
  });

  it('follows the settings and is cached between frames', () => {
    const sim = new Simulation({ bodyId: 'earth', altitude: 8848, v0: 2000, drag: false });
    const a = sim.preview;
    expect(sim.preview).toBe(a);
    sim.setParams({ v0: 3000 });
    expect(sim.preview).not.toBe(a);
    expect(end(sim).x).toBeGreaterThan(0);
  });
});
