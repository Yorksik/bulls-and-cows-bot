import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { actions, useAppState } from "@/lib/store";
import { translate, type Key } from "@/lib/i18n";
import { initTelegram, syncTelegramTheme, tg, watchTelegramInsets } from "@/lib/telegram";
import { fadeTheme } from "@/lib/theme-fade";
import { DUEL_CODE } from "@/lib/duel";
import { FRIEND_INVITE } from "@/lib/friends";
import { useFriends } from "@/hooks/use-friends";
import { SketchFrame } from "@/components/sketch/Sketch";
import { IconChat, IconFriends, IconGame, IconStats } from "@/components/sketch/Icons";
import { cn } from "@/lib/utils";
import { useChat } from "@/hooks/use-chat";
import { unreadCount } from "@/lib/chat";

export function useT() {
  const { lang } = useAppState();
  return (k: Key) => translate(lang, k);
}

function ThemeSync() {
  const { theme } = useAppState();
  const navigate = useNavigate();
  useEffect(() => {
    initTelegram();
    // A duel invitation opened through the bot lands on the duel once per launch.
    const start = tg()?.initDataUnsafe?.start_param ?? "";
    const invite = start.replace(/^d_/, "").toUpperCase();
    const friend = start.replace(/^f_/, "");
    if (sessionStorage.getItem("bc-invite") !== start) {
      if (DUEL_CODE.test(invite)) {
        sessionStorage.setItem("bc-invite", start);
        void navigate({ to: "/duel/$code", params: { code: invite } });
      } else if (start.startsWith("f_") && FRIEND_INVITE.test(friend)) {
        sessionStorage.setItem("bc-invite", start);
        void navigate({ to: "/friends", search: { invite: friend } });
      }
    }
    return watchTelegramInsets();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const dark = theme === "dark" || (theme === "system" && mq.matches);
      document.documentElement.classList.toggle("dark", dark);
      syncTelegramTheme();
    };
    apply();
    if (theme !== "system") return;
    const follow = () => fadeTheme(apply);
    mq.addEventListener("change", follow);
    return () => mq.removeEventListener("change", follow);
  }, [theme]);
  return null;
}

const NAV: { to: "/" | "/friends" | "/stats" | "/chat"; key: Key; Icon: typeof IconGame; match: string[] }[] = [
  { to: "/", key: "navGame", Icon: IconGame, match: ["/", "/game"] },
  { to: "/friends", key: "navFriends", Icon: IconFriends, match: ["/friends"] },
  { to: "/stats", key: "navStats", Icon: IconStats, match: ["/stats"] },
  { to: "/chat", key: "navChat", Icon: IconChat, match: ["/chat"] },
];

/** What the dots last showed, kept across screen changes so a dot pulses once per new event, not on every screen. */
const dotShown = { chat: 0, friends: 0 };

/** Returns a counter that grows each time `value` rises above what the dot has already shown. */
function useDotPulse(kind: keyof typeof dotShown, value: number, ready: boolean) {
  const [pulse, setPulse] = useState(0);
  useEffect(() => {
    // while the data is still loading the dot is unknown, not gone
    if (!ready) return;
    if (value > dotShown[kind]) setPulse((n) => n + 1);
    dotShown[kind] = value;
  }, [kind, value, ready]);
  return pulse;
}

function useFriendsCalled() {
  const data = useFriends().query.data;
  return { calledNow: data?.friends.some((f) => f.state === "called") ?? false, friendsReady: data !== undefined };
}

export function BottomNav() {
  const t = useT();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { game, chatSeen, chatMuted } = useAppState();
  const chat = useChat().query.data;
  const { calledNow, friendsReady } = useFriendsCalled();
  const called = path !== "/friends" && calledNow;
  const unread = chat && path !== "/chat" && chat.code !== chatMuted ? unreadCount(chat.messages, chatSeen) : 0;
  const chatPulse = useDotPulse("chat", unread, chat !== undefined);
  const friendsPulse = useDotPulse("friends", called ? 1 : 0, friendsReady);
  return (
    <nav className="relative mx-3 mb-3 grid grid-cols-4 gap-1 px-1 py-1 text-ink" style={{ paddingBottom: "max(0.25rem, env(safe-area-inset-bottom))" }}>
      <SketchFrame seed="nav" round={14} />
      {NAV.map(({ to, key, Icon, match }) => {
        const active = match.includes(path) || (to === "/friends" && path.startsWith("/duel/"));
        const target = to === "/" && game?.status === "playing" && path !== "/game" ? "/game" : to;
        return (
          <Link
            key={to}
            to={target}
            className={cn("relative flex flex-col items-center gap-0.5 py-1.5 font-hand text-base transition-opacity", !active && "opacity-60")}
          >
            {active && (
              <>
                <span aria-hidden key={"hatch-" + path} className="hatch-light hatch-in absolute inset-1 rounded-xl" />
                <SketchFrame seed={"nav-" + key} round={18} animate key={path} />
              </>
            )}
            <span className="relative">
              <Icon size={26} />
              {to === "/friends" && called && <span key={friendsPulse} data-testid="friends-new" role="status" aria-label={t("friendsNew")} className={cn(friendsPulse > 0 && "dot-pulse", "absolute -right-1.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[var(--pen-red)]")} />}
              {to === "/chat" && unread > 0 && <span key={chatPulse} data-testid="chat-unread" role="status" aria-label={t("chatNew")} className={cn(chatPulse > 0 && "dot-pulse", "absolute -right-1.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[var(--pen-red)]")} />}
            </span>
            <span className="relative leading-none">{t(key)}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function Screen({ children, className, header }: { children: ReactNode; className?: string; header?: ReactNode }) {
  return (
    <div className="mx-auto flex h-[100dvh] max-w-md flex-col overflow-hidden">
      <ThemeSync />
      {header && <header className="notebook-controls relative z-30 shrink-0">{header}</header>}
      <main
        className={cn("notebook-content flex min-h-0 flex-1 flex-col overflow-y-auto px-4", header && "notebook-content-with-header", className)}
      >
        {children}
      </main>
      <BottomNav />
    </div>
  );
}

export { actions };
