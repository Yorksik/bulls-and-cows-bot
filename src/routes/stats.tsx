import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Screen, useT } from "@/components/AppShell";
import { SketchBox } from "@/components/sketch/Sketch";
import { chartAxisRange, chartYAxisValues, computeStats } from "@/lib/game";
import { useAppState } from "@/lib/store";
import { rng, wobblyLine } from "@/lib/sketch";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/stats")({
  head: () => ({
    meta: [
      { title: "Статистика — Быки и Коровы" },
      { name: "description", content: "Твои победы, средний ход и диаграмма партий." },
      { property: "og:title", content: "Статистика — Быки и Коровы" },
      { property: "og:description", content: "Твои победы и рекорды." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Stats,
});

const BASE_SIZE = 48;

function guessSize(text: string) {
  if (text.length <= 3) return BASE_SIZE;
  if (text.length === 4) return 40;
  if (text.length === 5) return 32;
  return 26;
}

function Card({
  seed,
  label,
  value,
  tone,
}: {
  seed: string;
  label: string;
  value: string | number;
  tone?: "bull" | "cow";
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const probeRef = useRef<HTMLSpanElement>(null);
  const text = String(value);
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
          className={cn(
            "font-hand font-bold leading-none",
            tone === "bull" && "text-bull",
            tone === "cow" && "text-cow",
          )}
          style={{ fontSize: size }}
        >
          {text}
        </div>
        <div className="mt-2 font-hand text-base leading-[1.05] opacity-75">{label}</div>
      </div>
    </SketchBox>
  );
}

function Chart({ histogram }: { histogram: Record<number, number> }) {
  const t = useT();
  const [selected, setSelected] = useState<{ move: number; id: number } | null>(null);
  const tapId = useRef(0);
  const max = Math.max(...Object.values(histogram));
  const yValues = chartYAxisValues(histogram);
  const { from, to } = chartAxisRange(histogram);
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

  const showValue = (move: number) => {
    tapId.current += 1;
    setSelected({ move, id: tapId.current });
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
        <pattern id="bar-h" patternUnits="userSpaceOnUse" width="5" height="5" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="5" stroke="currentColor" strokeWidth="1" />
        </pattern>
        <pattern id="bar-cross" patternUnits="userSpaceOnUse" width="5" height="5" patternTransform="rotate(-45)">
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

      {cols.map((c, i) => {
        const v = histogram[c] ?? 0;
        const h = (v / max) * (H - top);
        const x = left + i * colW + colW * 0.25;
        const w = colW * 0.5;
        const center = x + w / 2;
        const isSelected = selected?.move === c;
        return (
          <g
            key={c}
            role={v > 0 ? "button" : undefined}
            tabIndex={v > 0 ? 0 : undefined}
            aria-label={v > 0 ? `${c}: ${v}` : undefined}
            className={v > 0 ? "cursor-pointer outline-none" : undefined}
            onClick={v > 0 ? () => showValue(c) : undefined}
            onKeyDown={
              v > 0
                ? (event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      showValue(c);
                    }
                  }
                : undefined
            }
          >
            {v > 0 && (
              <g style={{ transformOrigin: `0 ${H}px`, animation: `row-in 0.5s ease-out ${i * 0.06}s both` }}>
                <rect x={x} y={H - h} width={w} height={h} fill="url(#bar-h)" stroke="none" />
                <rect x={x} y={H - h} width={w} height={h} fill="url(#bar-cross)" stroke="none" opacity={0.55} />
                <path
                  d={`${wobblyLine(x, H, x, H - h, r, 0.8)} ${wobblyLine(x, H - h, x + w, H - h, r, 0.8)} ${wobblyLine(x + w, H - h, x + w, H, r, 0.8)}`}
                  strokeWidth={isSelected ? 2.4 : 1.6}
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
            <text x={center} y={H + 18} fontSize="13" fill="currentColor" stroke="none" textAnchor="middle" className="font-hand" opacity={0.75}>
              {c}
            </text>
            {v > 0 && <rect x={left + i * colW} y={top} width={colW} height={H - top} fill="transparent" stroke="none" />}
          </g>
        );
      })}
      <text x={W - right} y={H + 31} fontSize="13" fill="currentColor" stroke="none" textAnchor="end" className="font-hand" opacity={0.7}>
        {t("chartMoves")} →
      </text>
    </svg>
  );
}

function Stats() {
  const t = useT();
  const { history, lang } = useAppState();
  const s = useMemo(() => computeStats(history), [history]);
  const dash = "—";
  const locale = { ru: "ru-RU", en: "en-US", nl: "nl-NL", fr: "fr-FR" }[lang];
  const average = s.avg === null ? dash : s.avg.toLocaleString(locale, { minimumFractionDigits: 3, maximumFractionDigits: 3 });
  return (
    <Screen header={<h1 className="flex h-11 min-w-0 items-center justify-center truncate font-hand text-2xl font-bold leading-none">{t("navStats")}</h1>}>
      <div className="shrink-0 text-center" aria-hidden>
        <svg viewBox="0 0 180 10" className="mx-auto mt-1 h-2.5 w-44" fill="none" stroke="currentColor" aria-hidden>
          <path d={wobblyLine(4, 5, 176, 5, rng("stats-title"), 0.8)} strokeWidth={1.8} strokeLinecap="round" />
        </svg>
      </div>
      <div className="mt-2 flex flex-col gap-3 pb-4">
        <div className="grid grid-cols-3 gap-2.5">
          <Card seed="s-total" label={t("totalGames")} value={s.total} />
          <Card seed="s-wins" label={t("wins")} value={s.wins} tone="bull" />
          <Card seed="s-gu" label={t("gaveUp")} value={s.gaveUp} tone="cow" />
          <Card seed="s-avg" label={t("avg")} value={average} />
          <Card seed="s-sh" label={t("shortest")} value={s.shortest ?? dash} />
          <Card seed="s-lo" label={t("longest")} value={s.longest ?? dash} />
        </div>
        {s.wins > 0 ? (
          <SketchBox seed="s-chart" paper className="mt-1 px-3 py-3">
            <div className="mb-1 text-center font-hand text-2xl font-bold leading-none">{t("chartTitle")}</div>
            <Chart histogram={s.histogram} />
          </SketchBox>
        ) : (
          <SketchBox seed="s-empty" className="mt-1 px-4 py-8">
            <p className="text-center font-hand text-2xl opacity-80">{t("playFirst")}</p>
          </SketchBox>
        )}
        <p className="text-center font-hand text-base leading-tight opacity-65">{t("statsNote")}</p>
      </div>
    </Screen>
  );
}
