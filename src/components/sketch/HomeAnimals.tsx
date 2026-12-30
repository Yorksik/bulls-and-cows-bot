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

export function HomeAnimals() {
  const id = useId();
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
      <use href={`#${id}-drawing`} mask={`url(#${id}-body)`} />
      {EARS.map((ear) => (
        <g key={ear.name} data-animal-ear={ear.name} className={`animal-ear animal-ear-${ear.name}`} style={{ transformOrigin: ear.root }}>
          <use href={`#${id}-drawing`} clipPath={`url(#${id}-ear-${ear.name})`} />
        </g>
      ))}
      {EYES.map((eye) => (
        <g key={eye.name}>
          <g data-animal-eye={eye.name} className={`animal-eye animal-eye-${eye.animal}`} style={{ transformOrigin: `${eye.cx}px ${eye.cy}px` }}>
            <use href={`#${id}-drawing`} clipPath={`url(#${id}-${eye.name})`} />
          </g>
          <path className={`animal-lid animal-lid-${eye.animal}`} d={`M${eye.cx - eye.rx} ${eye.cy - 2} Q${eye.cx} ${eye.cy + 10} ${eye.cx + eye.rx} ${eye.cy - 2}`} fill="none" stroke="#152b9c" strokeWidth="3" strokeLinecap="round" />
        </g>
      ))}
    </svg>
  );
}