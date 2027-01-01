import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { haptic } from "@/lib/telegram";
import { useT } from "@/components/AppShell";
import { fanLayout, fanSectorPath, fanTargetAt, type FanPrefer } from "./fan-menu";
import { dragCardCenter, dragLift } from "./digit-drag";

const PREVIEW = 60;
/** Sectors are ruled one after another, this far apart, when the fan opens. */
const FAN_STEP_MS = 24;

// The menu acts on release and may disappear at once; the click that follows must not reach the button or link under it.
function swallowClick() {
  let timer = 0;
  const cleanup = () => {
    window.removeEventListener("click", stop, true);
    window.removeEventListener("pointerdown", cleanup, true);
    window.clearTimeout(timer);
  };
  const stop = (e: MouseEvent) => {
    cleanup();
    if (e.detail === 0) return;
    e.stopPropagation();
    e.preventDefault();
  };
  window.addEventListener("click", stop, { capture: true, once: true });
  // Only swallow the click belonging to this release, never the next deliberate action.
  window.addEventListener("pointerdown", cleanup, { capture: true, once: true });
  timer = window.setTimeout(cleanup, 400);
}

function measureViewport() {
  if (typeof window === "undefined") return { width: 393, height: 852, safeTop: 8 };
  const header = Array.from(document.querySelectorAll(".notebook-greeting, .notebook-controls")).find((el) => el.getBoundingClientRect().height > 0);
  return { width: window.innerWidth, height: window.innerHeight, safeTop: Math.max(8, (header?.getBoundingClientRect().bottom ?? 0) + 4) };
}

export type Sector = { key: string; content: ReactNode; disabled?: boolean; label?: string };

/** Rings from the pressed spot outwards. */
export const DIGIT_RINGS = [2, 3, 5];
export const MARK_RINGS = [2, 3];

