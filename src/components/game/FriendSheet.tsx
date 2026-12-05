import { useEffect, useRef, useState } from "react";
import { SketchSheet, SketchRing } from "@/components/sketch/Sketch";
import { useT } from "@/components/AppShell";
import { haptic } from "@/lib/telegram";
import { cn } from "@/lib/utils";
import bullIcon from "@/assets/bull-icon.png";
import cowIcon from "@/assets/cow-icon.png";

export type FriendMove = { digits: string; bulls: number; cows: number };

// Widths (px) of the 3 positions, sized to their content: number / number+result / full row.
const STOPS = [32, 136, 256] as const;

export function FriendSheet({ name, secret, moves }: { name: string; secret: string; moves: FriendMove[] }) {
  const t = useT();
  const [pos, setPos] = useState(0);
  const [dragW, setDragW] = useState<number | null>(null);
  const start = useRef<{ x: number; w: number } | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
    if (moves.length === 0) return;
    // A new opponent move: nudge the sheet so it catches the eye.
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) sheetRef.current?.animate(
      [{ transform: "translateX(0)" }, { transform: "translateX(-2px)" }, { transform: "translateX(1px)" }, { transform: "translateX(0)" }],
      { duration: 420, easing: "ease-out" },
    );
    haptic.tick();
  }, [moves.length]);

  const width = dragW ?? STOPS[pos] ?? STOPS[0];
  const level = width < (STOPS[0] + STOPS[1]) / 2 ? 0 : width < (STOPS[1] + STOPS[2]) / 2 ? 1 : 2;

  const onDown = (e: React.PointerEvent) => {
    start.current = { x: e.clientX, w: STOPS[pos] ?? STOPS[0] };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    if (!start.current) return;
    const dx = start.current.x - e.clientX;
    const w = Math.min(STOPS[2] + 16, Math.max(STOPS[0] - 4, start.current.w + dx));
    if (Math.abs(dx) > 4) setDragW(w);
  };
  const onUp = () => {
    if (!start.current) return;
    const w = dragW;
    start.current = null;
    setDragW(null);
    if (w === null) {
      setPos((p) => (p + 1) % STOPS.length); // tap cycles
    } else {
      let best = 0;
      STOPS.forEach((s, i) => Math.abs(s - w) < Math.abs((STOPS[best] ?? STOPS[0]) - w) && (best = i));
      setPos(best);
    }
    haptic.tick();
  };

  return (
    <aside
      aria-label={t("friendSheet")}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      style={{ width: `min(${width}px, 100%)`, touchAction: "pan-y" }}
      className={cn("absolute inset-y-0 right-0 z-30 select-none text-ink", dragW === null && "transition-[width] duration-300 motion-reduce:transition-none")}
    >
      <div ref={sheetRef} className="absolute inset-0">
      <SketchSheet />
      <div className={cn("relative flex h-full flex-col py-2", level === 0 ? "pl-1.5 pr-1" : "pl-3 pr-2")}>
        {level === 2 && (
          <div className="relative mb-1 pb-2">
            <div className="truncate font-hand text-xl font-bold">{name}</div>
            <div className="text-xs opacity-70">
              {t("yourNumber")}: <span className="font-hand text-lg tracking-widest">{secret}</span>
            </div>
            <svg viewBox="0 0 100 4" preserveAspectRatio="none" className="absolute bottom-0 left-0 h-1.5 w-full" fill="none" stroke="currentColor">
              <path d="M1,2 Q35,1 60,2.4 T99,1.6" strokeWidth={1.4} strokeDasharray="4 3" vectorEffect="non-scaling-stroke" />
            </svg>
          </div>
        )}
        <div ref={listRef} className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto">
          {moves.map((m, i) => (
            <div key={i} className="flex items-center gap-1.5">
              <span className={cn("relative flex h-[22px] w-[22px] shrink-0 items-center justify-center font-hand text-sm", i === moves.length - 1 && "anim-pop")}>
                <SketchRing seed={"fm" + i} double={false} />
                {i + 1}
              </span>
              {level === 2 && <span className={cn("min-w-0 font-hand text-xl", i === moves.length - 1 && "anim-row")}>{m.digits}</span>}
              {level >= 1 && (
                <span className={cn("ml-auto flex shrink-0 items-center gap-0.5 font-hand text-lg font-bold", i === moves.length - 1 && "anim-row")}>
                  <img src={bullIcon} alt="" className="sketch-img h-4 w-4" />
                  <span className="text-bull">{m.bulls}</span>
                  <img src={cowIcon} alt="" className="sketch-img h-4 w-4" />
                  <span className="text-cow">{m.cows}</span>
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
      </div>
    </aside>
  );
}
