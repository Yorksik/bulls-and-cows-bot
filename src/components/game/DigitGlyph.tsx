import { useEffect, useId, useState, type CSSProperties } from "react";
import type { Mark } from "@/lib/game";
import { cn } from "@/lib/utils";

const WRITE_MS = 300;
// Where the pen goes when it writes each digit, in a 100-unit em box (baseline at 83).
// Drawn as a fat stroke inside a mask, so the real glyph shows up along the pen's way.
const WRITE_PATHS: Record<string, string> = {
  "0": "M50 22 C34 22 30 44 32 62 C34 80 44 85 52 84 C66 83 70 62 68 44 C66 28 60 22 50 22",
  "1": "M36 40 L52 24 L52 84",
  "2": "M34 38 C38 20 66 20 64 38 C62 52 44 66 32 82 L70 80",
  "3": "M34 28 C50 18 68 26 60 40 C56 48 46 50 46 51 C66 52 70 70 56 80 C48 85 38 82 32 76",
  "4": "M56 24 L32 62 L72 60 L60 60 L60 36 L60 84",
  "5": "M66 24 L40 26 L36 50 C52 42 68 52 64 68 C60 84 42 84 32 76",
  "6": "M62 24 C42 34 32 56 36 72 C40 86 62 84 64 68 C64 54 46 50 36 64",
  "7": "M32 26 L68 24 L44 84",
  "8": "M50 51 C30 40 36 22 50 22 C64 22 70 40 50 51 C28 62 34 84 50 84 C66 84 72 62 50 51",
  "9": "M64 40 C60 22 36 24 36 42 C36 56 58 54 64 38 L60 84",
};

// a stroke that draws itself from its start
const pen = (ms: number, delay: number): { pathLength: number; style: CSSProperties } => ({
  pathLength: 1,
  style: { strokeDasharray: "1 1.2", animation: `strike-in ${ms}ms ease-out ${delay}ms both` },
});
// something small that pops onto the paper
const pop = (delay: number): CSSProperties => ({
  transformBox: "fill-box",
  transformOrigin: "center",
  animation: `mark-pop 220ms ease-out ${delay}ms both`,
});

// The "maybe" sign: a filled pen shape in the same spot and of the same height as the "place" star.
function QuestionMark() {
  return (
    <g stroke="var(--cow)" fill="var(--cow)" strokeWidth={0.8} strokeLinecap="round" strokeLinejoin="round">
      <path d="M28.7 6.3 C28.7 3.7 30.6 2.5 33.1 2.5 C35.9 2.5 37.6 3.8 37.5 5.9 C37.4 8.1 34.9 8.1 34.7 9.7 L31.9 9.6 C31.8 7.4 34.6 7.2 34.6 5.9 C34.6 5.1 34 4.9 33.1 4.9 C32.1 4.9 31.7 5.4 31.6 6.4 Z" />
      <path d="M33.3 11.8 C34.2 11.8 34.6 12.3 34.6 12.9 C34.6 13.6 34.1 14 33.3 14 C32.5 14 32 13.6 32 12.9 C32 12.3 32.5 11.8 33.3 11.8 Z" />
    </g>
  );
}

// The pen marks themselves. `delay` (ms) makes them draw in; without it they are simply there.
function MarkShape({ mark, delay }: { mark: Mark; delay?: number | undefined }) {
  const on = delay !== undefined;
  if (mark === "no") {
    // one thin stroke, drawn from the top down, that lies under the digit (see DigitGlyph), so the digit stays readable
    return <path d="M33 7 C25 15 15 24 7 32" strokeWidth={1.8} stroke="var(--destructive)" opacity={0.75} {...(on ? pen(260, delay) : {})} />;
  }
  if (mark === "yes") {
    return (
      <path d="M20 7 C28 7 33 13 32.6 20.4 C32.2 27.6 26.6 32.6 19.6 32.4 C12.4 32.2 7.4 26.6 7.6 19.6 C7.8 12.6 13 7.6 21.4 7.8" strokeWidth={2} stroke="var(--bull)" {...(on ? pen(320, delay) : {})} />
    );
  }
  if (mark === "maybe") {
    return (
      <g style={on ? pop(delay) : undefined}>
        <QuestionMark />
      </g>
    );
  }
  return (
    <>
      <path d="M10 33.5 C17 32.6 23 33 30 33.2" strokeWidth={2.2} stroke="var(--bull)" {...(on ? pen(180, delay) : {})} />
      <path d="M33 2.5 L34.6 6.6 L39 7 L35.6 9.8 L36.6 14 L33 11.7 L29.4 14 L30.4 9.8 L27 7 L31.4 6.6 Z" stroke="var(--bull)" fill="var(--bull)" strokeWidth={0.8} style={on ? pop(delay + 150) : undefined} />
    </>
  );
}

