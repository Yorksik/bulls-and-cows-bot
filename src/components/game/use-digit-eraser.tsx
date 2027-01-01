import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { Mark } from "@/lib/game";
import { haptic } from "@/lib/telegram";
import { commitsErase, eraseProgress, eraserX, markReveal, startsEraser, stripGesture, type StripGesture, type EraseDirection } from "./digit-eraser";

type ErasePreview = { x: number; y: number; size: number; progress: number; direction: EraseDirection; snapshot: Record<string, Mark>; boxes: Record<string, { left: number; width: number }> };
/** The eraser's lower edge covers three quarters of the digit row. */
const ERASER_OVERLAP = 0.75;

export function useDigitEraser({ gameId, marks, onClear, onMenu, onDrag }: {
  gameId: string;
  marks: Record<string, Mark>;
  onClear: () => void;
  onMenu: (digit: string, el: HTMLElement, hold: boolean) => void;
  onDrag: (digit: string, x: number, y: number, el: HTMLElement, ev: PointerEvent) => void;
}) {
  const [preview, setPreview] = useState<ErasePreview | null>(null);
  const cleanupRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    setPreview(null);
    return () => cleanupRef.current?.();
  }, [gameId]);

  function press(e: ReactPointerEvent<HTMLDivElement>) {
    if (e.button !== 0 || !e.isPrimary) return;
    const el = (e.target as HTMLElement).closest<HTMLElement>("[data-strip-digit]");
    const digit = el?.dataset["stripDigit"];
    if (!el || !digit) return;
    // Own this top-row contact: never allow the digit's tap/drag listener to compete.
    e.stopPropagation();
    e.preventDefault();
    cleanupRef.current?.();
    setPreview(null);
    const row = e.currentTarget;
    const rect = row.getBoundingClientRect();
    const sx = e.clientX, sy = e.clientY, start = e.timeStamp, id = e.pointerId;
    const snapshot = { ...marks };
    const boxes: ErasePreview["boxes"] = {};
    row.querySelectorAll<HTMLElement>("[data-strip-digit]").forEach((node) => {
      const d = node.dataset["stripDigit"];
      const box = node.getBoundingClientRect();
      if (d) boxes[d] = { left: box.left, width: box.width };
    });
    let axis: StripGesture = "pending", active = false, moved = false;
    let progress = 0, lastStep = -1;
    let direction: EraseDirection = 1;
    const timer = window.setTimeout(() => {
      if (moved) return;
      cleanup();
      haptic.strong();
      onMenu(digit, el, true);
    }, 380);
    function update(finger: number) {
      const x = eraserX(finger, rect.left, rect.width);
      progress = eraseProgress(x, rect.left, rect.width, direction);
      setPreview({ x, y: rect.top + rect.height * ERASER_OVERLAP, size: Math.max(42, rect.height), progress, direction, snapshot, boxes });
      const step = Math.floor(progress * 10);
      if (step !== lastStep) { haptic.tap(); lastStep = step; }
    }
    function move(ev: PointerEvent) {
      if (ev.pointerId !== id) return;
      const dx = ev.clientX - sx, dy = ev.clientY - sy;
      if (active) { ev.preventDefault(); update(ev.clientX); return; }
      if (axis === "pending") axis = stripGesture(dx, dy);
      if (axis === "pending") return;
      moved = true;
      window.clearTimeout(timer);
      if (axis === "drag") {
        cleanup();
        haptic.tap();
        onDrag(digit!, ev.clientX, ev.clientY, el!, ev);
      } else if (startsEraser(dx, dy, ev.timeStamp - start)) {
        direction = dx < 0 ? -1 : 1;
        active = true;
        haptic.strong();
        update(ev.clientX);
      }
    }
    function end(ev: PointerEvent) {
      if (ev.pointerId !== id) return;
      const cancelled = ev.type === "pointercancel";
      if (active && !cancelled) progress = eraseProgress(eraserX(ev.clientX, rect.left, rect.width), rect.left, rect.width, direction);
      cleanup();
      if (active) {
        setPreview(null);
        if (commitsErase(progress, cancelled)) onClear();
        haptic.tap();
      } else if (!moved && !cancelled) onMenu(digit!, el!, false);
    }
    function abort() { cleanup(); setPreview(null); }
    function cleanup() {
      window.clearTimeout(timer);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      window.removeEventListener("blur", abort);
      cleanupRef.current = null;
    }
    cleanupRef.current = cleanup;
    window.addEventListener("pointermove", move, { passive: false });
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    window.addEventListener("blur", abort);
  }
  return {
    press, preview,
    marks: preview?.snapshot ?? marks,
    reveal: (digit: string) => {
      const box = preview?.boxes[digit];
      return preview && box ? markReveal(preview.x, box.left, box.width, preview.direction) : undefined;
    },
  };
}

export function DigitEraser({ preview }: { preview: ErasePreview | null }) {
  if (!preview) return null;
  return <div data-testid="digit-eraser" data-progress={preview.progress.toFixed(3)} aria-hidden className="pointer-events-none fixed z-40 text-ink"
    style={{ left: preview.x, top: preview.y, transform: "translate(-50%, -100%)" }}>
    <svg className="eraser-rub" width={preview.size * 48 / 42} height={preview.size} viewBox="0 0 48 42" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 27 Q6 25 8 22 L25 5 Q27 3 30 5 L42 15 Q44 17 42 20 L25 37 Q23 39 20 37 Z" fill="var(--paper)" />
      <path d="M17 13 L34 29 M20 10 L37 26 M9 29 L22 39 M6 41 Q17 40 28 41" />
      <path d="M24 8 L37 19 M27 7 L39 17 M21 11 L34 22" opacity=".45" />
    </svg>
  </div>;
}
