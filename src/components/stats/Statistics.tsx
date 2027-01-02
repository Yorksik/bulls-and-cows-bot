import { useEffect, useRef, useState, useId } from "react";
import { useT } from "@/components/AppShell";
import { SketchBox } from "@/components/sketch/Sketch";
import { chartAxisRange, chartYAxisValues } from "@/lib/game";
import { mergeHistograms } from "@/lib/friend-statistics";
import { rng, wobblyLine, wobblyLoops } from "@/lib/sketch";
import { cn } from "@/lib/utils";

const BASE_SIZE = 48;

function guessSize(text: string) {
  if (text.length <= 3) return BASE_SIZE;
  if (text.length === 4) return 40;
  if (text.length === 5) return 32;
  return 26;
}

export function Card({
  seed,
  label,
  value,
  tone,
  numericValue,
  locale,
  record = false,
}: {
  seed: string;
  label: string;
  value: string | number;
  tone?: "bull" | "cow";
  numericValue?: number | null;
  locale?: string;
  record?: boolean;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const probeRef = useRef<HTMLSpanElement>(null);
  const text = String(value);
  const target = numericValue ?? (typeof value === "number" ? value : null);
  const [count, setCount] = useState<number | null>(null);
  const [counting, setCounting] = useState(false);
  useEffect(() => {
    if (target === null || !Number.isFinite(target) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setCount(null); setCounting(false); return;
    }
    const start = performance.now();
    let frame = 0;
    setCount(0); setCounting(true);
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / 800);
      setCount(target * (1 - (1 - progress) ** 3));
      if (progress < 1) frame = requestAnimationFrame(tick);
      else setCounting(false);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  const displayed = count === null || !counting ? text : numericValue != null
    ? count.toLocaleString(locale, { minimumFractionDigits: 3, maximumFractionDigits: 3 })
    : String(Math.floor(count));
  const [size, setSize] = useState(() => guessSize(text));

  useEffect(() => {
    const box = boxRef.current;
    const probe = probeRef.current;
    if (!box || !probe) return;
    let alive = true;
    const fit = () => {
      if (!alive) return;
      const avail = box.clientWidth - 20;
      const w = probe.scrollWidth;
      if (avail <= 0 || w <= 0) return;
      setSize(w > avail ? Math.max(15, Math.floor((BASE_SIZE * avail) / w)) : BASE_SIZE);
    };
    setSize(guessSize(text));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(box);
    document.fonts?.ready.then(fit).catch(() => {});
    return () => {
      alive = false;
      ro.disconnect();
    };
  }, [text]);

  return (
    <SketchBox
      ref={boxRef}
      seed={seed}
      data-testid={seed}
      className="flex min-h-[92px] items-center justify-center px-1.5 py-2 text-center"
    >
      <div>
        <span
          ref={probeRef}
          aria-hidden
          style={{ fontSize: BASE_SIZE }}
          className="pointer-events-none absolute left-0 top-0 whitespace-nowrap font-hand font-bold leading-none opacity-0"
        >
          {text}
        </span>
        <div
          data-testid="stat-value"
          data-counting={counting ? "true" : "false"}
          role="img"
          aria-label={text}
          className={cn(
            "font-hand font-bold leading-none",
            tone === "bull" && "text-bull",
            tone === "cow" && "text-cow",
          )}
          style={{ fontSize: size }}
        >
          <span className="relative inline-block px-2">
            <span aria-hidden>{displayed}</span>
            {record && <svg aria-hidden data-testid="record-circle" viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute -inset-x-1 -inset-y-2 h-[calc(100%+1rem)] w-[calc(100%+0.5rem)] overflow-visible">
              <path className="record-circle" d={wobblyLoops(seed + "-record", 1)} pathLength="1" fill="none" stroke="var(--pen-red)" strokeWidth="1.8" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
            </svg>}
          </span>
        </div>
        <div className="mt-2 font-hand text-base leading-[1.05] opacity-75">{label}</div>
      </div>
    </SketchBox>
  );
}

export function Chart({ histogram, comparison, labels }: { histogram: Record<number, number>; comparison?: Record<number, number>; labels?: [string, string] }) {
  const t = useT();
  const patternId = useId().replace(/:/g, "");
  const [selected, setSelected] = useState<{ move: number; series: number; id: number } | null>(null);
  const tapId = useRef(0);
  const combined = mergeHistograms(histogram, comparison ?? {});
  const max = Math.max(1, ...Object.values(histogram), ...Object.values(comparison ?? {}));
  const yValues = chartYAxisValues({ ...Object.fromEntries(Object.values(histogram).map((v, i) => [i, v])), ...Object.fromEntries(Object.values(comparison ?? {}).map((v, i) => [i + Object.keys(histogram).length, v])) });
  const { from, to } = chartAxisRange(combined);
  const cols = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const W = 320;
  const H = 184;
  const left = 34;
  const right = 12;
  const top = 28;
  const plotW = W - left - right;
  const colW = plotW / cols.length;
  const r = rng("chart");

  useEffect(() => {
    if (!selected) return;
    const timer = window.setTimeout(() => setSelected(null), 1800);
    return () => window.clearTimeout(timer);
  }, [selected]);

  const showValue = (move: number, series: number) => {
    tapId.current += 1;
    setSelected({ move, series, id: tapId.current });
  };

  return (
    <svg
      viewBox={`0 0 ${W} ${H + 34}`}
      className="w-full overflow-visible"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      aria-label={t("chartTitle")}
    >
      <defs>
        {[0, 1].map((series) => <pattern key={series} id={`${patternId}-pair-${series}`} patternUnits="userSpaceOnUse" width="5" height="5" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="5" stroke={series === 0 ? "var(--bull)" : "var(--cow)"} strokeWidth="1" />
        </pattern>)}
        <pattern id={`${patternId}-bar-h`} patternUnits="userSpaceOnUse" width="5" height="5" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="5" stroke="currentColor" strokeWidth="1" />
        </pattern>
        <pattern id={`${patternId}-bar-cross`} patternUnits="userSpaceOnUse" width="5" height="5" patternTransform="rotate(-45)">
          <line x1="0" y1="0" x2="0" y2="5" stroke="currentColor" strokeWidth="0.8" />
        </pattern>
      </defs>

      <text x={left + 3} y={14} fontSize="13" fill="currentColor" stroke="none" className="font-hand" opacity={0.7}>
        {t("chartGames")}
      </text>
      {yValues.map((value) => {
        const y = H - (value / max) * (H - top);
        return (
          <g key={value}>
            <path d={wobblyLine(left, y, W - right, y, r, 0.45)} strokeWidth={0.8} strokeDasharray="3 5" opacity={0.2} />
            <text x={left - 9} y={y + 4} fontSize="12" fill="currentColor" stroke="none" textAnchor="end" className="font-hand">
              {value}
            </text>
          </g>
        );
      })}
      <text x={left - 9} y={H + 4} fontSize="12" fill="currentColor" stroke="none" textAnchor="end" className="font-hand">
        0
      </text>
      <path d={wobblyLine(left, H, W - right, H, r, 0.8)} strokeWidth={1.8} />
      <path d={wobblyLine(left, top - 8, left, H, r, 0.8)} strokeWidth={1.8} />
      <path d={`M ${left - 4} ${top - 2} L ${left} ${top - 9} L ${left + 4} ${top - 2}`} strokeWidth={1.5} />
      <path d={`M ${W - right - 7} ${H - 4} L ${W - right} ${H} L ${W - right - 7} ${H + 4}`} strokeWidth={1.5} />

      {cols.flatMap((c, i) => (comparison ? [histogram, comparison] : [histogram]).map((values, series) => {
        const v = values[c] ?? 0;
        const h = (v / max) * (H - top);
        const x = left + i * colW + colW * (comparison ? 0.12 + series * 0.4 : 0.25);
        const w = colW * (comparison ? 0.36 : 0.5);
        const center = x + w / 2;
        const isSelected = selected?.move === c && selected.series === series;
        return (
          <g
            key={`${c}-${series}`}
            role={v > 0 ? "button" : undefined}
            tabIndex={v > 0 ? 0 : undefined}
            aria-label={v > 0 ? `${labels ? labels[series] + ": " : ""}${c}: ${v}` : undefined}
            style={comparison ? { color: series === 0 ? "var(--bull)" : "var(--cow)" } : undefined}
            className={v > 0 ? "cursor-pointer outline-none" : undefined}
            onClick={v > 0 ? () => showValue(c, series) : undefined}
            onKeyDown={
              v > 0
                ? (event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      showValue(c, series);
                    }
                  }
                : undefined
            }
          >
            {v > 0 && (
              <g data-testid="chart-bar">
                {/* the pen hatches the column from the bottom up, then goes over it a second time */}
                <rect className="bar-fill" style={{ animationDelay: `${i * 0.09}s` }} x={x} y={H - h} width={w} height={h} fill={`url(#${patternId}-${comparison ? `pair-${series}` : "bar-h"})`} stroke="none" />
                <rect className="bar-fill" style={{ animationDelay: `${i * 0.09 + 0.25}s` }} x={x} y={H - h} width={w} height={h} fill={`url(#${patternId}-${comparison ? `pair-${series}` : "bar-cross"})`} stroke="none" opacity={0.55} />
                <path
                  d={`${wobblyLine(x, H, x, H - h, r, 0.8)} ${wobblyLine(x, H - h, x + w, H - h, r, 0.8)} ${wobblyLine(x + w, H - h, x + w, H, r, 0.8)}`}
                  stroke={comparison ? (series === 0 ? "var(--bull)" : "var(--cow)") : "currentColor"}
                  strokeWidth={isSelected ? 2.4 : 1.6}
                  pathLength={1}
                  strokeDasharray={1}
                  style={{ animation: `draw-in 0.55s ease-out ${i * 0.09}s both` }}
                />
              </g>
            )}
            {isSelected && v > 0 && (
              <text
                x={center}
                y={Math.max(17, H - h - 9)}
                fontSize="18"
                fontWeight="bold"
                fill="currentColor"
                stroke="var(--paper)"
                strokeWidth={3}
                paintOrder="stroke"
                textAnchor="middle"
                className="font-hand anim-pop"
              >
                {v}
              </text>
            )}
            {series === 0 && <text x={left + (i + 0.5) * colW} y={H + 18} fontSize="13" fill="currentColor" stroke="none" textAnchor="middle" className="font-hand" opacity={0.75}>
              {c}
            </text>}
            {v > 0 && <rect x={comparison ? x : left + i * colW} y={top} width={comparison ? w : colW} height={H - top} fill="transparent" stroke="none" />}
          </g>
        );
      }))}
      <text x={W - right} y={H + 31} fontSize="13" fill="currentColor" stroke="none" textAnchor="end" className="font-hand" opacity={0.7}>
        {t("chartMoves")} →
      </text>
    </svg>
  );
}