// Digit with hand-drawn mark: no = pale with a thin stroke under it, yes = ringed, maybe = "?", place = star + underline.
// A mark that changes while the digit is on screen is drawn in (and the old one fades out);
// marks already there are written together with a newly written digit.
// `strike` (ms) delays the "no" stroke, `write` makes the digit itself get written when it appears
// (a number is how long, in ms, the pen waits first — used to write a row digit after digit).
export function DigitGlyph({ d, mark, className, strike, write, reveal }: { d: string; mark?: Mark | undefined; className?: string; strike?: number | undefined; write?: boolean | number | undefined; reveal?: number | undefined }) {
  const [seen, setSeen] = useState<{ mark: Mark | undefined; prev: Mark | undefined; fresh: boolean }>({ mark, prev: undefined, fresh: false });
  if (seen.mark !== mark) setSeen({ mark, prev: seen.mark, fresh: true });
  const fresh = seen.mark === mark && seen.fresh;
  const prev = fresh && reveal === undefined ? seen.prev : undefined;
  const writeDelay = typeof write === "number" ? write : 0;
  const [writing, setWriting] = useState(write !== undefined && write !== false);
  const delay = reveal !== undefined ? undefined : strike ?? (writing ? writeDelay : fresh ? 0 : undefined);
  // The mark itself is unchanged during wiping; the visible slice follows the finger
  // in both directions, so its original shape returns without a timer restarting.
  const wipeStyle: CSSProperties | undefined = reveal === undefined ? undefined : { clipPath: `inset(-25% -25% -25% ${(1 - reveal) * 100}%)`, opacity: reveal === 0 ? 0 : 1 };
  useEffect(() => {
    if (!writing) return;
    const timer = window.setTimeout(() => setWriting(false), writeDelay + WRITE_MS + 40);
    return () => window.clearTimeout(timer);
  }, [writing, writeDelay]);
  const maskId = "w" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const path = WRITE_PATHS[d];

  // a struck digit turns pale (an opaque mix with the paper, so the stroke under it does not show through)
  const dimDelay = mark === "no" && delay !== undefined ? delay : 0;
  const frontMark = mark === "no" ? undefined : mark;
  const frontPrev = prev === "no" ? undefined : prev;

  return (
    <span data-digit={d} data-mark-reveal={reveal === undefined ? undefined : reveal.toFixed(3)} className={cn("relative inline-flex h-full w-full items-center justify-center font-hand", className)}>
      {(mark === "no" || prev === "no") && (
        <svg viewBox="0 0 40 40" style={wipeStyle} className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" fill="none" strokeLinecap="round">
          {prev === "no" && (
            <g key="out-no" className="mark-out" style={{ animation: "mark-out 160ms ease-out both" }}>
              <MarkShape mark="no" />
            </g>
          )}
          {mark === "no" && (
            <g key="no" data-mark="no">
              <MarkShape mark="no" delay={delay} />
            </g>
          )}
        </svg>
      )}
      <span data-struck={mark === "no" ? "" : undefined} className={cn("digit-ink relative", writing && path && "invisible")} style={{ transitionDelay: `${dimDelay}ms`, ...(reveal !== undefined ? { transitionProperty: "none", color: mark === "no" ? `color-mix(in oklab, currentColor ${100 - 40 * reveal}%, var(--paper))` : undefined } : {}) }}>{d}</span>
      {writing && path && (
        <span aria-hidden data-testid="digit-writing" className="pointer-events-none absolute left-1/2 top-1/2 size-[1em] -translate-x-1/2 -translate-y-1/2">
          <svg viewBox="0 0 100 100" className="h-full w-full overflow-visible">
            <mask id={maskId} maskUnits="userSpaceOnUse" x={-50} y={-50} width={200} height={200}>
              <path d={path} fill="none" stroke="#fff" strokeWidth={30} strokeLinecap="round" strokeLinejoin="round" pathLength={1}
                style={{ strokeDasharray: "1 1.2", animation: `strike-in ${WRITE_MS}ms ease-in-out ${writeDelay}ms both` }} />
            </mask>
            <text x={50} y={83} fontSize={100} textAnchor="middle" fill="currentColor" mask={`url(#${maskId})`}>{d}</text>
          </svg>
        </span>
      )}
      {(frontMark || frontPrev) && (
        <svg viewBox="0 0 40 40" style={wipeStyle} className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" fill="none" stroke="currentColor" strokeLinecap="round">
          {frontPrev && (
            <g key={"out-" + frontPrev} className="mark-out" style={{ animation: "mark-out 160ms ease-out both" }}>
              <MarkShape mark={frontPrev} />
            </g>
          )}
          {frontMark && (
            <g key={frontMark} data-mark={frontMark}>
              <MarkShape mark={frontMark} delay={delay} />
            </g>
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
          <path d="M7 33 C15 25 25 15 33 7" strokeWidth={1.8} stroke="var(--destructive)" opacity={0.75} />
          <text x="20" y="28" fontSize="22" textAnchor="middle" fill="color-mix(in oklab, currentColor 60%, var(--paper))" stroke="none" style={{ fontFamily: "var(--font-hand)" }}>{digit}</text>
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
          <text x="17" y="27" fontSize="22" textAnchor="middle" fill="currentColor" stroke="none" style={{ fontFamily: "var(--font-hand)" }}>{digit}</text>
          <g transform="translate(-5 1.4) scale(1.09)">
            <QuestionMark />
          </g>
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
