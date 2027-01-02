import { useId } from "react";

// Same em-box pen paths used for digits on the playing field.
export const WRITE_PATHS: Record<string, string> = {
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

/** Stable text metrics; only the ink is revealed, never the surrounding layout. */
export function PenNumber({ value, animate, delay = 0 }: { value: number; animate: boolean; delay?: number }) {
  const id = "score-" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const text = String(value);
  const path = WRITE_PATHS[text];
  if (!animate || !path) return <span>{text}</span>;
  return <span data-testid="pen-number" aria-label={text} className="relative inline-block">
    <span aria-hidden style={{ animation: `score-complete 1ms linear ${delay + 300}ms both` }} className="score-complete">{text}</span>
    <svg aria-hidden viewBox="0 0 100 100" className="score-writing pointer-events-none absolute left-1/2 top-1/2 size-[1em] -translate-x-1/2 -translate-y-1/2 overflow-visible" style={{ animation: `score-hide 1ms linear ${delay + 300}ms both` }}>
      <defs><mask id={id} maskUnits="userSpaceOnUse" x="-50" y="-50" width="200" height="200">
        <path d={path} fill="none" stroke="white" strokeWidth="30" strokeLinecap="round" strokeLinejoin="round" pathLength="1" style={{ strokeDasharray: "1 1.2", animation: `strike-in 300ms ease-in-out ${delay}ms both` }} />
      </mask></defs>
      <text x="50" y="83" fontSize="100" textAnchor="middle" fill="currentColor" mask={`url(#${id})`}>{text}</text>
    </svg>
  </span>;
}