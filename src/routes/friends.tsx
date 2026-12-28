import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { Screen, useT } from "@/components/AppShell";
import { SketchBox, SketchButton, SketchRing } from "@/components/sketch/Sketch";
import { IconGame, IconPlusPerson, IconTrash } from "@/components/sketch/Icons";
import { FRIENDS_KEY, useFriends } from "@/hooks/use-friends";
import { addFriend, challengeFriend, declineChallenge, removeFriend } from "@/lib/friends.functions";
import { FRIEND_INVITE, type Friend } from "@/lib/friends";
import { shareLink } from "@/lib/telegram";
import bullIcon from "@/assets/bull-icon.png";
import cowIcon from "@/assets/cow-icon.png";

export const Route = createFileRoute("/friends")({
  validateSearch: (search: Record<string, unknown>): { invite?: string } => {
    const invite = search["invite"];
    return typeof invite === "string" && FRIEND_INVITE.test(invite) ? { invite } : {};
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
  const share = async () => {
    if (!data) return;
    const url = data.inviteUrl ?? `${window.location.origin}/friends?invite=${data.token}`;
    setNote((await shareLink(url, t("friendsInviteText"))) === "copied" ? "copied" : null);
  };
  const busy = play.isPending || change.isPending;
  const status = (f: Friend) => (f.state === "called" ? t("friendsCalls") : f.state === "calling" ? t("friendsWaiting") : f.state === "playing" ? t("friendsPlaying") : "");
  const action = (f: Friend) => (f.state === "called" ? t("friendsAccept") : f.state === "idle" ? t("friendsPlay") : t("friendsContinue"));

  return (
    <Screen header={<h1 className="flex h-11 min-w-0 items-center justify-center truncate font-hand text-2xl font-bold leading-none">{t("navFriends")}</h1>}>
      <div className="flex flex-col gap-3 pb-3 pt-3">
        {auth === null ? (
          <SketchBox seed="fr-tg" variant="dashed" className="p-6 text-center font-hand text-2xl">{t("duelNeedTelegram")}</SketchBox>
        ) : (
          <>
            <SketchButton seed="fr-invite" hatched className="w-full" disabled={!data} onClick={share}><IconPlusPerson size={26} />{t("duelInvite")}</SketchButton>
            {note && <p role={note === "error" ? "alert" : "status"} className="text-center font-hand text-xl">{note === "added" ? t("friendsAdded") : note === "copied" ? t("duelCopied") : t("duelError")}</p>}
            {query.isError && !data && <p role="alert" className="text-center font-hand text-xl">{t("duelError")}</p>}
            {data?.friends.length === 0 && (
              <SketchBox seed="fr-empty" variant="dashed" className="mt-2 p-6 text-center">
                <div className="flex justify-center gap-3"><img src={bullIcon} alt="" className="sketch-img h-16 w-16" /><img src={cowIcon} alt="" className="sketch-img h-16 w-16" /></div>
                <p className="mt-2 font-hand text-2xl">{t("friendsEmpty")}</p>
              </SketchBox>
            )}
            <ul className="flex flex-col gap-3">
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
                      <button type="button" aria-label={t("friendsRemove")} disabled={busy} onClick={() => setAsking(asking === f.id ? null : f.id)} className="flex h-11 w-11 items-center justify-center text-ink opacity-60 disabled:opacity-30"><IconTrash size={24} /></button>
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
