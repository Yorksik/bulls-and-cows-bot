import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement> & { size?: number };

function Svg({ size = 28, children, ...rest }: P) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...rest}
    >
      {children}
    </svg>
  );
}

const hatchId = (n: string) => `h-${n}`;
function Hatch({ id, angle = 45, gap = 3 }: { id: string; angle?: number; gap?: number }) {
  return (
    <defs>
      <pattern id={id} patternUnits="userSpaceOnUse" width={gap} height={gap} patternTransform={`rotate(${angle})`}>
        <line x1="0" y1="0" x2="0" y2={gap} stroke="currentColor" strokeWidth={0.8} />
      </pattern>
    </defs>
  );
}

export const IconBack = (p: P) => (
  <Svg {...p}>
    <path d="M26 16.5 C19 16 12 16.2 6.5 16" />
    <path d="M12.5 9.5 C10 12 8 14 6 16.2 C8.5 18.5 10.5 20.5 12.8 23" />
    <path d="M25.5 15.4 C19 15.2 13 15.4 8 15.3" opacity={0.5} />
  </Svg>
);

export const IconDots = (p: P) => (
  <Svg {...p}>
    {[8, 16, 24].map((x) => (
      <path key={x} d={`M${x - 1.6},16 a1.7,1.8 0 1,0 3.3,0.2 a1.7,1.7 0 1,0 -3.3,-0.2`} fill="currentColor" />
    ))}
  </Svg>
);

export const IconQuestion = (p: P) => (
  <Svg {...p}>
    <path d="M16 3.5 C23.5 3.2 28.6 9 28.4 16.3 C28.2 23.4 22.8 28.6 15.8 28.4 C8.6 28.2 3.4 22.6 3.6 15.6 C3.9 8.8 9.4 3.9 16.6 3.8" />
    <path d="M11.8 12.5 C12 9.5 14 8.3 16.3 8.4 C19 8.6 20.4 10.4 20.1 12.6 C19.8 14.8 16.2 15.6 16.1 18.6" />
    <path d="M16 22.6 l0.3 0.6" strokeWidth={2.6} />
  </Svg>
);

export const IconFriends = (p: P) => (
  <Svg {...p}>
    <path d="M11 6.2 c3 -0.2 4.6 2 4.4 4.6 c-0.2 2.7 -2.2 4.3 -4.5 4.2 c-2.6 -0.1 -4.2 -2.1 -4 -4.6 c0.2 -2.4 1.9 -4.1 4.3 -4.2" />
    <path d="M3.5 26.5 c0.3 -5.6 3.3 -8.6 7.6 -8.7 c4.3 0 7.2 3 7.5 8.6" />
    <path d="M21.5 8.3 c2.5 -0.1 3.9 1.7 3.8 3.9 c-0.1 2.2 -1.8 3.6 -3.8 3.5" />
    <path d="M20.8 18.4 c3.7 0.1 6.6 2.6 7.3 7.8" />
  </Svg>
);

export const IconStats = (p: P) => (
  <Svg {...p}>
    <Hatch id={hatchId("st")} />
    <path d="M3.5 27.5 C12 27.2 20 27.6 28.6 27.3" />
    <path d="M6 27 L6.2 17 L10.4 16.8 L10.3 27" fill={`url(#${hatchId("st")})`} />
    <path d="M13.5 27 L13.6 9 L18 9.2 L17.8 27" fill={`url(#${hatchId("st")})`} />
    <path d="M21.2 27 L21.3 13.5 L25.6 13.4 L25.4 27" fill={`url(#${hatchId("st")})`} />
  </Svg>
);

export const IconChat = (p: P) => (
  <Svg {...p}>
    <path d="M5 7.2 C11 6.6 21 6.4 27 7 C28 11 28.1 16 27.3 20.4 C22 21 16 21 12.2 21 L6.5 26.2 L7.6 20.8 C6 20.6 5 20.4 4.6 20 C4 15.5 4.2 11 5 7.2 Z" />
    <path d="M9.5 12 C14 11.8 19 11.9 22.5 12" opacity={0.6} />
    <path d="M9.5 15.8 C13 15.6 16 15.7 18.5 15.8" opacity={0.6} />
  </Svg>
);

