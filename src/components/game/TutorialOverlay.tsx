import { useEffect, useRef, useState } from "react";
import { useT } from "@/components/AppShell";
import { SketchBox, SketchButton, SketchFrame } from "@/components/sketch/Sketch";
import type { Key } from "@/lib/i18n";

const COPY: [Key, Key, string[]][] = [
  ["tutorialPlaceTitle", "tutorialPlaceText", ["digits", "current"]],
  ["tutorialSwapTitle", "tutorialSwapText", ["current"]],
  ["tutorialSendTitle", "tutorialSendText", ["current"]],
  ["tutorialResultTitle", "tutorialResultText", ["result"]],
  ["tutorialMarkTitle", "tutorialMarkText", ["digits"]],
  ["tutorialSheetTitle", "tutorialSheetText", ["sheet"]],
];
type Box = { left: number; top: number; width: number; height: number };
type Layout = { hole: Box; card: Box; maxHeight: number };

/** Only the note receives pointer input: the highlighted field and its gestures stay live. */
export function TutorialOverlay({ step, onNext, onClose }: { step: number; onNext: () => void; onClose: () => void }) {
  const t = useT();
  const cardRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<Layout | null>(null);
  const [title, text, zones] = COPY[step] ?? COPY[0]!;
  useEffect(() => {
    let frame = 0;
    const measure = () => {
      const board = Array.from(document.querySelectorAll<HTMLElement>("[data-tutorial-board]")).find((el) => el.getBoundingClientRect().height > 0);
      if (!board) return;
      const screen = board.getBoundingClientRect();
      const safeTop = Math.max(8, (board.querySelector("header")?.getBoundingClientRect().bottom ?? 0) + 4);
      const navTop = board.querySelector("nav")?.getBoundingClientRect().top ?? window.innerHeight - 60;
      const rects = zones.flatMap((zone) => Array.from(board.querySelectorAll<HTMLElement>(`[data-tutorial="${zone}"]`)).map((el) => el.getBoundingClientRect())).filter((r) => r.width > 0 && r.height > 0);
      if (!rects.length) return;
      const left = Math.max(screen.left + 4, Math.min(...rects.map((r) => r.left)) - 4);
      const right = Math.min(screen.right - 4, Math.max(...rects.map((r) => r.right)) + 4);
      const top = Math.max(safeTop, Math.min(...rects.map((r) => r.top)) - 4);
      const bottom = Math.min(navTop, Math.max(...rects.map((r) => r.bottom)) + 4);
      const hole = { left, top, width: right - left, height: Math.max(0, bottom - top) };
      const cardWidth = Math.min(340, screen.width - 24);
      const naturalHeight = (cardRef.current?.getBoundingClientRect().height ?? 230) + Math.max(0, (textRef.current?.scrollHeight ?? 0) - (textRef.current?.clientHeight ?? 0));
      const belowSpace = Math.max(0, navTop - bottom - 20);
      const aboveSpace = Math.max(0, top - safeTop - 12);
      const useBelow = naturalHeight <= belowSpace || belowSpace >= aboveSpace;
      const maxHeight = useBelow ? belowSpace : aboveSpace;
      const cardHeight = Math.min(naturalHeight, maxHeight);
      const below = bottom + 12;
      const cardTop = useBelow ? below : top - cardHeight - 12;
      const card = { left: screen.left + (screen.width - cardWidth) / 2, top: cardTop, width: cardWidth, height: cardHeight };
      setLayout((old) => old && JSON.stringify(old) === JSON.stringify({ hole, card, maxHeight }) ? old : { hole, card, maxHeight });
    };
    const queue = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(measure); };
    const observer = new ResizeObserver(queue);
    const board = Array.from(document.querySelectorAll<HTMLElement>("[data-tutorial-board]")).find((el) => el.getBoundingClientRect().height > 0);
    if (board) {
      observer.observe(board);
      board.querySelectorAll<HTMLElement>("[data-tutorial]").forEach((el) => observer.observe(el));
    }
    if (cardRef.current) observer.observe(cardRef.current);
    window.addEventListener("resize", queue);
    document.addEventListener("scroll", queue, true);
    const escape = (e: KeyboardEvent) => { if (e.key === "Escape" && !document.querySelector('[data-testid="fan-menu"]')) onClose(); };
    window.addEventListener("keydown", escape);
    measure();
    return () => { observer.disconnect(); cancelAnimationFrame(frame); window.removeEventListener("resize", queue); document.removeEventListener("scroll", queue, true); window.removeEventListener("keydown", escape); };
  }, [step, zones, onClose]);

  const hole = layout?.hole;
  return (
    <div className="pointer-events-none fixed inset-0 z-40" data-testid="tutorial-overlay">
      {hole && <>
        <div className="absolute inset-x-0 top-0 bg-game-scrim" style={{ height: hole.top }} />
        <div className="absolute left-0 bg-game-scrim" style={{ top: hole.top, width: hole.left, height: hole.height }} />
        <div className="absolute right-0 bg-game-scrim" style={{ top: hole.top, left: hole.left + hole.width, height: hole.height }} />
        <div className="absolute inset-x-0 bottom-0 bg-game-scrim" style={{ top: hole.top + hole.height }} />
        <div className="absolute text-ink" data-testid="tutorial-highlight" style={hole}><SketchFrame seed={`tutorial-zone-${step}`} animate /></div>
      </>}
      <SketchBox ref={cardRef} seed="tutorial-note" paper role="dialog" aria-labelledby="tutorial-title" aria-describedby="tutorial-text"
        data-testid="tutorial-note" data-step={step + 1}
        className="pointer-events-auto fixed flex flex-col p-4 text-ink"
        style={layout ? { left: layout.card.left, top: layout.card.top, width: layout.card.width, maxHeight: layout.maxHeight } : { visibility: "hidden", left: 12, width: "calc(100% - 24px)", maxWidth: 340 }}>
        <div className="flex shrink-0 items-center justify-between gap-2">
          <span className="font-hand text-lg text-ink-soft">{t("tutorial")} · {step + 1} / 6</span>
          <button type="button" aria-label={t("tutorialClose")} onClick={onClose} className="-mr-2 -mt-2 flex h-11 w-11 shrink-0 items-center justify-center">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M5 4 Q12 13 20 20 M20 4 Q13 13 4 20" /></svg>
          </button>
        </div>
        <div ref={textRef} className="min-h-0 overflow-y-auto overscroll-contain" aria-live="polite" aria-atomic="true" tabIndex={0}>
          <h2 id="tutorial-title" className="font-hand text-3xl font-bold leading-tight">{t(title)}</h2>
          <p id="tutorial-text" className="mt-2 text-base leading-snug">{t(text)}</p>
        </div>
        <p className="mt-3 shrink-0 text-sm text-ink-soft">{t("tutorialPractice")}</p>
        <SketchButton seed="tutorial-next" className="mt-2 w-full shrink-0" onClick={onNext}>{t(step === 5 ? "tutorialDone" : "tutorialNext")}</SketchButton>
      </SketchBox>
    </div>
  );
}