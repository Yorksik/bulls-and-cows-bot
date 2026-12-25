import { useEffect, useRef, useState, type ReactNode } from "react";
import { haptic } from "@/lib/telegram";
import { useT } from "@/components/AppShell";
import { SketchFrame } from "@/components/sketch/Sketch";
import { fanLayout, fanTargetAt } from "./fan-menu";

export type Sector = { key: string; angle: number; span: number; content: ReactNode; disabled?: boolean; label?: string };

// The public interface stays shared by solo and duel boards; only the presentation changes.
export function RadialMenu({ x, y, sectors, center, dragMode, onPick, onClose }: {
  x: number; y: number; sectors: Sector[]; center: ReactNode; dragMode: boolean;
  onPick: (key: string) => void; onClose: () => void;
}) {
  const t = useT();
  const panelRef = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState({ width: 393, height: 852, safeTop: 8 });
  const [hover, setHover] = useState<number | null>(null);
  const [dragging, setDragging] = useState(dragMode);
  const hoverRef = useRef<number | null>(null);
  useEffect(() => {
    const resize = () => {
      const header = document.querySelector(".notebook-greeting, .notebook-controls");
      setViewport({ width: window.innerWidth, height: window.innerHeight, safeTop: Math.max(8, (header?.getBoundingClientRect().bottom ?? 0) + 4) });
    };
    resize();
    window.addEventListener("resize", resize);
    panelRef.current?.focus();
    return () => window.removeEventListener("resize", resize);
  }, []);
  const layout = fanLayout(sectors.length, x, y, viewport.width, viewport.height, viewport.safeTop);
  useEffect(() => {
    if (!dragging) return;
    const hit = (e: PointerEvent) => fanTargetAt(layout.targets, sectors.map(s => !!s.disabled), e.clientX, e.clientY);
    const move = (e: PointerEvent) => {
      const next = hit(e);
      if (next !== hoverRef.current) {
        hoverRef.current = next;
        setHover(next);
        if (next !== null) haptic.tick();
      }
    };
    const up = (e: PointerEvent) => {
      const index = hit(e);
      setDragging(false);
      setHover(null);
      hoverRef.current = null;
      const sector = index !== null ? sectors[index] : undefined;
      if (sector) { haptic.strong(); onPick(sector.key); }
      // Releasing over the original digit leaves the fan open for a second tap.
    };
    const cancel = () => { setDragging(false); setHover(null); hoverRef.current = null; };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
    };
  }, [dragging, layout.left, layout.top, layout.width, sectors, onPick]);
  const title = t(sectors.length > 5 ? "menuDigit" : "menuMark");
  return (
    <div className="fixed inset-0 z-50 bg-background/40" style={{ touchAction: "none" }}
      onPointerDown={(e) => { if (!dragging && e.target === e.currentTarget) onClose(); }}>
      <div ref={panelRef} role="dialog" aria-label={title} tabIndex={-1} data-testid="fan-menu"
        className="absolute text-ink outline-hidden" style={{ left: layout.left, top: layout.top, width: layout.width, height: layout.height }}
        onKeyDown={(e) => { if (e.key === "Escape") onClose(); }}>
        <svg aria-hidden width={layout.width} height={layout.height} className="pointer-events-none absolute inset-0" fill="none" stroke="currentColor" strokeLinecap="round">
          <path d={`M8 ${layout.pivot.y - 30} Q${layout.width / 2} -28 ${layout.width - 8} ${layout.pivot.y - 30} Q${layout.width / 2} ${layout.pivot.y + 32} 8 ${layout.pivot.y - 30} Z`} fill="var(--card)" strokeWidth="1.7" />
          <path d={`M12 ${layout.pivot.y - 33} Q${layout.width / 2 + 3} -22 ${layout.width - 12} ${layout.pivot.y - 32}`} strokeWidth="1" opacity="0.5" />
        </svg>
        {sectors.map((s, i) => {
          const target = layout.targets[i];
          if (!target) return null;
          return <button key={s.key} type="button" aria-label={s.label ?? s.key} disabled={s.disabled}
            className="absolute flex items-center justify-center bg-card font-hand text-3xl disabled:opacity-30"
            style={{ left: target.x - layout.left - 22, top: target.y - layout.top - 22, width: 44, height: 44 }}
            onPointerEnter={() => { if (!s.disabled) setHover(i); }} onPointerLeave={() => { if (!dragging) setHover(null); }}
            onFocus={() => setHover(i)} onBlur={() => setHover(null)}
            onClick={() => { if (!dragging && !s.disabled) { haptic.tap(); onPick(s.key); } }}>
            {hover === i && <span aria-hidden className="hatch absolute inset-1 rounded-lg bg-marker" />}
            <SketchFrame seed={`fan-${s.key}`} round={24} double={hover === i} />
            <span className="relative flex h-10 w-10 items-center justify-center">{s.content}</span>
          </button>;
        })}
        <button type="button" aria-label={t("menuClose")} onClick={onClose}
          className="absolute flex h-12 w-12 items-center justify-center bg-card font-hand text-3xl"
          style={{ left: layout.pivot.x - 24, top: layout.pivot.y - 18 }}>
          <svg aria-hidden viewBox="0 0 48 48" className="pointer-events-none absolute inset-0 h-full w-full" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <path d="M25 4 C36 3 44 13 43 25 C43 37 33 44 22 43 C10 43 3 33 4 22 C4 11 13 3 27 4" />
          </svg>
          <span className="h-8 w-8">{center}</span>
        </button>
        <div aria-live="polite" className="absolute bottom-0 left-0 w-full text-center font-hand text-lg leading-tight">
          {hover !== null ? sectors[hover]?.label ?? sectors[hover]?.key : title}
        </div>
      </div>
    </div>
  );
}
export const DIGIT_SECTORS_ORDER = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"];
