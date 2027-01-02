import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Screen, useT } from "@/components/AppShell";
import { SketchBox, SketchButton } from "@/components/sketch/Sketch";
import { IconFriends } from "@/components/sketch/Icons";
import { useFriends } from "@/hooks/use-friends";
import { getFriendStatistics } from "@/lib/friends.functions";
import { mergeHistograms } from "@/lib/friend-statistics";
import { useAppState } from "@/lib/store";
import { Card, Chart } from "./Statistics";

export function FriendStats({ friendId }: { friendId: string }) {
  const t = useT();
  const { lang } = useAppState();
  const { auth } = useFriends();
  const get = useServerFn(getFriendStatistics);
  const query = useQuery({
    queryKey: ["friend-statistics", auth, friendId], enabled: !!auth,
    queryFn: async () => {
      const result = await get({ data: { auth: auth ?? "", friendId } });
      if ("error" in result) throw new Error(result.error);
      return result;
    },
    refetchInterval: 10000,
  });
  const s = query.data;
  const locale = { ru: "ru-RU", en: "en-US", nl: "nl-NL", fr: "fr-FR" }[lang];
  const average = (value: number | null) => value === null ? "—" : value.toLocaleString(locale, { minimumFractionDigits: 3, maximumFractionDigits: 3 });
  const hasChart = s && Object.keys(mergeHistograms(s.me.histogram, s.friend.histogram)).length > 0;
  return <Screen header={<h1 className="write-in flex h-11 min-w-0 items-center justify-center truncate font-hand text-2xl font-bold leading-none">{t("navStats")}</h1>}>
    <div className="flex flex-col gap-3 pb-4 pt-3">
      <Link to="/friends" search={{}} className="flex min-h-11 items-center justify-center gap-2 font-hand text-xl"><IconFriends size={24} />{t("navFriends")}</Link>
      {!s && !query.isError && auth !== null && <p role="status" className="text-center font-hand text-xl">{t("statsLoading")}</p>}
      {auth === null && <SketchBox seed="pair-telegram" paper className="p-5 text-center font-hand text-xl">{t("friendsTelegramHint")}</SketchBox>}
      {query.isError && <SketchBox seed="pair-error" paper className="p-5 text-center"><p role="alert" className="font-hand text-xl">{t("statsError")}</p><SketchButton seed="pair-retry" className="mt-3 min-h-11" onClick={() => { void query.refetch(); }}>{t("friendsRetry")}</SketchButton></SketchBox>}
      {s && <>
        <h2 className="text-center font-hand text-2xl font-bold">{t("statsWithFriend")} {s.name}</h2>
        <div className="grid grid-cols-3 gap-2.5" data-testid="pair-summary">
          <Card seed="pair-total" label={t("totalGames")} value={s.total} />
          <Card seed="pair-me" label={t("statsYourWins")} value={s.me.wins} tone="bull" />
          <Card seed="pair-friend" label={t("statsFriendWins")} value={s.friend.wins} tone="cow" />
          <Card seed="pair-draw" label={t("statsDraws")} value={s.draws} />
          <Card seed="pair-myavg" label={t("statsYourAverage")} value={average(s.me.avg)} numericValue={s.me.avg} locale={locale} tone="bull" />
          <Card seed="pair-friendavg" label={t("statsFriendAverage")} value={average(s.friend.avg)} numericValue={s.friend.avg} locale={locale} tone="cow" />
        </div>
        {hasChart ? <SketchBox seed="pair-chart" paper className="px-3 py-3">
          <h3 className="text-center font-hand text-2xl font-bold leading-none">{t("chartTitle")}</h3>
          <div className="mt-2 flex flex-wrap justify-center gap-x-5 font-hand text-lg"><span className="text-bull">{t("statsYou")}</span><span className="text-cow">{s.name}</span></div>
          <Chart histogram={s.me.histogram} comparison={s.friend.histogram} labels={[t("statsYou"), s.name]} />
        </SketchBox> : <SketchBox seed="pair-empty" paper className="p-5 text-center font-hand text-xl">{t(s.total ? "statsNoGuessedWins" : "statsPairEmpty")}</SketchBox>}
        {s.total > 0 && <SketchBox seed="pair-records" paper className="p-3">
          <table className="w-full table-fixed font-hand text-lg leading-tight"><thead><tr><th className="w-1/2" /><th className="text-bull">{t("statsYou")}</th><th className="break-words text-cow">{s.name}</th></tr></thead><tbody>
            <tr><th scope="row" className="py-2 text-left font-normal">{t("shortest")}</th><td className="text-center">{s.me.shortest ?? "—"}</td><td className="text-center">{s.friend.shortest ?? "—"}</td></tr>
            <tr><th scope="row" className="py-2 text-left font-normal">{t("longest")}</th><td className="text-center">{s.me.longest ?? "—"}</td><td className="text-center">{s.friend.longest ?? "—"}</td></tr>
            <tr><th scope="row" className="py-2 text-left font-normal">{t("statsGaveUp")}</th><td className="text-center">{s.me.gaveUp}</td><td className="text-center">{s.friend.gaveUp}</td></tr>
          </tbody></table>
        </SketchBox>}
        {!!s.recent.length && <section><h3 className="mb-2 text-center font-hand text-2xl font-bold">{t("statsRecent")}</h3>
          <ul className="flex flex-col gap-2">{s.recent.map((game) => <li key={game.code}><SketchBox seed={`pair-${game.code}`} className="p-3 font-hand text-lg leading-tight">
            <div className="flex flex-wrap justify-between gap-1"><strong className={game.outcome === "win" ? "text-bull" : game.outcome === "loss" ? "text-cow" : ""}>{t(game.outcome === "win" ? "statsWin" : game.outcome === "loss" ? "statsLoss" : "duelDraw")}</strong><time dateTime={game.at}>{new Date(game.at).toLocaleDateString(locale)}</time></div>
            <div className="mt-1 grid grid-cols-2 gap-2"><span>{t("statsYou")}: {game.myMoves} {t("inMoves")}{game.myResult === "gave_up" && ` · ${t("statsGaveUp")}`}</span><span>{s.name}: {game.friendMoves} {t("inMoves")}{game.friendResult === "gave_up" && ` · ${t("statsGaveUp")}`}</span></div>
          </SketchBox></li>)}</ul>
        </section>}
        <p className="text-center font-hand text-base leading-tight opacity-65">{t("statsPairNote")}</p>
      </>}
    </div>
  </Screen>;
}
