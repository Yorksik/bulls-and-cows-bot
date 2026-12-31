import { useMemo, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { rng, wobblyLine } from "@/lib/sketch";

/**
 * Crosses the content out by hand: the pen goes over it left to right, then once more
 * a little lower. With reduced motion the finished strokes are shown at once.
 */
export function PenStrike({ seed, className, children }: { seed: string; className?: string; children: ReactNode }) {
  const strokes = useMemo(() => {
    const r = rng(seed);
    return [wobblyLine(3, 60, 97, 42, r, 3), wobblyLine(5, 68, 95, 52, r, 3)];
  }, [seed]);
  return (
    <span data-testid="pen-strike" className={cn("relative inline-block", className)}>
      <span className="relative">{children}</span>
      <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="pen-strike pointer-events-none absolute inset-0 h-full w-full overflow-visible">
        {strokes.map((d, i) => (
          <path key={i} d={d} pathLength={1} fill="none" stroke="var(--pen-red)" strokeWidth={i === 0 ? 2.2 : 1.6} strokeLinecap="round" vectorEffect="non-scaling-stroke" opacity={0.9} style={{ animationDelay: `${450 + i * 380}ms` }} />
        ))}
      </svg>
    </span>
  );
}
