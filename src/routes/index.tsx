import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Screen, useT } from "@/components/AppShell";
import { Flag, IconAuto, IconMoon, IconQuestion, IconSun } from "@/components/sketch/Icons";
import { SketchBox, SketchFrame } from "@/components/sketch/Sketch";
import { actions, useAppState, type Theme } from "@/lib/store";
import { fadeTheme } from "@/lib/theme-fade";
import { LANGS, type Lang } from "@/lib/i18n";
import { haptic } from "@/lib/telegram";
import { RulesDialog } from "@/components/game/Rules";
import { HomeAnimals } from "@/components/sketch/HomeAnimals";
import bullCow from "@/assets/bull-cow.png";

export const Route = createFileRoute("/")({
  head: () => ({
    links: [{ rel: "preload", as: "image", href: bullCow, fetchPriority: "high" }],
    meta: [
      { title: "Быки и Коровы — игра в Телеграме" },
      { name: "description", content: "Угадай 4 цифры: быки и коровы, нарисованные шариковой ручкой." },
      { property: "og:title", content: "Быки и Коровы" },
      { property: "og:description", content: "Логическая игра в стиле тетради в клетку." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

const THEMES: { id: Theme; Icon: typeof IconSun }[] = [
  { id: "light", Icon: IconSun },
  { id: "dark", Icon: IconMoon },
  { id: "system", Icon: IconAuto },
];

function Home() {
  const t = useT();
  const { lang, theme, game } = useAppState();
  const nav = useNavigate();
  const [langOpen, setLangOpen] = useState(false);
  const [rules, setRules] = useState(false);
  const langMenu = useRef<HTMLDivElement>(null);
  const langButton = useRef<HTMLButtonElement>(null);
  // The chosen flag travels from its place in the list (x, y from the button) up onto the button.
  const [rise, setRise] = useState<{ id: number; from: Lang; x: number; y: number } | null>(null);
  const chooseLang = (next: Lang, row: HTMLElement) => {
    setLangOpen(false);
    if (next === lang) return;
    const start = row.getBoundingClientRect();
    const end = langButton.current?.getBoundingClientRect();
    if (end) {
      setRise((r) => ({
        id: (r?.id ?? 0) + 1,
        from: lang,
        x: start.left + start.width / 2 - end.left - end.width / 2,
        y: start.top + start.height / 2 - end.top - end.height / 2,
      }));
    }
    actions.setLang(next);
  };
  useEffect(() => {
    if (!langOpen) return;
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Node && !langMenu.current?.contains(event.target)) setLangOpen(false);
    };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") setLangOpen(false); };
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("keydown", escape);
    };
  }, [langOpen]);

  const play = () => {
    haptic.tap();
    if (!game || game.status !== "playing") actions.newGame();
    nav({ to: "/game" });
  };

  return (
    <Screen header={
      <div className="flex items-center justify-center gap-[0.1px] min-[360px]:gap-[0.8px]">
        <div className="relative shrink-0" ref={langMenu}>
          <button ref={langButton} onClick={() => setLangOpen((v) => !v)} className="relative flex h-11 w-11 items-center justify-center" aria-label="language" aria-expanded={langOpen} aria-controls="language-list">
            {rise && (
              <span key={"old-" + rise.id} aria-hidden className="flag-leave absolute inset-0 flex items-center justify-center">
                <Flag lang={rise.from} size={40} />
              </span>
            )}
            <span
              key={rise?.id ?? 0}
              className={rise ? "flag-rise relative z-10" : "relative"}
              style={rise ? ({ "--rise-x": `${rise.x}px`, "--rise-y": `${rise.y}px` } as CSSProperties) : undefined}
            >
              <Flag lang={lang} size={40} />
            </span>
          </button>
          {langOpen && (
            <SketchBox seed="langs" id="language-list" role="group" aria-label="Languages" className="absolute left-0 top-12 z-20 flex flex-col bg-card p-1">
              {LANGS.map((l) => (
                <button
                  key={l}
                  onClick={(event) => chooseLang(l, event.currentTarget)}
                  aria-label={l}
                  className="flex h-11 w-12 items-center justify-center"
                >
                  <Flag lang={l} size={40} />
                </button>
              ))}
            </SketchBox>
          )}
        </div>
        <div className="relative flex shrink-0 gap-1" aria-label={t("theme")}>
          {THEMES.map(({ id, Icon }) => (
            <button key={id} onClick={() => id !== theme && fadeTheme(() => actions.setTheme(id))} className="relative flex h-11 w-8 min-[360px]:w-9 items-center justify-center" aria-label={id} aria-pressed={theme === id}>
              {theme === id && <SketchFrame seed={"th" + id} round={30} />}
              <Icon size={24} />
            </button>
          ))}
        </div>
      </div>
    }>
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2">
        <h1 className="w-80 max-w-full shrink-0" aria-label={t("title")}>
          <svg viewBox="0 0 320 90" className="write-in w-full" aria-hidden>
            <path id="title-arc" d="M20,82 Q160,-10 300,82" fill="none" />
            <text className="font-hand" fill="currentColor" fontSize="42" fontWeight="700" textAnchor="middle">
              <textPath href="#title-arc" startOffset="50%">{t("title")}</textPath>
            </text>
          </svg>
        </h1>
        <HomeAnimals />
        <button onClick={play} className="anim-breathe flex shrink-0 flex-col items-center text-ink" aria-label={t("play")}>
          <svg className="draw-in" width="120" height="120" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
            <path d="M8 4.5 C8.3 12 8.2 20 8 27.6 C14.6 23.8 21 20 27.4 16 C21 12.2 14.6 8.4 8 4.5 Z" pathLength={1} strokeWidth={1.4} />
            <path d="M10.6 9.2 C10.8 14 10.7 18.4 10.6 23 C15 20.6 19 18.2 23 16 C19 13.8 14.8 11.4 10.6 9.2 Z" pathLength={1} strokeWidth={1} />
          </svg>
          <span className="font-hand text-4xl">{t("play")}</span>
        </button>
      </div>
      {/* same spot as the rules button on the playing field, whose screen has narrower side padding */}
      <div className="-mr-1 flex shrink-0 justify-end pb-2 pt-1">
        <button type="button" onClick={() => setRules(true)} className="flex h-11 w-11 items-center justify-center text-ink transition-transform active:scale-95" aria-label={t("rules")} title={t("rules")}>
          <IconQuestion size={30} />
        </button>
      </div>
      {rules && <RulesDialog onClose={() => setRules(false)} onStartTutorial={() => { setRules(false); nav({ to: "/game", search: { tutorial: true } }); }} />}
    </Screen>
  );
}
