import { describe, expect, it } from 'vitest';
import { STRINGS } from '../../i18n/strings';
import { TOUR_STEPS, type TourState } from '../Tour';

const base: TourState = { snap: 'free', status: 'idle', warp: 1, tab: 'controls' };

describe('tour', () => {
  it('has text for every step in both languages', () => {
    for (const s of Object.values(STRINGS)) expect(s.tour).toHaveLength(TOUR_STEPS.length);
  });

  it('interactive steps are not done at the start and become done after the action', () => {
    const actions: Partial<TourState>[] = [{ snap: 'v1' }, { status: 'flying' }, { warp: 100 }, { tab: 'physics' }];
    const interactive = TOUR_STEPS.filter((s) => s.done);
    expect(interactive).toHaveLength(actions.length);
    interactive.forEach((s, i) => {
      expect(s.done!(base)).toBe(false);
      expect(s.done!({ ...base, ...actions[i] })).toBe(true);
    });
  });
});