export const IconGame = (p: P) => (
  <Svg {...p}>
    <path d="M7 5.5 C7.3 12 7.2 20 7 26.6 C14 22.7 20 19.4 26.5 16 C20 12.6 13.8 9 7 5.5 Z" />
    <path d="M9.2 9.4 C9.4 14 9.3 18 9.2 22.8 C14 20.2 18.5 18 22.4 16 C18 13.6 13.6 11.6 9.2 9.4 Z" opacity={0.5} />
  </Svg>
);

const SEND_ARROW =
  "M4 12.6 C10 12.4 15 12.5 18.2 12.3 L17.8 6.2 C21.6 9.6 25 12.6 28.4 16.1 C25 19.4 21.6 22.6 17.9 26 L18.2 19.8 C13.6 19.6 9 19.7 4.2 19.8 C3.8 17.4 3.8 15 4 12.6 Z";
// Slanted pen strokes from the tail to the tip; each value is x + y along its stroke.
const SEND_HATCH = [18, 21.6, 25.2, 28.8, 32.4, 36, 39.6, 43.2];

/** when it turns active the pen hatches it stroke by stroke */
export const IconSendArrow = ({ active, ...p }: P & { active?: boolean }) => (
  <Svg {...p}>
    <clipPath id={hatchId("sa")}>
      <path d={SEND_ARROW} />
    </clipPath>
    {active && (
      <g data-testid="send-hatch" clipPath={`url(#${hatchId("sa")})`}>
        {SEND_HATCH.map((c, i) => {
          const [top, bottom] = c < 24 ? [12, 20] : [6, 26];
          return (
            <path key={c} d={`M${c - top} ${top} L${c - bottom} ${bottom}`} pathLength={1} strokeWidth={1.1} strokeLinecap="butt"
              style={{ strokeDasharray: "1 1.2", animation: `strike-in 170ms ease-out ${i * 55}ms both` }} />
          );
        })}
      </g>
    )}
    <path d={SEND_ARROW} />
    <path d="M5.3 13.8 C10 13.6 14 13.7 19.4 13.5 L19.3 9" opacity={0.5} />
  </Svg>
);

export const IconPlusPerson = (p: P) => (
  <Svg {...p}>
    <path d="M12 6 c3 -0.2 4.6 2 4.4 4.6 c-0.2 2.7 -2.2 4.3 -4.5 4.2 c-2.6 -0.1 -4.2 -2.1 -4 -4.6 c0.2 -2.4 1.9 -4.1 4.3 -4.2" />
    <path d="M4 26.5 c0.3 -5.6 3.3 -8.6 7.6 -8.7 c4.3 0 7.2 3 7.5 8.6" />
    <path d="M24.5 9 L24.4 18.6 M19.8 13.8 L29 13.7" />
  </Svg>
);

export const IconTrash = (p: P) => (
  <Svg {...p}>
    <path d="M5 8.6 C12 8.2 20 8.3 27 8.5" />
    <path d="M12.5 8 C12.6 5.6 13.4 4.6 16 4.6 C18.6 4.6 19.4 5.6 19.4 8" />
    <path d="M7.6 9 C8 15 8.4 21 9.2 27.2 C14 27.6 18 27.5 22.8 27.1 C23.6 21 24 15 24.4 9" />
    <path d="M12.8 13 L13.2 23 M16 13 L16 23 M19.2 13 L18.8 23" opacity={0.6} />
  </Svg>
);

export const IconCheck = (p: P) => (
  <Svg {...p}>
    <path d="M5 16.8 C7.8 19.2 10.4 21.8 12.8 24.8 C17 17.6 21.8 11.2 27.6 6" />
    <path d="M6.2 17.4 C8.8 19.8 11 22.2 13.2 25" opacity={0.5} />
  </Svg>
);

export const IconCrown = (p: P) => (
  <Svg {...p}>
    <Hatch id={hatchId("cr")} />
    <path d="M4.5 23.5 L3.6 9.5 L10.5 15.5 L16 6 L21.6 15.4 L28.4 9.4 L27.4 23.4 C20 23.9 12 23.9 4.5 23.5 Z" fill={`url(#${hatchId("cr")})`} />
    <path d="M5 27 C12 26.6 20 26.7 27 27" />
  </Svg>
);

export const IconWhiteFlag = (p: P) => (
  <Svg {...p}>
    <path d="M7 3.5 C7.2 12 7.1 20 7.3 29" />
    <path d="M7.3 5.5 C12 3.6 16 7.8 20.5 6.2 C23 5.4 25 5 27 5.6 C26.2 9.6 26.4 13 27 16.6 C22 15.4 19 19.4 14 17.8 C11.6 17 9.4 17 7.4 17.6" />
  </Svg>
);

