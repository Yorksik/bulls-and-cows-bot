import { useEffect, useRef, useState, type ReactNode } from "react";
import { haptic } from "@/lib/telegram";

export type Sector = { key: string; angle: number; span: number; content: ReactNode; disabled?: boolean };

const R = 112;
const R0 = 34;

function polar(a: number, r: number): [number, number] {
  const rad = ((a - 90) * Math.PI) / 180;
  return [R + Math.cos(rad) * r, R + Math.sin(rad) * r];
}

function wedge(a: number, span: number) {
  const s = a - span / 2;
  const e = a + span / 2;
  const [x1, y1] = polar(s, R0);
  const [x2, y2] = polar(s, R - 4);
  const [x3, y3] = polar(e, R - 4);
  const [x4, y4] = polar(e, R0);
  return `M${x1},${y1} L${x2},${y2} A${R - 4},${R - 4} 0 0 1 ${x3},${y3} L${x4},${y4} A${R0},${R0} 0 0 0 ${x1},${y1} Z`;
}

function sectorAt(sectors: Sector[], cx: number, cy: number, x: number, y: number): string | null | "center" {
  const dx = x - cx;
  const dy = y - cy;
  const d = Math.hypot(dx, dy);
  if (d < R0) return "center";
  if (d > R + 40) return null;
  let a = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
  if (a < 0) a += 360;
  for (const s of sectors) {
    let diff = Math.abs(((a - s.angle + 540) % 360) - 180);
    if (diff <= s.span / 2) return s.disabled ? null : s.key;
    diff = 0;
  }
  return null;
}

export function RadialMenu({
  x,
  y,
  sectors,
  center,
  dragMode,
  onPick,
  onClose,
}: {
  x: number;
  y: number;
  sectors: Sector[];
  center: ReactNode;
  dragMode: boolean;
  onPick: (key: string) => void;
  onClose: () => void;
}) {
  // keep menu on screen
  const vw = typeof window !== "undefined" ? window.innerWidth : 400;
  const vh = typeof window !== "undefined" ? window.innerHeight : 800;
  const cx = Math.min(Math.max(x, R + 6), vw - R - 6);
  const cy = Math.min(Math.max(y, R + 6), vh - R - 6);
  const [hover, setHover] = useState<string | null>(null);
  const [dragging, setDragging] = useState(dragMode);
  const hoverRef = useRef<string | null>(null);

  useEffect(() => {
    if (!dragging) return;
    const move = (e: PointerEvent) => {
      const s = sectorAt(sectors, cx, cy, e.clientX, e.clientY);
      const k = s === "center" ? null : s;
      if (k !== hoverRef.current) {
        hoverRef.current = k;
        setHover(k);
        if (k) haptic.tick();
      }
    };
    const up = (e: PointerEvent) => {
      const s = sectorAt(sectors, cx, cy, e.clientX, e.clientY);
      setDragging(false);
      setHover(null);
      hoverRef.current = null;
      if (s && s !== "center") {
        haptic.strong();
        onPick(s);
      }
      // released in centre or outside → stay open in tap mode
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [dragging, sectors, cx, cy, onPick]);

  return (
    <div
      className="fixed inset-0 z-50 bg-background/40"
      style={{ touchAction: "none" }}
      onPointerDown={(e) => {
        if (dragging) return;
        const s = sectorAt(sectors, cx, cy, e.clientX, e.clientY);
        if (s === null) onClose();
      }}
    >
      <div className="anim-pop absolute" style={{ left: cx - R, top: cy - R, width: R * 2, height: R * 2 }}>
        <svg width={R * 2} height={R * 2} className="absolute inset-0 text-ink" fill="none" stroke="currentColor" strokeLinecap="round">
          <defs>
            <pattern id="rm-h" patternUnits="userSpaceOnUse" width="5" height="5" patternTransform="rotate(45)">
              <line x1="0" y1="0" x2="0" y2="5" stroke="currentColor" strokeWidth="1.1" />
            </pattern>
          </defs>
          <circle cx={R} cy={R} r={R - 3} fill="var(--card)" strokeWidth={2} />
          <circle cx={R + 0.8} cy={R - 0.6} r={R - 6} strokeWidth={1} opacity={0.5} />
          {sectors.map((s) => (
            <path
              key={s.key}
              d={wedge(s.angle, s.span)}
              fill={hover === s.key ? "url(#rm-h)" : "transparent"}
              strokeWidth={1.4}
              opacity={s.disabled ? 0.35 : 1}
              onClick={() => {
                if (s.disabled) return;
                haptic.tap();
                onPick(s.key);
              }}
              style={{ cursor: s.disabled ? "default" : "pointer" }}
            />
          ))}
          <circle cx={R} cy={R} r={R0} fill="var(--card)" strokeWidth={2} />
        </svg>
        {sectors.map((s) => {
          const [px, py] = polar(s.angle, (R0 + R) / 2 + 2);
          return (
            <div
              key={s.key}
              className="pointer-events-none absolute flex items-center justify-center font-hand text-3xl text-ink transition-transform"
              style={{
                left: px - 20,
                top: py - 20,
                width: 40,
                height: 40,
                opacity: s.disabled ? 0.3 : 1,
                transform: hover === s.key ? "scale(1.3)" : undefined,
              }}
            >
              {s.content}
            </div>
          );
        })}
        <div
          className="absolute flex items-center justify-center font-hand text-3xl text-ink"
          style={{ left: R - R0, top: R - R0, width: R0 * 2, height: R0 * 2 }}
          onClick={onClose}
        >
          {center}
        </div>
      </div>
    </div>
  );
}

export const DIGIT_SECTORS_ORDER = ["1", "2", "3", "5", "7", "0", "9", "8", "6", "4"];
