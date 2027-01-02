import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { Screen, useT } from "@/components/AppShell";
import { SketchBox } from "@/components/sketch/Sketch";
import { computeStats } from "@/lib/game";
import { useAppState } from "@/lib/store";
import { rng, wobblyLine } from "@/lib/sketch";
import { Card, Chart } from "@/components/stats/Statistics";
import { FriendStats } from "@/components/stats/FriendStats";
import { isNewRecord } from "@/components/stats/new-record";

export const Route = createFileRoute("/stats")({
  validateSearch: (search: Record<string, unknown>): { friend?: string } => ({ ...(typeof search["friend"] === "string" ? { friend: search["friend"] } : {}) }),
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
  component: StatisticsPage,
});

function StatisticsPage() {
  const { friend } = Route.useSearch();
  return friend ? <FriendStats friendId={friend} /> : <Stats />;
}

function Stats() {
  const t = useT();
  const { history, lang } = useAppState();
  const s = useMemo(() => computeStats(history), [history]);
  const dash = "—";
  const locale = { ru: "ru-RU", en: "en-US", nl: "nl-NL", fr: "fr-FR" }[lang];
  const average = s.avg === null ? dash : s.avg.toLocaleString(locale, { minimumFractionDigits: 3, maximumFractionDigits: 3 });
  return (
    <Screen header={<h1 className="write-in flex h-11 min-w-0 items-center justify-center truncate font-hand text-2xl font-bold leading-none">{t("navStats")}</h1>}>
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
          <Card seed="s-avg" label={t("avg")} value={average} numericValue={s.avg} locale={locale} />
          <Card seed="s-sh" label={t("shortest")} value={s.shortest ?? dash} record={isNewRecord(history)} />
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