export const IconPencil = (p: P) => (
  <Svg {...p}>
    <Hatch id={hatchId("pn")} />
    <path d="M6 26 L7.4 20.2 L21.6 6 C23 4.8 25 4.8 26.4 6.2 C27.6 7.6 27.6 9.4 26.2 10.8 L12 25 Z" fill={`url(#${hatchId("pn")})`} />
    <path d="M6 26 L11.8 24.8" />
    <path d="M19.2 8.4 L23.8 13" />
  </Svg>
);

export const IconUndo = (p: P) => (
  <Svg {...p}>
    <path d="M9.5 10.5 C12.6 7.4 17.6 6.8 21.4 9 C25.6 11.6 26.8 17 24.4 21.2 C22 25.4 16.2 26.8 12 24.4" />
    <path d="M8.6 4.6 L9.2 11 L15.6 10.6" />
  </Svg>
);

export const IconStar = (p: P) => (
  <Svg {...p}>
    <path d="M16 3.5 L19.6 11.6 L28.4 12.4 L21.8 18.2 L23.8 27 L16 22.4 L8.2 27.2 L10.2 18.4 L3.6 12.6 L12.4 11.6 Z" />
  </Svg>
);

export const IconPlane = (p: P) => (
  <Svg {...p}>
    <Hatch id={hatchId("pl")} />
    <path d="M3.6 15.2 L28.4 4.4 L22.6 27.4 L15.6 19.4 Z" fill={`url(#${hatchId("pl")})`} />
    <path d="M15.6 19.4 L28.2 4.6 M15.4 19.6 L14.6 26.6 L18.6 22.6" />
  </Svg>
);

export const IconSun = (p: P) => (
  <Svg {...p}>
    <path d="M16 10.4 c3.2 -0.1 5.6 2.4 5.5 5.6 c-0.1 3.2 -2.5 5.5 -5.6 5.4 c-3 -0.1 -5.4 -2.6 -5.3 -5.6 c0.1 -3 2.4 -5.3 5.6 -5.4" />
    {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => {
      const r = (a * Math.PI) / 180;
      return (
        <path
          key={a}
          d={`M${(16 + Math.cos(r) * 8.5).toFixed(1)},${(16 + Math.sin(r) * 8.5).toFixed(1)} L${(16 + Math.cos(r) * 12.5).toFixed(1)},${(16 + Math.sin(r) * 12.5).toFixed(1)}`}
        />
      );
    })}
  </Svg>
);

export const IconMoon = (p: P) => (
  <Svg {...p}>
    <Hatch id={hatchId("mn")} />
    <path d="M20 4.4 C13 5 8 10.4 8.4 17.2 C8.8 23.6 14.4 28.4 21 27.6 C24 27.2 26.2 25.8 27.6 24 C21 24.2 16 19.4 16 13.2 C16 9.6 17.6 6.4 20 4.4 Z" fill={`url(#${hatchId("mn")})`} />
  </Svg>
);

export const IconAuto = (p: P) => (
  <Svg {...p}>
    <Hatch id={hatchId("au")} />
    <path d="M16 4 C23 4 28 9.4 28 16 C28 22.6 22.8 28 16 28 C9.2 28 4 22.6 4 16 C4 9.4 9.2 4 16 4" />
    <path d="M16 4.4 C22.6 4.6 27.6 9.6 27.6 16 C27.6 22.4 22.6 27.4 16.2 27.6 Z" fill={`url(#${hatchId("au")})`} />
  </Svg>
);

