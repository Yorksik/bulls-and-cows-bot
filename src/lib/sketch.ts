// Deterministic "wobbly pen" path generators. Coordinates in a 100x100 box.
function hash(str: string) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function rng(seed: string) {
  let a = hash(seed);
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const f = (n: number) => n.toFixed(1);

export function wobblyLine(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  r: () => number,
  j = 1.6,
) {
  const jx = () => (r() - 0.5) * j * 2;
  const mx = (x1 + x2) / 2 + jx();
  const my = (y1 + y2) / 2 + jx();
  return `M${f(x1 + jx())},${f(y1 + jx())} Q${f(mx)},${f(my)} ${f(x2 + jx())},${f(y2 + jx())}`;
}

export function wobblyRect(seed: string, inset = 3, j = 1.4, round = 10) {
  const r = rng(seed);
  const a = inset;
  const b = 100 - inset;
  const k = round;
  const jx = () => (r() - 0.5) * j * 2;
  // rounded rect drawn as one stroke with slight overshoot
  return [
    `M${f(a + k + jx())},${f(a + jx())}`,
    `L${f(b - k + jx())},${f(a + jx())}`,
    `Q${f(b + jx())},${f(a + jx())} ${f(b + jx())},${f(a + k + jx())}`,
    `L${f(b + jx())},${f(b - k + jx())}`,
    `Q${f(b + jx())},${f(b + jx())} ${f(b - k + jx())},${f(b + jx())}`,
    `L${f(a + k + jx())},${f(b + jx())}`,
    `Q${f(a + jx())},${f(b + jx())} ${f(a + jx())},${f(b - k + jx())}`,
    `L${f(a + jx())},${f(a + k + jx())}`,
    `Q${f(a + jx())},${f(a + jx())} ${f(a + k + 3 + jx())},${f(a - 0.5 + jx())}`,
  ].join(" ");
}

export function wobblyCircle(seed: string, rad = 45, j = 0.9) {
  const r = rng(seed);
  const pts: string[] = [];
  const n = 20;
  const start = r() * Math.PI * 2;
  for (let i = 0; i <= n + 1; i++) {
    const a = start + (i / n) * Math.PI * 2;
    const rr = rad + (r() - 0.5) * j * 2;
    pts.push(`${f(50 + Math.cos(a) * rr)},${f(50 + Math.sin(a) * rr)}`);
  }
  return `M${pts[0]} T${pts.slice(1).join(" ")}`;
}

/** One unbroken pen line that goes round the box several times, each pass a little off the last. */
export function wobblyLoops(seed: string, turns = 3) {
  const r = rng(seed);
  const pts: string[] = [];
  const n = 24;
  const start = Math.PI * (0.9 + r() * 0.2);
  const total = Math.round(n * (turns + 0.12));
  let rx = 46;
  let ry = 43;
  let cx = 50;
  let cy = 50;
  for (let i = 0; i <= total; i++) {
    if (i % n === 0) {
      rx = 44 + r() * 5;
      ry = 40 + r() * 7;
      cx = 50 + (r() - 0.5) * 3;
      cy = 50 + (r() - 0.5) * 5;
    }
    const a = start + (i / n) * Math.PI * 2;
    pts.push(`${f(cx + Math.cos(a) * (rx + (r() - 0.5) * 0.5))},${f(cy + Math.sin(a) * (ry + (r() - 0.5) * 0.5))}`);
  }
  return `M${pts[0]} T${pts.slice(1).join(" ")}`;
}
