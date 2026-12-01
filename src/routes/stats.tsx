import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { Screen, useT } from "@/components/AppShell";
import { SketchBox } from "@/components/sketch/Sketch";
import { computeStats } from "@/lib/game";
import { useAppState } from "@/lib/store";
import { rng, wobblyLine } from "@/lib/sketch";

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

function Card({ seed, label, value, big }: { seed: string; label: string; value: string | number; big?: boolean }) {
  return (
    <SketchBox seed={seed} className="px-4 py-3">
      <div className="text-sm opacity-75">{label}</div>
      <div className={"font-hand font-bold " + (big ? "text-5xl" : "text-4xl")}>{value}</div>
    </SketchBox>
  );
}

function Chart({ histogram }: { histogram: Record<number, number> }) {
  const keys = Object.keys(histogram).map(Number);
  const max = Math.max(...Object.values(histogram));
  const from = Math.min(...keys);
  const to = Math.max(...keys);
  const cols = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const W = 300;
  const H = 160;
  const bw = (W - 30) / cols.length;
  const r = rng("chart");
  return (
    <svg viewBox={`0 0 ${W} ${H + 24}`} className="w-full" fill="none" stroke="currentColor" strokeLinecap="round">
      <defs>
        <pattern id="bar-h" patternUnits="userSpaceOnUse" width="5" height="5" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="5" stroke="currentColor" strokeWidth="1.2" />
        </pattern>
      </defs>
      <path d={wobblyLine(22, H, W - 4, H, r, 1)} strokeWidth={1.8} />
      <path d={wobblyLine(22, 6, 22, H, r, 1)} strokeWidth={1.8} />
      {[...Array(max)].map((_, i) => (
        <text key={i} x={14} y={H - ((i + 1) / max) * (H - 14) + 4} fontSize="11" fill="currentColor" stroke="none" textAnchor="end" className="font-hand">
          {i + 1}
        </text>
      ))}
      {cols.map((c, i) => {
        const v = histogram[c] ?? 0;
        const h = (v / max) * (H - 14);
        const x = 26 + i * bw + bw * 0.15;
        const w = bw * 0.7;
        return (
          <g key={c}>
            {v > 0 && (
              <g style={{ transformOrigin: `0 ${H}px`, animation: `row-in 0.5s ease-out ${i * 0.06}s both` }}>
                <rect x={x} y={H - h} width={w} height={h} fill="url(#bar-h)" stroke="none" />
                <path d={`${wobblyLine(x, H, x, H - h, r, 0.8)} ${wobblyLine(x, H - h, x + w, H - h, r, 0.8)} ${wobblyLine(x + w, H - h, x + w, H, r, 0.8)}`} strokeWidth={1.6} />
              </g>
            )}
            <text x={x + w / 2} y={H + 16} fontSize="12" fill="currentColor" stroke="none" textAnchor="middle" className="font-hand">
              {c}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function Stats() {
  const t = useT();
  const { history } = useAppState();
  const s = useMemo(() => computeStats(history), [history]);
  const dash = "—";
  return (
    <Screen>
      <h1 className="shrink-0 text-center font-hand text-4xl font-bold leading-none">{t("navStats")}</h1>
      <div className="mt-2 flex flex-col gap-3 pb-4">
        <Card seed="s-total" label={t("totalGames")} value={s.total} big />
        <div className="grid grid-cols-2 gap-3">
          <Card seed="s-wins" label={t("wins")} value={s.wins} />
          <Card seed="s-gu" label={t("gaveUp")} value={s.gaveUp} />
        </div>
        <Card seed="s-avg" label={t("avg")} value={s.avg ?? dash} />
        <div className="grid grid-cols-2 gap-3">
          <Card seed="s-sh" label={t("shortest")} value={s.shortest ?? dash} />
          <Card seed="s-lo" label={t("longest")} value={s.longest ?? dash} />
        </div>
        <p className="text-center text-sm opacity-70">{t("statsNote")}</p>
        {s.wins > 0 ? (
          <SketchBox seed="s-chart" className="px-3 py-3">
            <div className="mb-1 font-hand text-xl">{t("chartTitle")}</div>
            <Chart histogram={s.histogram} />
          </SketchBox>
        ) : (
          <p className="text-center font-hand text-2xl opacity-80">{t("playFirst")}</p>
        )}
      </div>
    </Screen>
  );
}