// Hand-drawn flags with hatching (pen only).
export function Flag({ lang, size = 34 }: { lang: string; size?: number }) {
  const id = `fl-${lang}`;
  const frame = "M2.5 6.4 C11 5.8 21 6 29.6 6.6 C29.8 13 29.6 19.6 29.4 25.6 C21 26.2 11 26 2.6 25.4 C2.2 19 2.3 12.6 2.5 6.4 Z";
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" aria-label={lang}>
      <defs>
        <pattern id={`${id}-r`} patternUnits="userSpaceOnUse" width="1.8" height="1.8" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="1.8" stroke="var(--pen-red)" strokeWidth="1" />
        </pattern>
        <pattern id={`${id}-b`} patternUnits="userSpaceOnUse" width="1.8" height="1.8" patternTransform="rotate(-40)">
          <line x1="0" y1="0" x2="0" y2="1.8" stroke="var(--pen-blue)" strokeWidth="1" />
        </pattern>
        <clipPath id={`${id}-c`}>
          <path d={frame} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${id}-c)`} stroke="none">
        {lang === "ru" && (<>
          <rect x="0" y="12.6" width="32" height="6.8" fill={`url(#${id}-b)`} />
          <rect x="0" y="19.4" width="32" height="8" fill={`url(#${id}-r)`} />
        </>)}
        {lang === "nl" && (<>
          <rect x="0" y="4" width="32" height="8.8" fill={`url(#${id}-r)`} />
          <rect x="0" y="19.4" width="32" height="8" fill={`url(#${id}-b)`} />
        </>)}
        {lang === "fr" && (<>
          <rect x="0" y="0" width="12.6" height="32" fill={`url(#${id}-b)`} />
          <rect x="19.6" y="0" width="13" height="32" fill={`url(#${id}-r)`} />
        </>)}
        {lang === "en" && <rect x="0" y="0" width="32" height="32" fill={`url(#${id}-b)`} />}
      </g>
      {lang === "en" && (
        <g clipPath={`url(#${id}-c)`}>
          <path d="M2 6 L30 26 M30 6 L2 26" strokeWidth={3.4} stroke="var(--paper)" />
          <path d="M2 6 L30 26 M30 6 L2 26" strokeWidth={1.3} stroke="var(--pen-red)" />
          <path d="M16 5 L16.2 27 M2 16 L30 16.2" strokeWidth={5.6} stroke="var(--paper)" />
          <path d="M16 5 L16.2 27 M2 16 L30 16.2" strokeWidth={2.6} stroke="var(--pen-red)" />
        </g>
      )}
      {lang === "ru" && <path d="M2.6 12.6 C12 12.2 20 12.4 29.6 12.7 M2.6 19.4 C12 19 20 19.3 29.5 19.5" strokeWidth={1} />}
      {lang === "nl" && <path d="M2.6 12.8 C12 12.4 20 12.6 29.6 12.9 M2.6 19.4 C12 19 20 19.3 29.5 19.5" strokeWidth={1} />}
      {lang === "fr" && <path d="M12.6 6 C12.8 13 12.6 19 12.8 26 M19.6 6.4 C19.4 13 19.6 19 19.4 25.8" strokeWidth={1} />}
      <path d={frame} />
      <path d="M3.4 7.4 C12 6.9 21 7.1 28.8 7.6" opacity={0.5} strokeWidth={1} />
      <text
        x="16"
        y="22.6"
        textAnchor="middle"
        stroke="var(--paper)"
        strokeWidth={3}
        paintOrder="stroke"
        fill="currentColor"
        fontWeight="700"
        fontSize="19"
        fontFamily="'Caveat', cursive"
        fontStyle="italic"
      >
        {lang}
      </text>
    </svg>
  );
}

// Chat sticker: a pen-drawn thumb, turned over for "thumbs down".
export const IconThumb = ({ down, ...p }: P & { down?: boolean }) => (
  <Svg {...p}>
    <Hatch id={hatchId("thumb")} />
    <g transform={down ? "rotate(180 16 16)" : undefined}>
      <path d="M4.5 14.2 C6.5 14 9 14 11 14.3 C11.3 18 11.2 22.5 10.9 26.4 C8.8 26.6 6.5 26.6 4.6 26.3 C4.3 22.4 4.2 18 4.5 14.2" fill={`url(#${hatchId("thumb")})`} />
      <path d="M11 14.5 C13.5 12 15.5 8.5 16 5 C16.2 3.6 18.8 3.4 19.6 5.4 C20.4 7.6 19.6 10.6 18.8 13 C21.5 12.8 24.5 12.8 26 13.4 C27.8 14.2 27.6 16.6 26 17.2 C27.4 18 27.2 20.4 25.6 20.9 C26.6 21.8 26.2 23.8 24.8 24.3 C25.4 25.4 24.6 27 23 27.1 C19.5 27.4 14.5 27.3 11 26" />
      <path d="M26 17.2 C24 17.3 22.5 17.2 21 17.1 M25.6 20.9 C23.8 21 22.4 20.9 21.2 20.8 M24.8 24.3 C23.4 24.4 22.2 24.3 21.2 24.2" strokeWidth={1.2} opacity={0.7} />
    </g>
  </Svg>
);
