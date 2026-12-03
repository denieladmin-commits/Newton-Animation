import { describe, expect, it } from 'vitest';
import { STRINGS } from '../../i18n/strings';
import { TOURS, type TourState } from '../Tour';

const base: TourState = { snap: 'free', status: 'idle', warp: 1, tab: 'controls', running: false, body: 'earth' };
const action: Record<string, Partial<TourState>> = {
  v1: { snap: 'v1' },
  fire: { status: 'flying', running: true },
  pause: { status: 'flying', running: false },
  warp: { warp: 2000 },
  v2: { snap: 'v2' },
  body: { body: 'moon' },
  physicsTab: { tab: 'physics' },
};

describe.each(Object.entries(TOURS))('%s tour', (_, steps) => {
  it('has text for every step in both languages', () => {
    for (const t of Object.values(STRINGS)) for (const s of steps) expect(t.tour[s.id].body.length).toBeGreaterThan(10);
  });

  it('interactive steps wait for the user, then complete after the action', () => {
    for (const s of steps.filter((x) => x.done)) {
      expect(s.done!(s.id === 'pause' ? { ...base, status: 'flying', running: true } : base), s.id).toBe(false);
      expect(s.done!({ ...base, ...action[s.id] }), s.id).toBe(true);
    }
  });
});
