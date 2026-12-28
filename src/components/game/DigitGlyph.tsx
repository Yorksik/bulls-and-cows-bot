import type { Mark } from "@/lib/game";
import { cn } from "@/lib/utils";

// Digit with hand-drawn mark: no = struck, yes = ringed, maybe = "?", place = star + underline.
// `strike` (ms) makes the "no" stroke draw itself after that delay instead of simply appearing.
export function DigitGlyph({ d, mark, className, strike }: { d: string; mark?: Mark | undefined; className?: string; strike?: number | undefined }) {
  const drawn = strike === undefined ? undefined : { strokeDasharray: "1 1.2", animation: `strike-in 220ms ease-out ${strike}ms both` };
  const pen = drawn ? { pathLength: 1, style: drawn } : {};
  return (
    <span className={cn("relative inline-flex h-full w-full items-center justify-center font-hand", className)}>
      <span className={cn(mark === "no" && "opacity-50")} style={mark === "no" && strike !== undefined ? { animation: `strike-dim 220ms ease-out ${strike}ms both` } : undefined}>{d}</span>
      {mark && (
        <svg viewBox="0 0 40 40" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" fill="none" stroke="currentColor" strokeLinecap="round">
          {mark === "no" && (
            <>
              <path d="M9 30 C16 22 24 16 31 9" strokeWidth={2.4} className="text-destructive" stroke="var(--destructive)" {...pen} />
              <path d="M10 31.5 C17 24 24 18 32 10.5" strokeWidth={1} stroke="var(--destructive)" opacity={0.6} {...pen} />
            </>
          )}
          {mark === "yes" && (
            <>
              <path d="M20 7 C28 7 33 13 32.6 20.4 C32.2 27.6 26.6 32.6 19.6 32.4 C12.4 32.2 7.4 26.6 7.6 19.6 C7.8 12.6 13 7.6 21.4 7.8" strokeWidth={2} stroke="var(--bull)" />
            </>
          )}
          {mark === "maybe" && (
            <text x="33" y="12" fontSize="14" fill="var(--cow)" stroke="none" textAnchor="middle" style={{ fontFamily: "var(--font-hand)", fontWeight: 700 }}>
              ?
            </text>
          )}
          {mark === "place" && (
            <>
              <path d="M33 2.5 L34.6 6.6 L39 7 L35.6 9.8 L36.6 14 L33 11.7 L29.4 14 L30.4 9.8 L27 7 L31.4 6.6 Z" stroke="var(--bull)" fill="var(--bull)" strokeWidth={0.8} />
              <path d="M10 33.5 C17 32.6 23 33 30 33.2" strokeWidth={2.2} stroke="var(--bull)" />
            </>
          )}
        </svg>
      )}
    </span>
  );
}

export function MarkIcon({ mark, digit }: { mark: Mark | "cancel"; digit: string }) {
  return (
    <svg width="34" height="34" viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      {mark === "cancel" && (
        <>
          <path d="M12 13 C15.6 9.4 21.4 8.6 25.8 11.2 C30.6 14.2 32 20.4 29.2 25.2 C26.4 30 19.8 31.6 15 28.8" strokeWidth={2} />
          <path d="M11 6.4 L11.6 13.8 L19 13.4" strokeWidth={2} />
        </>
      )}
      {mark === "no" && (
        <>
          <text x="20" y="28" fontSize="22" textAnchor="middle" fill="currentColor" stroke="none" style={{ fontFamily: "var(--font-hand)" }} opacity={0.6}>{digit}</text>
          <path d="M9 31 C16 23 24 16 31 9" strokeWidth={2.4} stroke="var(--destructive)" />
        </>
      )}
      {mark === "yes" && (
        <>
          <text x="20" y="28" fontSize="22" textAnchor="middle" fill="currentColor" stroke="none" style={{ fontFamily: "var(--font-hand)" }}>{digit}</text>
          <path d="M20 6 C28 6 33.4 12.6 33 20.4 C32.6 28 26.6 33.4 19.6 33.2 C12 33 6.6 27 6.8 19.6 C7 12.4 12.6 6.6 21.4 6.8" strokeWidth={2} stroke="var(--bull)" />
        </>
      )}
      {mark === "maybe" && (
        <>
          <text x="17" y="28" fontSize="22" textAnchor="middle" fill="currentColor" stroke="none" style={{ fontFamily: "var(--font-hand)" }}>{digit}</text>
          <text x="31" y="17" fontSize="18" textAnchor="middle" fill="var(--cow)" stroke="none" style={{ fontFamily: "var(--font-hand)", fontWeight: 700 }}>?</text>
        </>
      )}
      {mark === "place" && (
        <>
          <text x="17" y="27" fontSize="22" textAnchor="middle" fill="currentColor" stroke="none" style={{ fontFamily: "var(--font-hand)" }}>{digit}</text>
          <path d="M31 4 L32.8 8.6 L37.6 9 L34 12 L35 16.6 L31 14.2 L27 16.6 L28 12 L24.4 9 L29.2 8.6 Z" fill="var(--bull)" stroke="var(--bull)" strokeWidth={0.8} />
          <path d="M8 32.5 C15 31.6 21 32 27 32.2" strokeWidth={2.2} stroke="var(--bull)" />
        </>
      )}
    </svg>
  );
}
