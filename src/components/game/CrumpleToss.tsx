import { useEffect, useRef } from "react";
import { SketchFrame } from "@/components/sketch/Sketch";
import { DigitGlyph } from "./DigitGlyph";
import { DRAG_SCALE } from "./digit-drag";
import { tossStart, tossStep, tossView, TOSS_CRUMPLE_MS, TOSS_PUFF_MS, type TossPlan } from "./toss";

export type Toss = { id: number; digit: string; size: number; plan: TossPlan };

const BALL_SCALE = 0.5;
const BALLS = [
  { outline: "M14 6 L26 3 L37 8 L44 19 L42 32 L33 43 L20 45 L8 38 L4 25 L7 13 Z", folds: "M14 6 L20 18 L7 13 M20 18 L33 14 L37 8 M33 14 L44 19 M20 18 L17 31 L4 25 M17 31 L29 29 L33 14 M29 29 L42 32 M29 29 L20 45 M17 31 L8 38" },
  { outline: "M10 9 L23 4 L34 6 L43 16 L45 28 L36 39 L25 44 L12 41 L4 31 L5 18 Z", folds: "M10 9 L17 20 L5 18 M17 20 L29 14 L34 6 M29 14 L43 16 M17 20 L15 33 L4 31 M15 33 L29 30 L29 14 M29 30 L45 28 M29 30 L25 44 M15 33 L12 41 M29 30 L36 39" },
  { outline: "M7 15 L18 5 L31 3 L40 12 L44 25 L39 37 L28 45 L14 42 L5 33 L3 23 Z", folds: "M18 5 L21 17 L7 15 M21 17 L34 20 L40 12 M21 17 L14 29 L3 23 M14 29 L28 33 L34 20 M34 20 L44 25 M28 33 L39 37 M28 33 L28 45 M14 29 L14 42 M31 3 L34 20" },
] as const;

/**
 * A digit thrown out of its cell: the card crumples into a paper ball that hops across the sheet, seen from above,
 * and comes to rest before fading. It never takes touches, so play goes on underneath.
 */
export function CrumpleToss({ toss, onDone }: { toss: Toss; onDone: (id: number) => void }) {
  const root = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const shadow = useRef<HTMLDivElement>(null);
  const drawings = useRef<SVGGElement[]>([]);
  const puff = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const start = performance.now();
    let previous = start;
    let state = tossStart(toss.plan);
    let frame = 0;
    let hits = 0;
    let impact = { x: toss.plan.x, y: toss.plan.y };
    const step = (now: number) => {
      const ms = now - start;
      state = tossStep(toss.plan, state, now - previous);
      previous = now;
      const s = tossView(toss.plan, state);
      const crumple = Math.min(ms / TOSS_CRUMPLE_MS, 1);
      const scale = (DRAG_SCALE + (BALL_SCALE - DRAG_SCALE) * crumple) * s.scale;
      if (root.current) {
        root.current.style.transform = `translate(${s.x - toss.plan.x}px, ${s.y - toss.plan.y}px)`;
        root.current.style.opacity = String(s.opacity);
      }
      if (body.current) body.current.style.transform = `translateY(${-s.z}px) scale(${scale * s.scaleX}, ${scale * s.scaleY}) rotate(${s.turn}deg)`;
      if (shadow.current) {
        shadow.current.style.transform = `translateY(4px) scale(${BALL_SCALE * s.shadowScale})`;
        // The root already applies the shared final fade to all layers.
        shadow.current.style.opacity = String(crumple * (0.5 - 0.3 * s.lift));
      }
      drawings.current.forEach((drawing, i) => { drawing.style.display = i === s.shape ? "" : "none"; });
      if (state.hits !== hits) {
        hits = state.hits;
        impact = { x: s.x, y: s.y };
      }
      if (puff.current) {
        const age = (state.ms - state.hitMs) / TOSS_PUFF_MS;
        puff.current.style.opacity = age >= 0 && age < 1 ? String((1 - age) * 0.4) : "0";
        puff.current.style.transform = `translate(${impact.x - s.x}px, ${impact.y - s.y + 4}px) scale(${0.3 + Math.min(age, 1) * 0.65})`;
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
      <svg ref={puff} data-testid="toss-puff" viewBox="0 0 48 48" className="absolute inset-0 h-full w-full" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" style={{ opacity: 0 }}>
        <path d="M9 29 Q5 23 10 18 M15 11 Q24 6 32 11 M39 17 Q44 24 39 30 M32 37 Q23 42 15 37" />
        <path d="M6 12 L3 9 M38 9 L41 6 M44 35 L47 37 M8 39 L5 42" />
      </svg>
      <div ref={body} className="relative h-full w-full" style={{ transform: `scale(${DRAG_SCALE})` }}>
        <div className="absolute inset-0 flex items-center justify-center bg-card font-hand text-4xl"
          style={{ borderRadius: 12, animation: `toss-paper ${TOSS_CRUMPLE_MS}ms both` }}>
          <SketchFrame seed="ghost" round={16} />
          <DigitGlyph d={toss.digit} />
        </div>
        <svg viewBox="0 0 48 48" className="absolute inset-0 h-full w-full" fill="none" stroke="currentColor" strokeWidth="2.4"
          strokeLinecap="round" strokeLinejoin="round" style={{ animation: `toss-ball ${TOSS_CRUMPLE_MS}ms both` }}>
          {BALLS.map((drawing, i) => (
            <g key={drawing.outline} data-toss-shape={i} ref={(el) => { if (el) drawings.current[i] = el; }} style={{ display: i === 0 ? undefined : "none" }}>
              <path d={drawing.outline} fill="var(--card)" />
              <path d={drawing.folds} strokeWidth="1.6" opacity="0.7" />
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}
