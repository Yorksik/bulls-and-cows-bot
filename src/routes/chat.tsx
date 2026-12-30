import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Screen, actions, useT } from "@/components/AppShell";
import { SketchBox, SketchButton, SketchFrame } from "@/components/sketch/Sketch";
import { IconChat, IconSendArrow, IconThumb } from "@/components/sketch/Icons";
import { CHAT_KEY, useChat } from "@/hooks/use-chat";
import { CHAT_MAX, PHRASES, STICKERS, type ChatMessage, type Phrase, type Sticker } from "@/lib/chat";
import { sendChat } from "@/lib/chat.functions";
import type { Key } from "@/lib/i18n";
import { useAppState } from "@/lib/store";
import { haptic } from "@/lib/telegram";
import { cn } from "@/lib/utils";
import bullIcon from "@/assets/bull-icon.png";
import cowIcon from "@/assets/cow-icon.png";

export const Route = createFileRoute("/chat")({
  head: () => ({
    meta: [
      { title: "Чат — Быки и Коровы" },
      { name: "description", content: "Переписка с соперником во время дуэли: сообщения, быстрые фразы и стикеры." },
      { property: "og:title", content: "Чат — Быки и Коровы" },
      { property: "og:description", content: "Переписка с соперником во время дуэли: сообщения, быстрые фразы и стикеры." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Chat,
});

const PHRASE_KEY: Record<Phrase, Key> = { hi: "chatPhHi", luck: "chatPhLuck", close: "chatPhClose", gg: "chatPhGg", rematch: "chatPhRematch" };
const STICKER_KEY: Record<Sticker, Key> = { bull: "chatStBull", cow: "chatStCow", up: "chatStUp", down: "chatStDown" };

function StickerArt({ name, size }: { name: string; size: number }) {
  if (name === "bull" || name === "cow") {
    return <img src={name === "bull" ? bullIcon : cowIcon} alt="" className="sketch-img" style={{ width: size, height: size }} />;
  }
  return <IconThumb size={size} down={name === "down"} className={name === "down" ? "text-[var(--pen-red)]" : "text-bull"} />;
}

function Message({ m }: { m: ChatMessage }) {
  const t = useT();
  const { lang } = useAppState();
  if (m.kind === "event") {
    const [what, n] = m.body.split(":");
    const text =
      what === "start" ? t("chatEvStart")
      : what === "won" ? `${t(m.mine ? "chatEvWonMe" : "chatEvWonFriend")}: ${n ?? ""}`
      : t(m.mine ? "chatEvGaveUpMe" : "chatEvGaveUpFriend");
    return <li className="shrink-0 py-1 text-center font-hand text-lg leading-tight opacity-70">— {text} —</li>;
  }
  const time = new Date(m.at).toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit" });
  const sticker = m.kind === "sticker" && (STICKERS as readonly string[]).includes(m.body);
  const text = m.kind === "phrase" ? t(PHRASE_KEY[m.body as Phrase] ?? "chatPhHi") : m.body;
  return (
    <li data-mine={m.mine} className={cn("flex shrink-0 items-end gap-1.5", m.mine ? "flex-row-reverse" : "flex-row")}>
      {sticker ? (
        <span role="img" aria-label={t(STICKER_KEY[m.body as Sticker])} className="anim-pop block p-1">
          <StickerArt name={m.body} size={64} />
        </span>
      ) : (
        <SketchBox seed={`msg-${m.id}`} paper hatched={m.mine} className="min-w-0 max-w-[78%] px-3 py-1.5">
          <p className="whitespace-pre-wrap break-words font-hand text-xl leading-tight">{text}</p>
        </SketchBox>
      )}
      <time className="shrink-0 pb-0.5 text-xs opacity-60">{time}</time>
    </li>
  );
}

function Chat() {
  const t = useT();
  const { auth, query } = useChat();
  const { chatMuted } = useAppState();
  const queryClient = useQueryClient();
  const send = useServerFn(sendChat);
  const [text, setText] = useState("");
  const [quick, setQuick] = useState(false);
  const list = useRef<HTMLUListElement>(null);
  const chat = query.data;
  const last = chat?.messages.at(-1)?.id ?? 0;

  const post = useMutation({
    mutationFn: async (m: { kind: "text" | "phrase" | "sticker"; body: string }) => {
      const r = await send({ data: { auth: auth ?? "", ...m } });
      if ("error" in r) throw new Error(r.error);
      return r;
    },
    onSuccess: (s) => {
      queryClient.setQueryData(CHAT_KEY, s);
      haptic.tap();
    },
  });

  // Everything on screen counts as read, and the newest message stays in view.
  useEffect(() => {
    if (!last) return;
    actions.setChatSeen(last);
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [last]);

  const title = (
    <h1 className="write-in flex h-11 min-w-0 items-center justify-center truncate font-hand text-2xl font-bold leading-none">
      {chat?.opponent?.name ?? t("navChat")}
    </h1>
  );
  const note = (key: Key) => (
    <SketchBox seed="chat-empty" variant="dashed" className="mt-6 p-6 text-center font-hand text-2xl opacity-80">{t(key)}</SketchBox>
  );

  if (auth === null) return <Screen header={title}>{note("duelNeedTelegram")}</Screen>;
  if (query.isError && !chat) return <Screen header={title}><div role="alert">{note("duelError")}</div></Screen>;
  if (!chat) return <Screen header={title}>{null}</Screen>;
  if (!chat.code) {
    return (
      <Screen header={title}>
        {note("chatEmpty")}
        <Link to="/friends" className="relative mx-auto mt-4 inline-flex h-11 items-center justify-center px-6 font-hand text-xl text-ink">
          <SketchFrame seed="chat-invite" />
          <span className="relative">{t("duelInvite")}</span>
        </Link>
      </Screen>
    );
  }

  const muted = chatMuted === chat.code;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const body = text.trim();
    if (!body || post.isPending) return;
    setText("");
    post.mutate({ kind: "text", body });
  };
  const quickSend = (kind: "phrase" | "sticker", body: string) => {
    setQuick(false);
    post.mutate({ kind, body });
  };

  return (
    <Screen header={title} className="overflow-hidden px-3">
      <div className="flex min-h-0 flex-1 flex-col gap-2 pb-2 pt-1">
        <div className="grid shrink-0 grid-cols-2 gap-2">
          <Link to="/duel/$code" params={{ code: chat.code }} className="relative inline-flex h-9 min-w-0 items-center justify-center px-2 font-hand text-lg leading-none text-ink transition-transform active:scale-95">
            <SketchFrame seed="chat-duel" variant="soft" />
            <span className="relative truncate">{t("chatToDuel")}</span>
          </Link>
          <SketchButton seed="chat-mute" className="h-9 min-w-0 px-2 py-0 text-lg leading-none" aria-pressed={muted} onClick={() => actions.setChatMuted(muted ? null : chat.code)}>
            {t(muted ? "chatUnmute" : "chatMute")}
          </SketchButton>
        </div>

        {muted ? (
          <div role="status">{note("chatMuted")}</div>
        ) : (
          <>
            <ul ref={list} role="log" aria-live="polite" className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-1 py-1">
              {chat.messages.length === 0 && <li className="mt-6 text-center font-hand text-xl opacity-60">{t("chatHint")}</li>}
              {chat.messages.map((m) => <Message key={m.id} m={m} />)}
            </ul>

            {post.isError && <div role="alert" className="shrink-0 text-center font-hand text-lg">{t(post.error.message === "slow" ? "chatSlow" : "duelError")}</div>}

            {quick && (
              <SketchBox seed="chat-quick" paper className="anim-pop shrink-0 p-2">
                <div className="grid grid-cols-4 gap-1">
                  {STICKERS.map((s) => (
                    <button key={s} type="button" aria-label={t(STICKER_KEY[s])} disabled={post.isPending} className="flex h-16 items-center justify-center transition-transform active:scale-90" onClick={() => quickSend("sticker", s)}>
                      <StickerArt name={s} size={52} />
                    </button>
                  ))}
                </div>
                <div className="mt-1 flex flex-wrap justify-center gap-1.5">
                  {PHRASES.map((p) => (
                    <SketchButton key={p} seed={`chat-ph-${p}`} className="h-9 px-3 py-0 text-lg leading-none" disabled={post.isPending} onClick={() => quickSend("phrase", p)}>
                      {t(PHRASE_KEY[p])}
                    </SketchButton>
                  ))}
                </div>
              </SketchBox>
            )}

            <form onSubmit={submit} className="grid shrink-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-1.5">
              <SketchButton seed="chat-quick-btn" hatched={quick} className="h-11 w-11 p-0" aria-label={t("chatQuick")} aria-expanded={quick} onClick={() => setQuick((q) => !q)}>
                <IconChat size={24} />
              </SketchButton>
              <label className="relative block h-11 min-w-0 text-ink">
                <SketchFrame seed="chat-input" />
                <input
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  maxLength={CHAT_MAX}
                  enterKeyHint="send"
                  autoComplete="off"
                  aria-label={t("chatPlaceholder")}
                  placeholder={t("chatPlaceholder")}
                  className="relative h-full w-full bg-transparent px-3 font-hand text-xl outline-hidden placeholder:text-ink placeholder:opacity-50"
                />
              </label>
              <SketchButton seed="chat-send" type="submit" hatched className="h-11 w-11 p-0" aria-label={t("chatSend")} disabled={!text.trim() || post.isPending}>
                <IconSendArrow size={24} />
              </SketchButton>
            </form>
          </>
        )}
      </div>
    </Screen>
  );
}
