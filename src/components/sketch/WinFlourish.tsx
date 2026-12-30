import { useMemo, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { rng, wobblyLoops } from "@/lib/sketch";

const COLORS = ["var(--pen-red)", "var(--pen-blue)", "var(--bull)", "var(--cow)"];
// pen doodles in a 20x20 box: a star, a curl of paper streamer, a short dash
const SHAPES = [
  "M10 2 L12.4 7.7 L18.4 8.3 L13.9 12.3 L15.3 18 L10 15 L4.8 18.1 L6.1 12.2 L1.6 8.2 L7.5 7.6 Z",
  "M3 11 Q6 4 10 10 T17 9",
  "M5 14 L15 6",
];
const PIECES = 16;

/**
 * Victory flourish: the pen goes round the content several times, then drawn stars and
 * confetti fly out from it. With reduced motion only the finished circling is shown.
 */
export function WinFlourish({ seed, className, children }: { seed: string; className?: string; children: ReactNode }) {
  const loops = useMemo(() => wobblyLoops(seed), [seed]);
  const pieces = useMemo(() => {
    const r = rng(seed + "burst");
    return Array.from({ length: PIECES }, (_, i) => {
      const angle = ((i + r() * 0.7) / PIECES) * Math.PI * 2;
      const dist = 70 + r() * 70;
      return {
        shape: SHAPES[i % 2 === 0 ? 0 : 1 + (i % 4 === 1 ? 0 : 1)] ?? "",
        color: COLORS[i % COLORS.length] ?? "currentColor",
        size: 14 + Math.round(r() * 10),
        style: {
          "--dx": `${Math.round(Math.cos(angle) * dist)}px`,
          "--dy": `${Math.round(Math.sin(angle) * dist * 0.8)}px`,
          "--rot": `${Math.round((r() - 0.5) * 420)}deg`,
          "--delay": `${Math.round(650 + r() * 260)}ms`,
        } as CSSProperties,
      };
    });
  }, [seed]);

  return (
    <span className={cn("relative inline-block px-8 py-3", className)}>
      <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="win-loops pointer-events-none absolute inset-0 h-full w-full overflow-visible">
        <path d={loops} pathLength={1} fill="none" stroke="var(--pen-red)" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" opacity={0.85} />
      </svg>
      <span className="relative">{children}</span>
      {pieces.map((p, i) => (
        <svg key={i} aria-hidden data-win-piece viewBox="0 0 20 20" width={p.size} height={p.size} className="win-piece pointer-events-none" style={{ ...p.style, color: p.color }}>
          <path d={p.shape} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      ))}
    </span>
  );
}
