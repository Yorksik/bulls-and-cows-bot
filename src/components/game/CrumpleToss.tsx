import { useEffect, useRef } from "react";
import { SketchFrame } from "@/components/sketch/Sketch";
import { DigitGlyph } from "./DigitGlyph";
import { DRAG_SCALE } from "./digit-drag";
import { tossStart, tossStep, tossView, TOSS_CRUMPLE_MS, type TossPlan } from "./toss";

export type Toss = { id: number; digit: string; size: number; plan: TossPlan };

const BALL_SCALE = 0.5;

/**
 * A digit thrown out of its cell: the card crumples into a paper ball that hops across the sheet, seen from above,
 * and leaves past the screen edge it was thrown at. It never takes touches, so play goes on underneath.
 */
export function CrumpleToss({ toss, onDone }: { toss: Toss; onDone: (id: number) => void }) {
  const root = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const shadow = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const start = performance.now();
    let previous = start;
    let state = tossStart(toss.plan);
    let frame = 0;
    const step = (now: number) => {
      const ms = now - start;
      state = tossStep(toss.plan, state, now - previous);
      previous = now;
      const s = tossView(toss.plan, state);
      const crumple = Math.min(ms / TOSS_CRUMPLE_MS, 1);
      const scale = (DRAG_SCALE + (BALL_SCALE - DRAG_SCALE) * crumple) * (1 + 0.45 * s.lift);
      if (root.current) root.current.style.transform = `translate(${s.x - toss.plan.x}px, ${s.y - toss.plan.y}px)`;
      if (body.current) body.current.style.transform = `scale(${scale}) rotate(${s.turn}deg)`;
      if (shadow.current) {
        // the higher the ball, the further and paler its shadow
        shadow.current.style.transform = `translate(${6 * s.lift}px, ${4 + 14 * s.lift}px) scale(${BALL_SCALE * (1 + 0.25 * s.lift)})`;
        shadow.current.style.opacity = String(crumple * (0.3 - 0.18 * s.lift));
      }
      if (state.done) onDone(toss.id);
      else frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [toss, onDone]);

  return (
    <div ref={root} aria-hidden data-testid="digit-toss" className="toss pointer-events-none fixed z-50 text-ink"
      style={{ left: toss.plan.x - toss.size / 2, top: toss.plan.y - toss.size / 2, width: toss.size, height: toss.size, willChange: "transform" }}>
      <div ref={shadow} className="absolute inset-0 rounded-full bg-ink blur-[3px]" style={{ opacity: 0 }} />
      <div ref={body} className="relative h-full w-full" style={{ transform: `scale(${DRAG_SCALE})` }}>
        <div className="absolute inset-0 flex items-center justify-center bg-card font-hand text-4xl"
          style={{ borderRadius: 12, animation: `toss-paper ${TOSS_CRUMPLE_MS}ms both` }}>
          <SketchFrame seed="ghost" round={16} />
          <DigitGlyph d={toss.digit} />
        </div>
        <svg viewBox="0 0 48 48" className="absolute inset-0 h-full w-full" fill="none" stroke="currentColor" strokeWidth="2.4"
          strokeLinecap="round" strokeLinejoin="round" style={{ animation: `toss-ball ${TOSS_CRUMPLE_MS}ms both` }}>
          <path d="M14 6 L26 3 L37 8 L44 19 L42 32 L33 43 L20 45 L8 38 L4 25 L7 13 Z" fill="var(--card)" />
          <path d="M14 6 L20 18 L7 13 M20 18 L33 14 L37 8 M33 14 L44 19 M20 18 L17 31 L4 25 M17 31 L29 29 L33 14 M29 29 L42 32 M29 29 L20 45 M17 31 L8 38" strokeWidth="1.6" opacity="0.7" />
        </svg>
      </div>
    </div>
  );
}
