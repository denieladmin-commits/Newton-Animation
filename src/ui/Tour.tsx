import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Strings } from '../i18n/strings';

/** App state the tour watches to advance on its own when the user does the step. */
export interface TourState {
  snap: string;
  status: string;
  warp: number;
  tab: string;
  running: boolean;
  body: string;
}

export type TourKind = 'basic' | 'advanced';
export type TourTextId = keyof Strings['tour'];

export interface TourStep {
  id: TourTextId;
  /** `data-tour` value of the highlighted element; none = centred card. */
  target?: string;
  /** Panel tab the target lives in. */
  tab?: 'controls' | 'physics';
  /** Target is inside the collapsed Haladó section. */
  advanced?: boolean;
  /** True once the user has done what the step asks. */
  done?: (s: TourState) => boolean;
}

const C = 'controls' as const;
const P = 'physics' as const;
const welcome: TourStep = { id: 'welcome' };
const v1: TourStep = { id: 'v1', target: 'v1', tab: C, done: (s) => s.snap === 'v1' };
const fire: TourStep = { id: 'fire', target: 'fire', tab: C, done: (s) => s.status !== 'idle' };
const physicsTab: TourStep = { id: 'physicsTab', target: 'tab-physics', done: (s) => s.tab === 'physics' };

export const TOURS: Record<TourKind, TourStep[]> = {
  basic: [
    welcome,
    { id: 'altitude', target: 'altitude', tab: C },
    v1,
    fire,
    { id: 'warp', target: 'warp', tab: C, done: (s) => s.warp > 1 },
    physicsTab,
    { id: 'basicEnd' },
  ],
  advanced: [
    welcome,
    { id: 'hud', target: 'hud' },
    { id: 'altitude', target: 'altitudeSec', tab: C },
    { id: 'speed', target: 'speed', tab: C },
    v1,
    fire,
    { id: 'pause', target: 'play', tab: C, done: (s) => s.status === 'flying' && !s.running },
    { id: 'warp', target: 'warp', tab: C, done: (s) => s.warp >= 2000 },
    { id: 'energy', target: 'energy', tab: C },
    { id: 'view', target: 'view' },
    { id: 'v2', target: 'v2', tab: C, done: (s) => s.snap === 'v2' },
    { id: 'clear', target: 'clear', tab: C },
    { id: 'body', target: 'body', tab: C, advanced: true, done: (s) => s.body !== 'earth' },
    { id: 'drag', target: 'drag', tab: C, advanced: true },
    { id: 'vectors', target: 'vectors', tab: C, advanced: true },
    { id: 'topbar', target: 'topbar' },
    physicsTab,
    { id: 'formulas', target: 'formulas', tab: P },
    { id: 'chart', target: 'chart', tab: P },
    { id: 'glossary', target: 'glossary', tab: P },
    { id: 'verify', target: 'verify', tab: P },
    { id: 'advEnd' },
  ],
};

const PAD = 6;
const GUTTER = 16;

interface Props {
  t: Strings;
  kind: TourKind;
  step: number;
  state: TourState;
  onStep: (n: number) => void;
  onClose: () => void;
}