// The public interface stays shared by solo and duel boards; only the presentation changes.
export function RadialMenu({ x, y, sectors, rings, prefer, center, dragMode, onPick, onClose }: {
  x: number; y: number; sectors: Sector[]; rings: readonly number[]; prefer: FanPrefer; center: ReactNode; dragMode: boolean;
  onPick: (key: string) => void; onClose: () => void;
}) {
  const t = useT();
  const panelRef = useRef<HTMLDivElement>(null);
  // Measured before the first paint: the fan opens only after a touch, so the real screen is always known here.
  const [viewport, setViewport] = useState(measureViewport);
  const [hover, setHover] = useState<number | null>(null);
  const [dragging, setDragging] = useState(dragMode);
  const hoverRef = useRef<number | null>(null);
  // Where the finger is, so the chosen sector can be shown above it instead of under it.
  const [finger, setFinger] = useState<{ x: number; y: number; touch: boolean } | null>(null);
  // A press that began inside the open menu chooses or closes on release; the hold that opened it only chooses.
  const fresh = useRef(false);
  // Pointer presses are handled on release; the click that follows a touch is ignored, only keyboard clicks act.
  const live = (e: React.MouseEvent) => e.detail === 0;
  useEffect(() => {
    const resize = () => setViewport(measureViewport());
    window.addEventListener("resize", resize);
    panelRef.current?.focus();
    return () => window.removeEventListener("resize", resize);
  }, []);
  const layout = useMemo(
    () => fanLayout({ rings, x, y, width: viewport.width, height: viewport.height, safeTop: viewport.safeTop, prefer }),
    [rings, x, y, viewport, prefer],
  );
  const disabled = useMemo(() => sectors.map((s) => !!s.disabled), [sectors]);
  useEffect(() => {
    if (!dragging) return;
    const hit = (e: PointerEvent) => fanTargetAt(layout, disabled, e.clientX, e.clientY);
    const move = (e: PointerEvent) => {
      const next = hit(e);
      setFinger({ x: e.clientX, y: e.clientY, touch: e.pointerType !== "mouse" });
      if (next !== hoverRef.current) {
        hoverRef.current = next;
        setHover(next);
        if (next !== null) haptic.tick();
      }
    };
    const up = (e: PointerEvent) => {
      const index = hit(e);
      const wasFresh = fresh.current;
      cancel();
      swallowClick();
      const sector = index !== null ? sectors[index] : undefined;
      if (sector) { haptic.strong(); onPick(sector.key); return; }
      // Lifting the finger after the hold that opened the fan, without choosing, puts the fan away at once.
      if (!wasFresh) { onClose(); return; }
      // A touch on a taken digit keeps the fan open; the centre or the field around the fan closes it.
      const r = Math.hypot(e.clientX - layout.x, e.clientY - layout.y);
      if (r <= layout.inner || fanTargetAt(layout, [], e.clientX, e.clientY) === null) onClose();
    };
    const cancel = () => { setDragging(false); setHover(null); setFinger(null); hoverRef.current = null; fresh.current = false; };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
    };
  }, [dragging, layout, disabled, sectors, onPick, onClose]);
  const press = (e: React.PointerEvent) => {
    if (dragging || e.button !== 0) return;
    const index = fanTargetAt(layout, disabled, e.clientX, e.clientY);
    fresh.current = true;
    hoverRef.current = index;
    setHover(index);
    setFinger({ x: e.clientX, y: e.clientY, touch: e.pointerType !== "mouse" });
    setDragging(true);
    if (index !== null) haptic.tick();
  };
  // The chosen sector floats above the finger, the same way a dragged digit does.
  const preview = hover !== null && finger?.touch
    ? dragCardCenter(finger.x, finger.y, dragLift({ touch: true, card: PREVIEW, viewport: Math.min(viewport.width, viewport.height) }),
        viewport.safeTop + PREVIEW / 2, finger.x < viewport.width / 2 ? 1 : -1)
    : null;
  const title = t(rings.length > 2 ? "menuDigit" : "menuMark");
  const pickAt = (px: number, py: number) => {
    const index = fanTargetAt(layout, disabled, px, py);
    const sector = index !== null ? sectors[index] : undefined;
    if (sector) { haptic.tap(); onPick(sector.key); return; }
    // A touch on a taken digit or on the paper between rings keeps the fan open.
    const r = Math.hypot(px - layout.x, py - layout.y);
    if (fanTargetAt(layout, [], px, py) === null && r > layout.inner) onClose();
  };
  return (
    <div ref={panelRef} role="dialog" aria-label={title} tabIndex={-1} data-testid="fan-menu"
      className="fixed inset-0 z-50 bg-background/40 text-ink outline-hidden" style={{ touchAction: "none" }}
      onKeyDown={(e) => { if (e.key === "Escape") onClose(); }}
      onPointerDown={press}
      onClick={(e) => { if (!dragging && live(e)) pickAt(e.clientX, e.clientY); }}
      onPointerMove={(e) => { if (!dragging && e.pointerType === "mouse") setHover(fanTargetAt(layout, disabled, e.clientX, e.clientY)); }}>
      <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <defs>
          <pattern id="fan-hatch" patternUnits="userSpaceOnUse" width="5" height="5" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="5" stroke="currentColor" strokeWidth="1.1" />
          </pattern>
        </defs>
        {layout.sectors.map((s, i) => (
          <g key={i} style={{ ["--fan-delay" as string]: `${i * FAN_STEP_MS}ms` }}>
            {/* A taken digit keeps solid paper under it, so the field never shows through; only its ink is paler. */}
            <path className="fan-fill" d={fanSectorPath(layout, s)} fill="var(--card)" stroke="none" />
            <path className="fan-draw" pathLength={1} d={fanSectorPath(layout, s)} strokeWidth="1.7" opacity={disabled[i] ? 0.5 : 1} />
            {hover === i && <path d={fanSectorPath(layout, s)} fill="url(#fan-hatch)" stroke="none" data-testid="fan-hatch" />}
            <path className="fan-draw" pathLength={1} d={fanSectorPath(layout, s, i % 2 ? 1.6 : -1.4)} strokeWidth="0.9" opacity={disabled[i] ? 0.2 : 0.45} />
          </g>
        ))}
      </svg>
      {sectors.map((s, i) => {
        const target = layout.sectors[i];
        if (!target) return null;
        return <button key={s.key} type="button" aria-label={s.label ?? s.key} disabled={s.disabled} data-ring={target.ring}
          className="absolute flex items-center justify-center font-hand text-3xl disabled:opacity-45"
          style={{ left: target.cx - 22, top: target.cy - 22, width: 44, height: 44 }}
          onFocus={() => setHover(i)} onBlur={() => setHover(null)}
          onClick={(e) => { e.stopPropagation(); if (!dragging && !s.disabled && live(e)) { haptic.tap(); onPick(s.key); } }}>
          <span className="fan-ink relative flex h-10 w-10 items-center justify-center transition-transform duration-100"
            style={{ ["--fan-delay" as string]: `${i * FAN_STEP_MS}ms`, ...(hover === i ? { transform: "scale(1.25)" } : {}) }}>{s.content}</span>
        </button>;
      })}
      <button type="button" aria-label={t("menuClose")} onClick={(e) => { e.stopPropagation(); if (live(e)) onClose(); }}
        className="absolute flex h-12 w-12 items-center justify-center rounded-full bg-card font-hand text-3xl"
        style={{ left: layout.x - 24, top: layout.y - 24 }}>
        <svg aria-hidden viewBox="0 0 48 48" className="pointer-events-none absolute inset-0 h-full w-full" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <path d="M25 4 C36 3 44 13 43 25 C43 37 33 44 22 43 C10 43 3 33 4 22 C4 11 13 3 27 4" />
        </svg>
        <span className="h-8 w-8">{center}</span>
      </button>
      {preview && hover !== null && (
        <div aria-hidden data-testid="fan-preview" className="pointer-events-none absolute flex items-center justify-center rounded-full bg-card font-hand text-3xl"
          style={{ left: Math.min(viewport.width - PREVIEW - 4, Math.max(4, preview.x - PREVIEW / 2)), top: preview.y - PREVIEW / 2, width: PREVIEW, height: PREVIEW }}>
          <svg viewBox="0 0 48 48" className="absolute inset-0 h-full w-full" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <path d="M25 4 C36 3 44 13 43 25 C43 37 33 44 22 43 C10 43 3 33 4 22 C4 11 13 3 27 4" />
            <path d="M24 2.5 C37 2 45.5 12 45 24 C45 37 35 45.5 23 45 C10 45 2 35 2.5 23 C3 11 12 2.5 25 2.5" strokeWidth="0.8" opacity="0.45" />
          </svg>
          <span className="relative flex h-10 w-10 items-center justify-center" style={{ transform: "scale(1.2)" }}>{sectors[hover]?.content}</span>
        </div>
      )}
      <div aria-live="polite" className="sr-only">
        {hover !== null ? sectors[hover]?.label ?? sectors[hover]?.key : title}
      </div>
    </div>
  );
}
export const DIGIT_SECTORS_ORDER = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"];
