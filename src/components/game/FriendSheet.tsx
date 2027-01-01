import { useEffect, useRef, useState, type CSSProperties } from "react";
import { SketchSheet, SketchRing } from "@/components/sketch/Sketch";
import { useT } from "@/components/AppShell";
import { haptic } from "@/lib/telegram";
import { cn } from "@/lib/utils";
import bullIcon from "@/assets/bull-icon.png";
import cowIcon from "@/assets/cow-icon.png";
import { DigitGlyph } from "./DigitGlyph";
import { SHEET_STOPS, emphasizeLatestMove, gestureAxis, settleSheet, sheetCurl, sheetReveal } from "./friend-sheet-gesture";

const FOLD = 18; // px, the largest fold of the top corner
// The crown over the move that guessed the number; `draw` makes the pen draw it first.
function Crown({ draw }: { draw: boolean }) {
  return (
    <span aria-hidden data-testid="opponent-crown" className="anim-wiggle pointer-events-none absolute left-[7px] top-0.5 block h-[15px] w-[22px] text-cow">
      <svg viewBox="0 0 32 24" className={cn("h-full w-full overflow-visible", draw && "draw-in")} style={draw ? ({ "--draw-delay": "750ms" } as CSSProperties) : undefined}
        fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
        <path pathLength={1} d="M4.5 20.5 L3.6 6.5 L10.5 12.5 L16 3 L21.6 12.4 L28.4 6.4 L27.4 20.4 C20 20.9 12 20.9 4.5 20.5 Z" fill="color-mix(in oklab, currentColor 28%, transparent)" />
        <path pathLength={1} d="M7 16.6 C13 16.2 19 16.3 25 16.6" strokeWidth={1.4} />
      </svg>
    </span>
  );
}

export type FriendMove = { digits: string; bulls: number; cows: number };
type Gesture = { x: number; y: number; w: number; scroll: number; time: number; pointerId: number; axis: "x" | "y" | null };