export function Tour({ t, kind, step, state, onStep, onClose }: Props) {
  const steps = TOURS[kind];
  const s = steps[step]!;
  const text = t.tour[s.id];
  const last = step === steps.length - 1;
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [vp, setVp] = useState({ w: window.innerWidth, h: window.innerHeight });
  const cardRef = useRef<HTMLDivElement>(null);
  const [cardH, setCardH] = useState(180);

  // Auto-advance when the user performs the step's action.
  // A step already done on arrival (e.g. a shot was fired before the tour) waits for "Next".
  const doneNow = s.done?.(state) ?? false;
  const entry = useRef({ step, done: doneNow });
  if (entry.current.step !== step) entry.current = { step, done: doneNow };
  const onStepRef = useRef(onStep);
  onStepRef.current = onStep;
  useEffect(() => {
    if (!doneNow || entry.current.done) return;
    const id = setTimeout(() => onStepRef.current(step + 1), 700);
    return () => clearTimeout(id);
  }, [doneNow, step]);

  // Track the target's position.
  useLayoutEffect(() => {
    const el = s.target ? document.querySelector<HTMLElement>(`[data-tour="${s.target}"]`) : null;
    el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    const measure = () => {
      setVp({ w: window.innerWidth, h: window.innerHeight });
      setRect(el ? el.getBoundingClientRect() : null);
    };
    measure();
    const ro = el ? new ResizeObserver(measure) : null;
    if (el) ro!.observe(el);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    const id = setInterval(measure, 400); // catches smooth scrolling and layout shifts
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
      clearInterval(id);
    };
  }, [s.target, step, kind]);

  useLayoutEffect(() => {
    if (cardRef.current) setCardH(cardRef.current.offsetHeight);
    cardRef.current?.querySelector<HTMLButtonElement>('[data-primary]')?.focus({ preventScroll: true });
  }, [step, t]);

  const cardW = Math.min(360, vp.w - 2 * GUTTER);
  let pos: { left: number; top: number };
  if (!rect) {
    pos = { left: (vp.w - cardW) / 2, top: Math.max(GUTTER, (vp.h - cardH) / 2) };
  } else {
    const below = rect.bottom + PAD + 10;
    const above = rect.top - PAD - 10 - cardH;
    // Phones: pin the card to the screen edge away from the target, so the
    // picture's buttons stay free for experimenting.
    const top =
      vp.w < 640
        ? rect.top + rect.height / 2 > vp.h / 2
          ? GUTTER
          : vp.h - cardH - GUTTER
        : below + cardH <= vp.h - GUTTER
          ? below
          : above >= GUTTER
            ? above
            : vp.h - cardH - GUTTER;
    const left = Math.min(Math.max(GUTTER, rect.left + rect.width / 2 - cardW / 2), vp.w - cardW - GUTTER);
    pos = { left, top };
  }

  const btn = 'min-h-10 rounded-lg px-3 text-sm';
  return (
    <div className="fixed inset-0 z-40" style={{ pointerEvents: 'none' }}>
      {rect ? (
        <>
          {/* Four dimming panes around the hole; the target itself stays clickable. */}
          {(() => {
            const x0 = Math.max(0, rect.left - PAD);
            const y0 = Math.max(0, rect.top - PAD);
            const x1 = Math.min(vp.w, rect.right + PAD);
            const y1 = Math.min(vp.h, rect.bottom + PAD);
            return [
              { left: 0, top: 0, width: vp.w, height: y0 },
              { left: 0, top: y1, width: vp.w, height: Math.max(0, vp.h - y1) },
              { left: 0, top: y0, width: x0, height: y1 - y0 },
              { left: x1, top: y0, width: Math.max(0, vp.w - x1), height: y1 - y0 },
            ].map((r, i) => <div key={i} className="absolute bg-black/50" style={r} />);
          })()}
          <div
            className="absolute rounded-xl"
            style={{
              left: rect.left - PAD,
              top: rect.top - PAD,
              width: rect.width + 2 * PAD,
              height: rect.height + 2 * PAD,
              boxShadow: '0 0 0 3px var(--chip-on-line)',
            }}
          />
        </>
      ) : (
        <div className="absolute inset-0 bg-black/30" />
      )}
      <div
        ref={cardRef}
        role="dialog"
        aria-modal="false"
        aria-labelledby="tour-title"
        className="absolute rounded-2xl border border-(--line) bg-(--panel) p-5 text-(--ink) shadow-2xl transition-[top,left] duration-300"
        style={{ ...pos, width: cardW, pointerEvents: 'auto' }}
      >
        <div className="mb-1 flex items-baseline justify-between gap-3">
          <h2 id="tour-title" className="text-base font-semibold">
            {text.title}
          </h2>
          <span className="text-xs text-(--muted)">
            {step + 1} / {steps.length}
          </span>
        </div>
        <p className="text-[15px] leading-snug" aria-live="polite">
          {text.body}
        </p>
        {s.done && <p className="mt-2 text-xs text-(--muted)">{doneNow ? '✓' : t.tourDoIt}</p>}
        <div className="mt-4 flex items-center gap-2">
          {!last && (
            <button className={`${btn} text-(--muted) hover:text-(--ink)`} onClick={onClose}>
              {t.tourSkip}
            </button>
          )}
          <span className="flex-1" />
          {step > 0 && (
            <button className={`${btn} border border-(--line) hover:bg-(--chip-on)`} onClick={() => onStep(step - 1)}>
              {t.tourBack}
            </button>
          )}
          <button
            data-primary
            className={`${btn} bg-(--ink) font-semibold text-(--panel) hover:opacity-90`}
            onClick={() => (last ? onClose() : onStep(step + 1))}
          >
            {last ? t.tourDone : t.tourNext}
          </button>
        </div>
      </div>
    </div>
  );
}
