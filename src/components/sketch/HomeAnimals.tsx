import { useId } from "react";
import bullCow from "@/assets/bull-cow.png";

// All coordinates refer to the original drawing, so the pieces stay aligned at any size.
const EYES = [
  { name: "bull-left", cx: 342, cy: 205, rx: 23, ry: 29, animal: "bull" },
  { name: "bull-right", cx: 433, cy: 194, rx: 22, ry: 29, animal: "bull" },
  { name: "cow-left", cx: 600, cy: 246, rx: 19, ry: 25, animal: "cow" },
  { name: "cow-right", cx: 691, cy: 261, rx: 22, ry: 27, animal: "cow" },
];
const EARS = [
  { name: "bull", root: "286px 211px", path: "M288 176 Q237 172 173 219 Q187 248 229 248 Q265 246 287 220 Z" },
  { name: "cow", root: "742px 237px", path: "M744 211 Q794 190 858 236 Q829 276 786 277 Q755 272 742 249 Z" },
];

// The white gap traced between the two characters: left of it is the bull, right of it the cow,
// so each of them can walk in on its own without tearing the other one.
const GAP = "M569 0 L570.3 12 L570.4 24 L569.5 36 L567.7 48 L566.7 60 L566.7 72 L567.1 84 L566.7 96 L562.6 108 L565.3 120 L560 132 L561.7 144 L558.5 156 L555.1 168 L551.3 180 L547.1 192 L543.2 204 L540.2 216 L538.2 228 L536 240 L533.4 252 L531 264 L531.5 276 L534.5 288 L530.1 300 L533.3 312 L529.1 324 L529.3 336 L529.5 348 L529.9 360 L530.6 372 L531.4 384 L532 396 L532.5 408 L532.9 420 L533 432 L532.4 444 L531.6 456 L530.7 468 L529.9 480 L529 492 L528.5 504 L528.1 516 L527.7 528 L527.6 540 L527.8 552 L528.3 564 L528.9 576 L529.5 588 L529.8 600 L530.2 612 L530.6 624 L531 636 L530.9 648 L531.8 660 L532.6 672 L533.3 684 L533.5 696 L534 708 L534.5 720 L534.7 732 L534.9 744 L535.1 756 L535.1 768";
const BULL_SIDE = `${GAP} L0 768 L0 0 Z`;
const COW_SIDE = `${GAP} L1024 768 L1024 0 Z`;

export function HomeAnimals() {
  const id = useId();
  const drawing = `#${id}-drawing`;
  const body = `url(#${id}-body)`;
  return (
    <svg data-testid="home-animals" aria-hidden="true" viewBox="0 0 1024 768" width="1024" height="768" className="home-animals sketch-img min-h-0 w-72 max-w-full shrink">
      <defs>
        <image id={`${id}-drawing`} href={bullCow} width="1024" height="768" />
        {EYES.map((eye) => (
          <clipPath key={eye.name} id={`${id}-${eye.name}`}>
            <ellipse cx={eye.cx} cy={eye.cy} rx={eye.rx} ry={eye.ry} />
          </clipPath>
        ))}
        {EARS.map((ear) => (
          <clipPath key={ear.name} id={`${id}-ear-${ear.name}`}><path d={ear.path} /></clipPath>
        ))}
        <clipPath id={`${id}-bull`}><path d={BULL_SIDE} /></clipPath>
        <clipPath id={`${id}-cow`}><path d={COW_SIDE} /></clipPath>
        <mask id={`${id}-body`} maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="768">
          <rect width="1024" height="768" fill="white" />
          <g fill="black">
            {EYES.map((eye) => <ellipse key={eye.name} cx={eye.cx} cy={eye.cy} rx={eye.rx} ry={eye.ry} />)}
            {EARS.map((ear) => <path key={ear.name} d={ear.path} />)}
          </g>
        </mask>
      </defs>
      {/* Use the drawing's own paper/ink palette before the shared dark-theme filter. */}
      <rect width="1024" height="768" fill="white" />
      {(["bull", "cow"] as const).map((animal) => (
        <g key={animal} clipPath={`url(#${id}-${animal})`} className={`animal-approach animal-approach-${animal}`}>
          <use href={drawing} mask={body} />
          {EARS.filter((ear) => ear.name === animal).map((ear) => (
            <g key={ear.name} data-animal-ear={ear.name} className={`animal-ear animal-ear-${ear.name}`} style={{ transformOrigin: ear.root }}>
              <use href={drawing} clipPath={`url(#${id}-ear-${ear.name})`} />
            </g>
          ))}
          {EYES.filter((eye) => eye.animal === animal).map((eye) => (
            <g key={eye.name}>
              <g data-animal-eye={eye.name} className={`animal-eye animal-eye-${eye.animal}`} style={{ transformOrigin: `${eye.cx}px ${eye.cy}px` }}>
                <use href={drawing} clipPath={`url(#${id}-${eye.name})`} />
              </g>
              <path className={`animal-lid animal-lid-${eye.animal}`} d={`M${eye.cx - eye.rx} ${eye.cy - 2} Q${eye.cx} ${eye.cy + 10} ${eye.cx + eye.rx} ${eye.cy - 2}`} fill="none" stroke="#152b9c" strokeWidth="3" strokeLinecap="round" />
            </g>
          ))}
        </g>
      ))}
    </svg>
  );
}
