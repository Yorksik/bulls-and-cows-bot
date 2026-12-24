import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { Screen, useT } from "@/components/AppShell";
import { SketchBox, SketchButton } from "@/components/sketch/Sketch";
import { DUEL_CODE } from "@/lib/duel";
import { duelAuth } from "@/lib/duel-auth";
import { createDuel } from "@/lib/duel.functions";

export const Route = createFileRoute("/friends")({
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

function Friends() {
  const t = useT();
  const navigate = useNavigate();
  const create = useServerFn(createDuel);
  const [auth, setAuth] = useState<string | null>();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [code, setCode] = useState("");
  useEffect(() => setAuth(duelAuth()), []);
  const clean = code.trim().toUpperCase();

  const start = async () => {
    if (!auth || busy) return;
    setBusy(true);
    setFailed(false);
    try {
      const r = await create({ data: { auth } });
      if ("error" in r) setFailed(true);
      else await navigate({ to: "/duel/$code", params: { code: r.code } });
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen header={<h1 className="flex h-11 min-w-0 items-center justify-center truncate font-hand text-2xl font-bold leading-none">{t("navFriends")}</h1>}>
      <SketchBox seed="fr-duel" className="mt-4 p-5 text-center">
        <h2 className="font-hand text-3xl font-bold">{t("duel")}</h2>
        <p className="mt-1 text-lg leading-snug">{t("duelIntro")}</p>
        {auth === null ? (
          <p className="mt-4 font-hand text-xl opacity-80">{t("duelNeedTelegram")}</p>
        ) : (
          <>
            <SketchButton seed="fr-create" hatched className="mt-4 w-full" disabled={!auth || busy} onClick={start}>{t("duelCreate")}</SketchButton>
            {failed && <p role="alert" className="mt-2 font-hand text-lg">{t("duelError")}</p>}
            <form className="mt-5 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2" onSubmit={(e) => { e.preventDefault(); if (DUEL_CODE.test(clean)) void navigate({ to: "/duel/$code", params: { code: clean } }); }}>
              <SketchBox seed="fr-code" variant="dashed" className="h-11">
                <input value={code} onChange={(e) => setCode(e.target.value)} aria-label={t("duelCode")} placeholder={t("duelCode")} maxLength={6} autoCapitalize="characters" autoComplete="off" spellCheck={false}
                  className="h-11 w-full bg-transparent px-3 text-center font-hand text-2xl uppercase tracking-widest text-ink outline-hidden placeholder:text-base placeholder:normal-case placeholder:tracking-normal placeholder:text-ink-soft" />
              </SketchBox>
              <SketchButton seed="fr-join" type="submit" className="h-11 px-3 text-lg" disabled={!DUEL_CODE.test(clean)}>{t("duelJoin")}</SketchButton>
            </form>
          </>
        )}
      </SketchBox>
    </Screen>
  );
}