export function FriendSheet({ name, secret, moves }: { name: string; secret: string; moves: FriendMove[] }) {
  const t = useT();
  const [pos, setPos] = useState(0);
  const [width, setWidth] = useState<number>(SHEET_STOPS[0]);
  const [maximum, setMaximum] = useState<number>(SHEET_STOPS[2]);
  const [overflow, setOverflow] = useState(false);
  const [curl, setCurl] = useState(0);
  const curlRef = useRef(0);
  // moves that were already there when the sheet opened are shown as they are; later ones get written in
  const [known] = useState(moves.length);
  const start = useRef<Gesture | null>(null);
  const frame = useRef(0);
  const listRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLElement>(null);
  const stops = [32, 80, maximum];
  const reveal = sheetReveal(80 + (width - 80) * 112 / Math.max(1, maximum - 80));
  // Phase one uses its own fixed compact width; phase two fills 60% of the field.
  const results = Math.max(0, Math.min(1, (width - 32) / 48));
  const digits = reveal.digits;
  const fold = curl * FOLD;

  const settle = (next: number) => {
    cancelAnimationFrame(frame.current);
    start.current = null;
    setPos(next);
    const target = stops[next] ?? 32;
    const from = sheetRef.current?.getBoundingClientRect().width ?? width;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setWidth(target); return; }
    const begin = performance.now();
    const curlFrom = curlRef.current;
    const tick = (now: number) => {
      const p = Math.min(1, (now - begin) / 280);
      setWidth(from + (target - from) * (1 - (1 - p) ** 3));
      // the corner lets go of the pull; a plain tap lifts it for a moment
      curlRef.current = p < 1 ? curlFrom * (1 - p) + (1 - curlFrom) * 0.6 * Math.sin(Math.PI * p) : 0;
      setCurl(curlRef.current);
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
    } else if (g.axis === "x") {
      setWidth(Math.min(maximum, Math.max(32, g.w + dx)));
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) { curlRef.current = sheetCurl(dx); setCurl(curlRef.current); }
    }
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
    <aside data-tutorial="sheet" ref={sheetRef} aria-label={t("friendSheet")} data-position={pos} data-testid="opponent-sheet" tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Escape") settle(0);
        if (e.key === "ArrowLeft") { e.preventDefault(); settle(Math.min(2, pos + 1)); }
        if (e.key === "ArrowRight") { e.preventDefault(); settle(Math.max(0, pos - 1)); }
        if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); listRef.current?.scrollBy({ top: e.key === "ArrowDown" ? 60 : -60 }); }
      }} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp}
      onPointerCancel={() => { start.current = null; settle(pos); }}
      style={{ width, touchAction: "none", ...(fold > 0.5 ? { clipPath: `polygon(0 ${fold}px, 6px ${fold}px, ${6 + fold}px 0, 100% 0, 100% 100%, 0 100%)` } : {}) }} className="absolute inset-y-0 -right-3 z-30 select-none overflow-hidden text-ink">
      <SketchSheet />
      {fold > 0.5 && (
        <svg aria-hidden data-testid="opponent-curl" width={fold + 12} height={fold + 8} viewBox={`0 0 ${fold + 12} ${fold + 8}`} className="pointer-events-none absolute left-0 top-0 z-10 overflow-visible" strokeLinejoin="round" strokeLinecap="round">
          {/* shadow under the folded corner, then the back of the paper */}
          <path d={`M6 ${fold} L${6 + fold} 0 L${8.5 + fold} ${fold + 2.5} Z`} fill="var(--ink)" opacity={0.22} />
          <path d={`M6 ${fold} L${6 + fold} 0 L${6 + fold} ${fold} Z`} fill="color-mix(in oklab, var(--card) 86%, var(--ink))" stroke="currentColor" strokeWidth={1.3} />
          <path d={`M${6 + fold * 0.45} ${fold * 0.8} L${6 + fold * 0.8} ${fold * 0.45}`} stroke="currentColor" strokeWidth={0.9} opacity={0.45} />
        </svg>
      )}
      <div className="relative flex h-full flex-col overflow-hidden py-2">
        <div aria-hidden={digits === 0} style={{ height: digits * 54, opacity: digits, transform: `translateX(${(1 - digits) * 40}px)` }} className="ml-9 shrink-0 overflow-hidden whitespace-nowrap">
          <div className="font-hand text-xl font-bold">{name}</div>
          <div className="text-xs opacity-70">{t("yourNumber")}: <span className="font-hand text-lg">{secret}</span></div>
        </div>
        <div ref={listRef} data-testid="opponent-moves" className="min-h-0 flex-1 overflow-y-auto overscroll-contain" style={{ scrollbarWidth: "none" }}>
          {moves.map((m, i) => {
            const last = i === moves.length - 1;
            const large = emphasizeLatestMove(overflow, width, i, moves.length);
            const fresh = i >= known;
            const won = m.digits.length > 0 && m.bulls === m.digits.length;
            return <div key={i} data-testid={`opponent-move-${i + 1}`} className="relative h-14 shrink-0">
              <span data-testid={`opponent-number-${i + 1}`} style={{ left: large ? 2 : 6, width: large ? 29 : 24, height: large ? 29 : 24 }}
                className={cn("absolute top-1/2 flex -translate-y-1/2 items-center justify-center font-hand", large ? "text-xl font-bold" : "text-lg")}>
                <SketchRing seed={"fm" + i} double={false} animate={fresh} />
                <span className={last ? "anim-pulse-once" : ""}>{i + 1}</span>
              </span>
              {won && <Crown draw={fresh} />}
              <div aria-hidden={digits === 0} data-testid={`opponent-digits-${i + 1}`} style={{ width: Math.max(0, width - 76), opacity: digits }} className="absolute left-8 top-1/2 -translate-y-1/2 overflow-hidden">
                <span className="grid w-full min-w-[88px] grid-cols-4 whitespace-nowrap font-hand text-2xl leading-none">{m.digits.split("").map((digit, index) => <span key={index} className="text-center"><DigitGlyph d={digit} write={fresh ? 250 + index * 110 : undefined} /></span>)}</span>
              </div>
              <span aria-hidden={results === 0} data-testid={`opponent-result-${i + 1}`} style={{ opacity: results, transform: `translateX(${(1 - results) * 32}px)` }} className="absolute right-1 top-2.5 flex w-8 flex-col font-hand text-lg font-bold leading-none">
                <span className={cn("flex items-center gap-0.5", fresh && "anim-pop")} style={fresh ? { animationDelay: "0.9s", animationFillMode: "both" } : undefined}><img src={bullIcon} alt="bulls" className="sketch-img h-4 w-4" /><span className="text-bull">{m.bulls}</span></span>
                <span className={cn("flex items-center gap-0.5", fresh && "anim-pop")} style={fresh ? { animationDelay: "1.05s", animationFillMode: "both" } : undefined}><img src={cowIcon} alt="cows" className="sketch-img h-4 w-4" /><span className="text-cow">{m.cows}</span></span>
              </span>
            </div>;
          })}
        </div>
      </div>
    </aside>
  </>;
}
