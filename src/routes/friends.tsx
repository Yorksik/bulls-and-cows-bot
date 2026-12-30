import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { Screen, useT } from "@/components/AppShell";
import { SketchBox, SketchButton, SketchRing } from "@/components/sketch/Sketch";
import { IconGame, IconPlusPerson, IconStats, IconTrash } from "@/components/sketch/Icons";
import { FRIENDS_KEY, useFriends } from "@/hooks/use-friends";
import { addFriend, challengeFriend, declineChallenge, removeFriend } from "@/lib/friends.functions";
import { FRIEND_INVITE, type Friend } from "@/lib/friends";
import { shareLink } from "@/lib/telegram";
import { TEST_PLAYERS, testPlayer } from "@/lib/test-players";
import bullIcon from "@/assets/bull-icon.png";
import cowIcon from "@/assets/cow-icon.png";

export const Route = createFileRoute("/friends")({
  validateSearch: (search: Record<string, unknown>): { invite?: string; player?: string } => {
    const invite = search["invite"];
    const player = search["player"];
    return {
      ...(typeof invite === "string" && FRIEND_INVITE.test(invite) ? { invite } : {}),
      ...(typeof player === "string" && testPlayer(player) ? { player } : {}),
    };
  },
  head: () => ({
    meta: [
      { title: "Друзья — Быки и Коровы" },
      { name: "description", content: "Приглашай друзей из Телеграма и играй против них." },
      { property: "og:title", content: "Друзья — Быки и Коровы" },
      { property: "og:description", content: "Игра против друзей в реальном времени." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Friends,
});

function Avatar({ friend }: { friend: Friend }) {
  return (
    <span className="relative flex h-11 w-11 shrink-0 items-center justify-center font-hand text-2xl font-bold">
      {friend.photo ? <img src={friend.photo} alt="" className="h-9 w-9 rounded-full object-cover" /> : friend.name.slice(0, 1).toUpperCase()}
      <SketchRing seed={"fr-av-" + friend.id} double={false} />
    </span>
  );
}

function Friends() {
  const t = useT();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { invite } = Route.useSearch();
  const { auth, query } = useFriends();
  const add = useServerFn(addFriend);
  const challenge = useServerFn(challengeFriend);
  const decline = useServerFn(declineChallenge);
  const remove = useServerFn(removeFriend);
  const [note, setNote] = useState<"added" | "copied" | "error" | null>(null);
  const [asking, setAsking] = useState<string | null>(null);
  const refresh = () => queryClient.invalidateQueries({ queryKey: FRIENDS_KEY });

  // An invitation link adds the friend straight away, then leaves the address clean.
  useEffect(() => {
    if (!auth || !invite) return;
    let live = true;
    add({ data: { auth, token: invite } })
      .then((r) => { if (live) setNote("error" in r ? "error" : r.added ? "added" : null); })
      .catch(() => { if (live) setNote("error"); })
      .finally(() => { if (live) { void refresh(); void navigate({ to: "/friends", search: {}, replace: true }); } });
    return () => { live = false; };
  }, [auth, invite]); // eslint-disable-line react-hooks/exhaustive-deps

  const play = useMutation({
    mutationFn: async (friendId: string) => {
      const r = await challenge({ data: { auth: auth ?? "", friendId } });
      if ("error" in r) throw new Error(r.error);
      return r.code;
    },
    onSuccess: (code) => { void refresh(); return navigate({ to: "/duel/$code", params: { code } }); },
    onError: () => { setNote("error"); void refresh(); },
  });
  const change = useMutation({
    mutationFn: async (run: () => Promise<{ ok: boolean } | { error: string }>) => {
      const r = await run();
      if ("error" in r) throw new Error(r.error);
    },
    onSuccess: () => setNote(null),
    onError: () => setNote("error"),
    onSettled: () => { setAsking(null); return refresh(); },
  });

  const data = query.data;
  const sharing = useMutation({
    mutationFn: async () => {
      if (!data) throw new Error("Invitation unavailable");
      const url = data.inviteUrl ?? `${window.location.origin}/friends?invite=${data.token}`;
      return shareLink(url, t("friendsInviteText"));
    },
    onSuccess: (result) => setNote(result === "copied" ? "copied" : null),
    onError: () => setNote("error"),
  });
  const busy = play.isPending || change.isPending;
  const status = (f: Friend) => (f.state === "called" ? t("friendsCalls") : f.state === "calling" ? t("friendsWaiting") : f.state === "playing" ? t("friendsPlaying") : "");
  const action = (f: Friend) => (f.state === "called" ? t("friendsAccept") : f.state === "idle" ? t("friendsPlay") : t("friendsContinue"));

  return (
    <Screen header={<h1 className="write-in flex h-11 min-w-0 items-center justify-center truncate font-hand text-2xl font-bold leading-none">{t("navFriends")}</h1>}>
      <div className="flex flex-col gap-3 pb-3 pt-3">
        {import.meta.env.DEV && auth?.startsWith("dev:") && <SketchBox seed="fr-test" paper className="p-3">
          <h2 className="text-center font-hand text-xl font-bold">{t("friendsTestTitle")} · {testPlayer(auth.slice(4))?.name}</h2>
          <p className="mt-1 text-center font-hand text-lg leading-snug">{t("friendsTestHint")}</p>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {TEST_PLAYERS.filter((p) => `dev:${p.id}` !== auth).map((p) => <Link key={p.id} to="/friends" search={{ player: p.id }} target="_blank" rel="noopener noreferrer" className="relative flex min-h-11 items-center justify-center px-1 text-center font-hand text-lg leading-tight">
              <SketchRing seed={`test-${p.id}`} double={false} />
              <span className="relative">{p.name}</span>
            </Link>)}
          </div>
        </SketchBox>}
        {auth === null ? (
          <SketchBox seed="fr-tg" paper className="p-6 text-center">
            <div className="mb-3 flex justify-center"><IconPlusPerson size={40} /></div>
            <h2 className="font-hand text-2xl font-bold">{t("friendsTelegram")}</h2>
            <p className="mt-2 font-hand text-xl leading-snug">{t("friendsTelegramHint")}</p>
          </SketchBox>
        ) : (
          <>
            <SketchButton seed="fr-invite" hatched className="min-h-12 w-full" disabled={!data || sharing.isPending} onClick={() => sharing.mutate()}><IconPlusPerson size={26} />{t("duelInvite")}</SketchButton>
            {note && <p role={note === "error" ? "alert" : "status"} className="text-center font-hand text-xl">{note === "added" ? t("friendsAdded") : note === "copied" ? t("duelCopied") : t("duelError")}</p>}
            {(auth === undefined || (query.isPending && !data)) && <SketchBox seed="fr-loading" variant="dashed" className="p-5 text-center"><p role="status" className="font-hand text-xl">{t("friendsLoading")}</p></SketchBox>}
            {query.isError && (
              <SketchBox seed="fr-error" paper className="p-5 text-center">
                <p role="alert" className="font-hand text-xl leading-snug">{t("friendsLoadError")}</p>
                <SketchButton seed="fr-retry" className="mt-3 min-h-11" disabled={query.isFetching} onClick={() => { void query.refetch(); }}>{t("friendsRetry")}</SketchButton>
              </SketchBox>
            )}
            {data?.friends.length === 0 && (
              <SketchBox seed="fr-empty" paper className="mt-2 p-6 text-center">
                <div className="flex justify-center gap-3"><img src={bullIcon} alt="" className="sketch-img h-16 w-16" /><img src={cowIcon} alt="" className="sketch-img h-16 w-16" /></div>
                <h2 className="mt-2 font-hand text-2xl font-bold">{t("friendsEmpty")}</h2>
                <p className="mt-2 font-hand text-xl leading-snug">{t("friendsHint")}</p>
              </SketchBox>
            )}
            {!!data?.friends.length && <div className="flex flex-wrap items-center justify-between gap-1 px-1 font-hand text-xl"><h2>{t("friendsList")} · {data.friends.length}</h2>{data.friends.some((f) => f.state === "called") && <span className="text-bull">{t("friendsIncoming")} · {data.friends.filter((f) => f.state === "called").length}</span>}</div>}
            <ul aria-label={t("friendsList")} className="flex flex-col gap-3">
              {data?.friends.map((f) => (
                <li key={f.id} data-testid="friend" data-state={f.state}>
                  <SketchBox seed={"fr-" + f.id} hatched={f.state === "called"} className="p-2">
                    <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2">
                      <Avatar friend={f} />
                      <div className="min-w-0">
                        <div className="truncate font-hand text-2xl font-bold leading-tight">{f.name}</div>
                        <div className="truncate text-sm leading-tight">
                          <span data-testid="friend-score" aria-label={t("friendsScore")} className="font-hand text-lg font-bold"><span className="text-bull">{f.wins}</span> : <span className="text-cow">{f.losses}</span></span>
                          {status(f) && <span className="ml-2 opacity-80">{status(f)}</span>}
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center">
                      <Link to="/stats" search={{ friend: f.id }} aria-label={`${t("navStats")}: ${f.name}`} className="flex h-11 w-11 items-center justify-center text-ink"><IconStats size={24} /></Link>
                      <button type="button" aria-label={t("friendsRemove")} disabled={busy} onClick={() => setAsking(asking === f.id ? null : f.id)} className="flex h-11 w-11 items-center justify-center text-ink opacity-60 disabled:opacity-30"><IconTrash size={24} /></button>
                      </div>
                    </div>
                    {asking === f.id ? (
                      <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2">
                        <span className="min-w-0 font-hand text-xl leading-tight">{t("friendsRemoveAsk")}</span>
                        <SketchButton seed={"fr-yes-" + f.id} className="h-11 px-3" disabled={busy} onClick={() => change.mutate(() => remove({ data: { auth: auth ?? "", friendId: f.id } }))}>{t("yes")}</SketchButton>
                        <SketchButton seed={"fr-no-" + f.id} className="h-11 px-3" onClick={() => setAsking(null)}>{t("no")}</SketchButton>
                      </div>
                    ) : (
                      <div className="mt-2 flex gap-2">
                        <SketchButton seed={"fr-play-" + f.id} hatched={f.state !== "called"} className="h-11 min-w-0 flex-1 px-2" disabled={busy || !auth} onClick={() => play.mutate(f.id)}><IconGame size={22} />{action(f)}</SketchButton>
                        {(f.state === "called" || f.state === "calling") && f.code && (
                          <SketchButton seed={"fr-decline-" + f.id} className="h-11 min-w-0 flex-1 px-2" disabled={busy} onClick={() => { const code = f.code; if (code) change.mutate(() => decline({ data: { auth: auth ?? "", code } })); }}>{f.state === "called" ? t("friendsDecline") : t("challengeCancel")}</SketchButton>
                        )}
                      </div>
                    )}
                  </SketchBox>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </Screen>
  );
}
