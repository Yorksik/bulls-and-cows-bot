import { SketchFrame } from "@/components/sketch/Sketch";
import { DigitGlyph } from "./DigitGlyph";
import { DRAG_SCALE, TOSS_MS } from "./digit-drag";

export type Toss = { id: number; digit: string; x: number; y: number; size: number; flight: number };

/** A digit thrown out of its cell: the card crumples into a paper ball and flies off the nearer side of the screen. */
export function CrumpleToss({ toss }: { toss: Toss }) {
  return (
    <div key={toss.id} aria-hidden data-testid="digit-toss" className="toss pointer-events-none fixed z-50 text-ink"
      style={{
        left: toss.x - toss.size / 2, top: toss.y - toss.size / 2, width: toss.size, height: toss.size,
        ["--toss-x" as string]: `${toss.flight}px`,
        ["--toss-scale" as string]: String(DRAG_SCALE),
        animation: `toss-across ${TOSS_MS}ms linear both`,
      }}>
      <div className="relative h-full w-full" style={{ animation: `toss-crumple ${TOSS_MS}ms both` }}>
        <div className="absolute inset-0 flex items-center justify-center bg-card font-hand text-4xl"
          style={{ borderRadius: 12, animation: `toss-paper ${TOSS_MS}ms both` }}>
          <SketchFrame seed="ghost" round={16} />
          <DigitGlyph d={toss.digit} />
        </div>
        <svg viewBox="0 0 48 48" className="absolute inset-0 h-full w-full" fill="none" stroke="currentColor" strokeWidth="2.4"
          strokeLinecap="round" strokeLinejoin="round" style={{ animation: `toss-ball ${TOSS_MS}ms both` }}>
          <path d="M14 6 L26 3 L37 8 L44 19 L42 32 L33 43 L20 45 L8 38 L4 25 L7 13 Z" fill="var(--card)" />
          <path d="M14 6 L20 18 L7 13 M20 18 L33 14 L37 8 M33 14 L44 19 M20 18 L17 31 L4 25 M17 31 L29 29 L33 14 M29 29 L42 32 M29 29 L20 45 M17 31 L8 38" strokeWidth="1.6" opacity="0.7" />
        </svg>
      </div>
    </div>
  );
}
