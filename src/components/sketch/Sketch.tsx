import { forwardRef, useMemo, type CSSProperties, type HTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { wobblyCircle, wobblyRect } from "@/lib/sketch";

type Variant = "solid" | "dashed" | "soft";

export function SketchSheet() {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
    <span className="absolute inset-y-0 left-2.5 right-0 bg-card" />
    <svg viewBox="0 0 14 600" preserveAspectRatio="none" className="absolute inset-y-0 left-0 h-full w-3.5 overflow-hidden">
      <path d="M210,0 L9,0 L5,19 L10,31 L4,48 L8,65 L3,81 L9,101 L5,117 L10,139 L4,158 L8,181 L3,202 L9,223 L5,249 L10,268 L4,291 L8,318 L3,340 L9,362 L5,389 L10,409 L4,432 L8,455 L3,481 L9,505 L5,529 L10,552 L4,576 L8,600 L210,600 Z" className="fill-card" stroke="none" />
      <path d="M210,0 L9,0 L5,19 L10,31 L4,48 L8,65 L3,81 L9,101 L5,117 L10,139 L4,158 L8,181 L3,202 L9,223 L5,249 L10,268 L4,291 L8,318 L3,340 L9,362 L5,389 L10,409 L4,432 L8,455 L3,481 L9,505 L5,529 L10,552 L4,576 L8,600 L210,600" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-y-0 left-2.5 h-full w-full" fill="none" stroke="currentColor">
      <path d="M0,0.2 L110,0.3 M0,99.8 L110,99.7" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
    </svg>
    </span>
  );
}

export function SketchFrame({
  seed,
  variant = "solid",
  double = true,
  round = 10,
  className,
  animate,
  delay,
}: {
  seed: string;
  variant?: Variant | undefined;
  double?: boolean;
  round?: number | undefined;
  className?: string;
  animate?: boolean;
  /** ms before the pen starts, so neighbouring outlines are not drawn in unison */
  delay?: number | undefined;
}) {
  const p1 = useMemo(() => wobblyRect(seed, 3, 1.3, round), [seed, round]);
  const p2 = useMemo(() => wobblyRect(seed + "b", 4, 1.6, round), [seed, round]);
  return (
    <svg
      aria-hidden
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className={cn("pointer-events-none absolute inset-0 h-full w-full overflow-visible", animate && variant !== "dashed" && "draw-in", className)}
      style={animate && delay ? ({ "--draw-delay": `${delay}ms` } as CSSProperties) : undefined}
    >
      <path
        d={p1}
        pathLength={1}
        fill="none"
        stroke="currentColor"
        strokeWidth={variant === "soft" ? 1.2 : 2}
        strokeDasharray={variant === "dashed" ? "0.03 0.025" : undefined}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        opacity={variant === "soft" ? 0.45 : 1}
      />
      {double && variant !== "dashed" && (
        <path
          d={p2}
          pathLength={1}
          fill="none"
          stroke="currentColor"
          strokeWidth={1}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          opacity={0.55}
        />
      )}
    </svg>
  );
}

export function SketchRing({ seed, className, double = true, animate }: { seed: string; className?: string; double?: boolean; animate?: boolean }) {
  const p1 = useMemo(() => wobblyCircle(seed, 44), [seed]);
  const p2 = useMemo(() => wobblyCircle(seed + "b", 41, 2.5), [seed]);
  return (
    <svg aria-hidden viewBox="0 0 100 100" className={cn("pointer-events-none absolute inset-0 h-full w-full overflow-visible", animate && "draw-in", className)}>
      <path d={p1} pathLength={1} fill="none" stroke="currentColor" strokeWidth={2} vectorEffect="non-scaling-stroke" strokeLinecap="round" />
      {double && (
        <path d={p2} fill="none" stroke="currentColor" strokeWidth={1} opacity={0.5} vectorEffect="non-scaling-stroke" />
      )}
    </svg>
  );
}

type BoxProps = HTMLAttributes<HTMLDivElement> & {
  seed: string;
  variant?: Variant | undefined;
  hatched?: boolean | undefined;
  paper?: boolean | undefined;
  round?: number | undefined;
  children?: ReactNode;
};

export const SketchBox = forwardRef<HTMLDivElement, BoxProps>(function SketchBox(
  { seed, variant, hatched, paper, round, className, children, ...rest },
  ref,
) {
  const ink = useMemo(() => wobblyRect(seed, 3, 1.3, round), [seed, round]);
  return (
    <div ref={ref} className={cn("relative", className)} {...rest}>
      {paper && (
        <svg
          aria-hidden
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <path d={ink} className="fill-paper" stroke="none" />
        </svg>
      )}
      {hatched && <div aria-hidden className="hatch-light absolute inset-[5px] rounded-lg" />}
      <SketchFrame seed={seed} variant={variant} round={round} />
      <div className="relative">{children}</div>
    </div>
  );
});

/** A small, stable per-button pause (0–200 ms) so a screen's buttons are drawn one after another. */
function drawDelay(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) % 5;
  return h * 50;
}

export function SketchButton({
  seed,
  className,
  children,
  hatched,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { seed: string; hatched?: boolean }) {
  return (
    <button
      type="button"
      className={cn(
        "relative inline-flex items-center justify-center gap-2 px-4 py-2 font-hand text-xl text-ink transition-transform active:scale-95 disabled:opacity-40",
        className,
      )}
      {...rest}
    >
      {hatched && <span aria-hidden className="hatch-light absolute inset-[5px] rounded-lg" />}
      {/* the outline is drawn with the pen when the button appears */}
      <SketchFrame seed={seed} animate delay={drawDelay(seed)} />
      <span className="relative inline-flex items-center gap-2">{children}</span>
    </button>
  );
}
