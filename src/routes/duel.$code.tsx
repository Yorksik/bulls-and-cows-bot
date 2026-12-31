import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import * as Dialog from "@radix-ui/react-dialog";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState, type ReactNode } from "react";
import { Screen, useT } from "@/components/AppShell";
import { SketchBox, SketchButton, SketchFrame } from "@/components/sketch/Sketch";
import { GameBoard } from "@/components/game/GameBoard";
import { WinFlourish } from "@/components/sketch/WinFlourish";
import { FriendSheet } from "@/components/game/FriendSheet";
import { SecretPicker } from "@/components/game/SecretPicker";
import { DUEL_CODE, type DuelState } from "@/lib/duel";
import { duelAuth } from "@/lib/duel-auth";
import { getDuel, giveUpDuel, guessDuel, joinDuel, rematchDuel, setDuelSecret } from "@/lib/duel.functions";
import { isMiss, markMiss, type Mark } from "@/lib/game";
import { declineChallenge } from "@/lib/friends.functions";
import { haptic, shareLink } from "@/lib/telegram";

export const Route = createFileRoute("/duel/$code")({
  head: () => ({
    meta: [
      { title: "Дуэль — Быки и Коровы" },
      { name: "description", content: "Игра с другом: загадайте друг другу числа и угадывайте одновременно." },
      { property: "og:title", content: "Дуэль — Быки и Коровы" },
      { property: "og:description", content: "Загадайте друг другу числа. Побеждает тот, кому понадобилось меньше ходов." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: DuelPage,
});

function Plain({ children }: { children: ReactNode }) {
  const t = useT();
  return (
    <Screen header={<h1 className="write-in flex h-11 min-w-0 items-center justify-center truncate font-hand text-2xl font-bold leading-none">{t("duel")}</h1>}>
      <div className="flex flex-col gap-4 pb-3 pt-3">{children}</div>
    </Screen>
  );
}

function Invite({ state }: { state: DuelState }) {
  const t = useT();
  const [copied, setCopied] = useState(false);
  const share = async () => {
    const url = state.inviteUrl ?? `${window.location.origin}/duel/${state.code}`;
    if ((await shareLink(url, t("duelInviteText"))) === "copied") setCopied(true);
  };
  return (
    <SketchBox seed="duel-invite" variant="dashed" className="p-4 text-center">
      <div className="font-hand text-xl">{t("duelWaitFriend")}</div>
      <div className="mt-1 text-sm opacity-70">{t("duelCode")}</div>
      <div data-testid="duel-code" className="select-all font-hand text-4xl font-bold tracking-[0.2em]">{state.code}</div>
      <SketchButton seed="duel-share" hatched className="mt-3 w-full" onClick={share}>{t("duelInvite")}</SketchButton>
      {copied && <div role="status" className="mt-1 font-hand text-lg">{t("duelCopied")}</div>}
    </SketchBox>
  );
}

// Shown to the caller while the friend has not answered; the call burns out after ten minutes.
function Challenge({ challenge, busy, onCancel }: { challenge: NonNullable<DuelState["challenge"]>; busy: boolean; onCancel: () => void }) {
  const t = useT();
  const expired = Date.now() >= Date.parse(challenge.expiresAt);
  return (
    <SketchBox seed="duel-call" variant="dashed" className="p-4 text-center" role="status">
      <div data-testid="challenge-status" className="font-hand text-2xl">{expired ? t("challengeExpired") : `${t("challengeWait")} ${challenge.name}`}</div>
      {!expired && <div className="mt-1 text-sm opacity-70">{t("challengeTtl")}</div>}
      <SketchButton seed="duel-call-cancel" className="mt-3 w-full" disabled={busy} onClick={onCancel}>{expired ? t("navFriends") : t("challengeCancel")}</SketchButton>
    </SketchBox>
  );
}

function DuelPage() {
  const { code } = Route.useParams();
  const t = useT();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const join = useServerFn(joinDuel);
  const get = useServerFn(getDuel);
  const secret = useServerFn(setDuelSecret);
  const guess = useServerFn(guessDuel);
  const giveUp = useServerFn(giveUpDuel);
  const rematch = useServerFn(rematchDuel);
  const decline = useServerFn(declineChallenge);
  const [auth, setAuth] = useState<string | null>();
  const [joined, setJoined] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [marks, setMarks] = useState<Record<string, Mark>>({});
  const [seenResult, setSeenResult] = useState<string | null>(null);
  const key = ["duel", code];
  const marksKey = `bc-duel-marks-${code}`;

  useEffect(() => setAuth(duelAuth()), []);

  // Opening a duel link joins it; the creator and an already joined player just re-enter.
  useEffect(() => {
    if (!auth) return;
    if (!DUEL_CODE.test(code)) {
      setProblem("not_found");
      return;
    }
    let live = true;
    setProblem(null);
    join({ data: { auth, code } })
      .then((r) => { if (live) { if ("error" in r) setProblem(r.error); else setJoined(code); } })
      .catch(() => { if (live) setProblem("failed"); });
    try {
      setMarks(JSON.parse(localStorage.getItem(marksKey) ?? "{}") as Record<string, Mark>);
    } catch {
      setMarks({});
    }
    return () => { live = false; };
  }, [auth, code]); // eslint-disable-line react-hooks/exhaustive-deps

  const query = useQuery({
    queryKey: key,
    enabled: !!auth && joined === code,
    queryFn: async () => {
      const r = await get({ data: { auth: auth ?? "", code } });
      if ("error" in r) throw new Error(r.error);
      return r;
    },
    // Live play polls quickly; a decided duel only waits for a rematch call.
    refetchInterval: (q) => (q.state.data?.outcome ? (q.state.data.rematchCode ? false : 4000) : 1500),
  });

  const act = useMutation({
    mutationFn: async (run: () => Promise<DuelState | { error: string }>) => {
      const r = await run();
      if ("error" in r) throw new Error(r.error);
      return r;
    },
    onSuccess: (s) => queryClient.setQueryData(key, s),
    onError: () => queryClient.invalidateQueries({ queryKey: key }),
  });
  const again = useMutation({
    mutationFn: async () => {
      const r = await rematch({ data: { auth: auth ?? "", code } });
      if ("error" in r) throw new Error(r.error);
      return r.code;
    },
    onSuccess: (next) => navigate({ to: "/duel/$code", params: { code: next } }),
  });

  const cancel = useMutation({
    mutationFn: () => decline({ data: { auth: auth ?? "", code } }),
    onSettled: () => navigate({ to: "/friends" }),
  });

  const state = query.data;
  const gone = query.error?.message === "not_found";
  const waiting = (s: DuelState) => (s.challenge ? <Challenge challenge={s.challenge} busy={cancel.isPending} onCancel={() => cancel.mutate()} /> : <Invite state={s} />);
  if (auth === null) return <Plain><SketchBox seed="duel-tg" variant="dashed" className="p-6 text-center font-hand text-2xl">{t("duelNeedTelegram")}</SketchBox></Plain>;
  if (problem || gone || (query.isError && !state)) {
    return (
      <Plain>
        <SketchBox seed="duel-problem" variant="dashed" className="p-6 text-center font-hand text-2xl" role="alert">
          {problem === "not_found" || gone ? t("duelNotFound") : problem === "expired" ? t("challengeExpired") : problem === "full" ? t("duelFull") : problem === "auth" ? t("duelNeedTelegram") : t("duelError")}
        </SketchBox>
        <Link to="/friends" className="relative mx-auto inline-flex h-11 items-center justify-center px-6 font-hand text-xl text-ink">
          <SketchFrame seed="duel-back" />
          <span className="relative">{t("navFriends")}</span>
        </Link>
      </Plain>
    );
  }
  if (!auth || !state) return <Plain>{null}</Plain>;

  if (!state.mySecret) {
    return (
      <Plain>
        {!state.opponent && waiting(state)}
        <SecretPicker busy={act.isPending} onSubmit={(value) => act.mutate(() => secret({ data: { auth, code, secret: value } }))} />
      </Plain>
    );
  }
  if (!state.opponent || !state.opponentReady) {
    return (
      <Plain>
        <SketchBox seed="duel-mine" className="p-4 text-center">
          <div className="text-lg">{t("yourNumber")}</div>
          <div data-testid="my-secret" className="font-hand text-5xl font-bold tracking-[0.2em]">{state.mySecret}</div>
        </SketchBox>
        {state.opponent ? <div role="status" className="text-center font-hand text-2xl">{t("duelFriendPicking")}</div> : waiting(state)}
      </Plain>
    );
  }

  const playing = !state.myResult && !state.outcome;
  const title = state.outcome === "win" ? t("won") : state.outcome === "loss" ? t("duelLost") : t("duelDraw");
  const changeMarks = (change: (marks: Record<string, Mark>) => Record<string, Mark>) =>
    setMarks((prev) => {
      const next = change(prev);
      try { localStorage.setItem(marksKey, JSON.stringify(next)); } catch { /* storage may be unavailable */ }
      return next;
    });
  const setMark = (digit: string, mark: Mark | null) =>
    changeMarks((prev) => {
      const next = { ...prev };
      if (mark) next[digit] = mark;
      else delete next[digit];
      return next;
    });
  const sendGuess = (digits: string) => {
    if (act.isPending) return;
    act.mutate(() => guess({ data: { auth, code, digits } }), {
      onSuccess: (s) => {
        const last = s.myMoves[s.myMoves.length - 1];
        if (last && last.digits === digits && isMiss(last)) changeMarks((prev) => markMiss(prev, digits));
      },
    });
  };

  return (
    <GameBoard
      gameId={code}
      guesses={state.myMoves}
      marks={marks}
      playing={playing}
      onGuess={sendGuess}
      onMark={setMark}
      onClearMarks={() => changeMarks(() => ({}))}
      sheet={<FriendSheet name={state.opponent.name} secret={state.mySecret} moves={state.opponentMoves} />}
      ended={
        <SketchBox seed="duel-end" className="anim-pop mt-2 p-4 text-center" role="status">
          <div className="font-hand text-3xl font-bold">{state.outcome ? title : t("duelWaitFinish")}</div>
          {state.opponentSecret && <div className="mt-1 text-lg">{t("duelFriendNumber")}: <span className="font-hand text-3xl tracking-widest">{state.opponentSecret}</span></div>}
          {state.rematchCode && <div className="mt-1 font-hand text-xl">{t("duelRematchCall")}</div>}
        </SketchBox>
      }
      actions={<>
        {state.outcome ? (
          <SketchButton seed="duel-rematch" hatched className="h-11 min-w-0 px-1 text-lg leading-tight" disabled={again.isPending} onClick={() => again.mutate()}>{t("duelRematch")}</SketchButton>
        ) : (
          <SketchButton seed="duel-giveup" className="h-11 min-w-0 px-1 text-lg leading-tight" disabled={!playing || act.isPending} onClick={() => act.mutate(() => giveUp({ data: { auth, code } }))}>{t("giveUp")}</SketchButton>
        )}
        <Link to="/friends" className="relative inline-flex h-11 min-w-0 items-center justify-center px-1 font-hand text-lg leading-tight text-ink transition-transform active:scale-95">
          <SketchFrame seed="duel-exit" />
          <span className="relative">{t("navFriends")}</span>
        </Link>
      </>}
    >
      <Dialog.Root open={state.outcome !== null && seenResult !== code} onOpenChange={(open) => { if (!open) setSeenResult(code); }}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-game-scrim" />
          <Dialog.Content asChild aria-describedby="duel-result" onOpenAutoFocus={() => haptic.success()}>
            <SketchBox seed="duel-result" paper className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 p-5 text-center">
              <Dialog.Title className="font-hand text-4xl font-bold">{title}</Dialog.Title>
              <Dialog.Description id="duel-result" asChild>
                <div className="mt-2 font-hand text-2xl">
                  <div>{t("duelMyMoves")}: {state.myMoves.length}</div>
                  <div>{t("duelFriendMoves")}: {state.opponentMoves.length}</div>
                  {state.opponentSecret && (
                    <div>
                      {t("duelFriendNumber")}:{" "}
                      {state.outcome === "win" ? (
                        <WinFlourish seed={code} className="px-4 py-1"><span className="tracking-widest">{state.opponentSecret}</span></WinFlourish>
                      ) : (
                        <span className="tracking-widest">{state.opponentSecret}</span>
                      )}
                    </div>
                  )}
                </div>
              </Dialog.Description>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <SketchButton seed="duel-result-again" hatched className="min-w-0 px-1" disabled={again.isPending} onClick={() => again.mutate()}>{t("duelRematch")}</SketchButton>
                <SketchButton seed="duel-result-close" className="min-w-0 px-1" onClick={() => setSeenResult(code)}>{t("close")}</SketchButton>
              </div>
            </SketchBox>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </GameBoard>
  );
}
