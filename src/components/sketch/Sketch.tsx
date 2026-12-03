import { forwardRef, useMemo, type HTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { wobblyCircle, wobblyRect } from "@/lib/sketch";

type Variant = "solid" | "dashed" | "soft";

export function SketchFrame({
  seed,
  variant = "solid",
  double = true,
  round = 10,
  className,
  animate,
}: {
  seed: string;
  variant?: Variant | undefined;
  double?: boolean;
  round?: number | undefined;
  className?: string;
  animate?: boolean;
}) {
  const p1 = useMemo(() => wobblyRect(seed, 3, 1.3, round), [seed, round]);
  const p2 = useMemo(() => wobblyRect(seed + "b", 4, 1.6, round), [seed, round]);
  return (
    <svg
      aria-hidden
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className={cn("pointer-events-none absolute inset-0 h-full w-full overflow-visible", animate && "draw-in", className)}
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

export function SketchRing({ seed, className, double = true }: { seed: string; className?: string; double?: boolean }) {
  const p1 = useMemo(() => wobblyCircle(seed, 44), [seed]);
  const p2 = useMemo(() => wobblyCircle(seed + "b", 41, 2.5), [seed]);
  return (
    <svg aria-hidden viewBox="0 0 100 100" className={cn("pointer-events-none absolute inset-0 h-full w-full overflow-visible", className)}>
      <path d={p1} fill="none" stroke="currentColor" strokeWidth={2} vectorEffect="non-scaling-stroke" strokeLinecap="round" />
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
      <SketchFrame seed={seed} />
      <span className="relative inline-flex items-center gap-2">{children}</span>
    </button>
  );
}
