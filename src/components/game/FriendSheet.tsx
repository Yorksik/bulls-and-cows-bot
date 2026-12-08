import { useEffect, useRef, useState } from "react";
import { SketchSheet, SketchRing } from "@/components/sketch/Sketch";
import { useT } from "@/components/AppShell";
import { haptic } from "@/lib/telegram";
import { cn } from "@/lib/utils";
import bullIcon from "@/assets/bull-icon.png";
import cowIcon from "@/assets/cow-icon.png";
import { SHEET_STOPS, emphasizeLatestMove, gestureAxis, settleSheet, sheetReveal } from "./friend-sheet-gesture";

export type FriendMove = { digits: string; bulls: number; cows: number };
type Gesture = { x: number; y: number; w: number; scroll: number; time: number; pointerId: number; axis: "x" | "y" | null };

export function FriendSheet({ name, secret, moves }: { name: string; secret: string; moves: FriendMove[] }) {
  const t = useT();
  const [pos, setPos] = useState(0);
  const [width, setWidth] = useState<number>(SHEET_STOPS[0]);
  const [maximum, setMaximum] = useState<number>(SHEET_STOPS[2]);
  const [overflow, setOverflow] = useState(false);
  const start = useRef<Gesture | null>(null);
  const frame = useRef(0);
  const listRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLElement>(null);
  const stops = [32, 80, maximum];
  const reveal = sheetReveal(80 + (width - 80) * 112 / Math.max(1, maximum - 80));
  // Phase one uses its own fixed compact width; phase two fills 60% of the field.
  const results = Math.max(0, Math.min(1, (width - 32) / 48));
  const digits = reveal.digits;

  const settle = (next: number) => {
    cancelAnimationFrame(frame.current);
    start.current = null;
    setPos(next);
    const target = stops[next] ?? 32;
    const from = sheetRef.current?.getBoundingClientRect().width ?? width;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setWidth(target); return; }
    const begin = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - begin) / 280);
      setWidth(from + (target - from) * (1 - (1 - p) ** 3));
      if (p < 1) frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
    haptic.tick();
  };

  useEffect(() => {
    const sheet = sheetRef.current;
    const list = listRef.current;
    if (!sheet || !list) return;
    const measure = () => {
      setMaximum(Math.max(81, ((sheet.parentElement?.clientWidth ?? 320) + 12) * 0.6));
      setOverflow(list.scrollHeight > list.clientHeight + 1);
    };
    const observer = new ResizeObserver(measure);
    // The sheet owns both axes. Cancel native WebView/browser navigation as
    // well as scrolling; vertical movement is applied to the move list below.
    const preventNativeGesture = (event: TouchEvent) => { if (event.cancelable) event.preventDefault(); };
    sheet.addEventListener("touchstart", preventNativeGesture, { passive: false });
    sheet.addEventListener("touchmove", preventNativeGesture, { passive: false });
    if (sheet.parentElement) observer.observe(sheet.parentElement);
    observer.observe(list);
    measure();
    return () => {
      observer.disconnect(); cancelAnimationFrame(frame.current);
      sheet.removeEventListener("touchstart", preventNativeGesture);
      sheet.removeEventListener("touchmove", preventNativeGesture);
    };
  }, []);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    setOverflow(list.scrollHeight > list.clientHeight + 1);
    list.scrollTo({ top: list.scrollHeight, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    if (moves.length) haptic.tick();
  }, [moves.length]);

  const onDown = (e: React.PointerEvent<HTMLElement>) => {
    if (!e.isPrimary || e.button !== 0) return;
    cancelAnimationFrame(frame.current);
    start.current = { x: e.clientX, y: e.clientY, w: width, scroll: listRef.current?.scrollTop ?? 0, time: e.timeStamp, pointerId: e.pointerId, axis: null };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent<HTMLElement>) => {
    const g = start.current;
    if (!g || g.pointerId !== e.pointerId) return;
    const dx = g.x - e.clientX;
    const dy = g.y - e.clientY;
    g.axis ??= gestureAxis(dx, dy);
    if (g.axis === "y") {
      if (listRef.current) listRef.current.scrollTop = g.scroll + dy;
    } else if (g.axis === "x") setWidth(Math.min(maximum, Math.max(32, g.w + dx)));
  };
  const onUp = (e: React.PointerEvent<HTMLElement>) => {
    const g = start.current;
    if (!g || g.pointerId !== e.pointerId) return;
    start.current = null;
    if (g.axis !== "y") {
      const dx = g.x - e.clientX;
      // Use the actual starting width, including an interrupted settling animation.
      const effectiveDx = dx + g.w - (stops[pos] ?? 32);
      settle(settleSheet(pos, g.axis === null ? 0 : effectiveDx, e.timeStamp - g.time, stops));
    }
  };

  return <>
    <button type="button" aria-label={t("close")} disabled={width <= 36}
      onClick={() => settle(0)} style={{ opacity: results * 0.9, pointerEvents: width > 36 ? "auto" : "none" }}
      className="absolute inset-0 z-20 bg-game-scrim" />
    <aside ref={sheetRef} aria-label={t("friendSheet")} data-position={pos} data-testid="opponent-sheet" tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Escape") settle(0);
        if (e.key === "ArrowLeft") { e.preventDefault(); settle(Math.min(2, pos + 1)); }
        if (e.key === "ArrowRight") { e.preventDefault(); settle(Math.max(0, pos - 1)); }
        if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); listRef.current?.scrollBy({ top: e.key === "ArrowDown" ? 60 : -60 }); }
      }} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp}
      onPointerCancel={() => { start.current = null; settle(pos); }}
      style={{ width, touchAction: "none" }} className="absolute inset-y-0 -right-3 z-30 select-none overflow-hidden text-ink">
      <SketchSheet />
      <div className="relative flex h-full flex-col overflow-hidden py-2">
        <div aria-hidden={digits === 0} style={{ height: digits * 54, opacity: digits, transform: `translateX(${(1 - digits) * 40}px)` }} className="ml-9 shrink-0 overflow-hidden whitespace-nowrap">
          <div className="font-hand text-xl font-bold">{name}</div>
          <div className="text-xs opacity-70">{t("yourNumber")}: <span className="font-hand text-lg">{secret}</span></div>
        </div>
        <div ref={listRef} data-testid="opponent-moves" className="min-h-0 flex-1 overflow-y-auto overscroll-contain" style={{ scrollbarWidth: "none" }}>
          {moves.map((m, i) => {
            const last = i === moves.length - 1;
            const large = emphasizeLatestMove(overflow, width, i, moves.length);
            return <div key={i} data-testid={`opponent-move-${i + 1}`} className="relative h-14 shrink-0">
              <span data-testid={`opponent-number-${i + 1}`} style={{ left: large ? 2 : 6, width: large ? 29 : 24, height: large ? 29 : 24 }}
                className={cn("absolute top-1/2 flex -translate-y-1/2 items-center justify-center font-hand", large ? "text-xl font-bold" : "text-lg")}>
                <SketchRing seed={"fm" + i} double={false} />
                <span className={last ? "anim-pulse-once" : ""}>{i + 1}</span>
              </span>
              <div aria-hidden={digits === 0} data-testid={`opponent-digits-${i + 1}`} style={{ width: Math.max(0, width - 76), opacity: digits }} className="absolute left-8 top-1/2 -translate-y-1/2 overflow-hidden">
                <span className="grid w-full min-w-[88px] grid-cols-4 whitespace-nowrap font-hand text-2xl leading-none">{m.digits.split("").map((digit, index) => <span key={index} className="text-center">{digit}</span>)}</span>
              </div>
              <span aria-hidden={results === 0} data-testid={`opponent-result-${i + 1}`} style={{ opacity: results, transform: `translateX(${(1 - results) * 32}px)` }} className="absolute right-1 top-2.5 flex w-8 flex-col font-hand text-lg font-bold leading-none">
                <span className="flex items-center gap-0.5"><img src={bullIcon} alt="bulls" className="sketch-img h-4 w-4" /><span className="text-bull">{m.bulls}</span></span>
                <span className="flex items-center gap-0.5"><img src={cowIcon} alt="cows" className="sketch-img h-4 w-4" /><span className="text-cow">{m.cows}</span></span>
              </span>
            </div>;
          })}
        </div>
      </div>
    </aside>
  </>;
}
