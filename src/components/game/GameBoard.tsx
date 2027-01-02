import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Screen, useT } from "@/components/AppShell";
import { SketchBox, SketchButton, SketchFrame, SketchRing } from "@/components/sketch/Sketch";
import { IconQuestion, IconSendArrow } from "@/components/sketch/Icons";
import { DigitGlyph, MarkIcon } from "@/components/game/DigitGlyph";
import { RulesDialog } from "@/components/game/Rules";
import { DIGIT_RINGS, DIGIT_SECTORS_ORDER, MARK_RINGS, RadialMenu, type Sector } from "@/components/game/RadialMenu";
import { DIGITS, isMiss, type Mark } from "@/lib/game";
import { PenNumber } from "@/components/sketch/PenNumber";
import type { TutorialEvent } from "@/lib/tutorial";
import type { DuelMove } from "@/lib/duel";
import { haptic, tgUser } from "@/lib/telegram";
import { cn } from "@/lib/utils";
import { applyDrop, dragCardCenter, dragLift, DRAG_RISE_MS, DRAG_SCALE, DRAG_SETTLE_MS, DRAG_START, isFarFromCells, pickDropCell, swapsInto} from "@/components/game/digit-drag";
import bullIcon from "@/assets/bull-icon.png";
import cowIcon from "@/assets/cow-icon.png";
import { fitMoves, moveSizes } from "./move-spacing";
import { eraseBlur } from "./digit-eraser";
import { DigitEraser, useDigitEraser } from "./use-digit-eraser";
import { CrumpleToss, type Toss } from "./CrumpleToss";
import { releaseSpeed, tossPlan, type Sample } from "./toss";

// bulls and cows of a finished move stay full size while the digits shrink

// timing of the "clean miss" reaction: the row lands, then the digits are struck one by one
const MISS_START_MS = 350;
const MISS_STEP_MS = 130;
const MISS_MS = 1400;

type Src = { kind: "row" | "history" | "cell"; index: number };
type Drag = {
  digit: string;
  src: Src;
  x: number;
  y: number;
  ox: number;
  oy: number;
  /** card size, how far it floats above the pointer, and the highest it may go */
  size: number;
  lift: number;
  minY: number;
  /** which way the card swings when there is no room above the finger */
  side: 1 | -1;
  /** where the card rises from, relative to its first carried position */
  rise: { x: number; y: number };
  settle?: { x: number; y: number; fade: boolean; placed: boolean };
};
/** how the digits placed last arrive: written by the pen, set down, or flying over from `x` px away */
type Arrival = { cell: number; how: "write" | "land"; swap?: { cell: number; x: number; y: number } };
type DragStart = (d: string, src: Src, x: number, y: number, el: HTMLElement, ev: PointerEvent) => void;
type Menu = { kind: "digit" | "mark"; x: number; y: number; drag: boolean; cell?: number; digit?: string; top?: boolean };

// Press helper: tap / long-press (menu) / move (drag)
function usePress(opts: {
  onTap: (el: HTMLElement) => void;
  onLong: (el: HTMLElement) => void;
  onDragStart?: ((x: number, y: number, el: HTMLElement, ev: PointerEvent) => void) | undefined;
}) {
  return (e: React.PointerEvent<HTMLElement>) => {
    if (e.button !== 0) return;
    const el = e.currentTarget;
    const sx = e.clientX;
    const sy = e.clientY;
    let done = false;
    const timer = window.setTimeout(() => {
      done = true;
      cleanup();
      haptic.strong();
      opts.onLong(el);
    }, 380);
    const move = (ev: PointerEvent) => {
      if (done) return;
      if (Math.hypot(ev.clientX - sx, ev.clientY - sy) > DRAG_START) {
        done = true;
        cleanup();
        if (opts.onDragStart) {
          haptic.tap();
          opts.onDragStart(ev.clientX, ev.clientY, el, ev);
        }
      }
    };
    const up = () => {
      if (done) return;
      done = true;
      cleanup();
      opts.onTap(el);
    };
    function cleanup() {
      clearTimeout(timer);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    }
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };
}

function center(el: HTMLElement) {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

function DraggableDigit({
  d,
  mark,
  strike,
  write,
  src,
  onDrag,
  onMenu,
  className,
  reveal,
  children,
}: {
  d: string;
  mark?: Mark | undefined;
  strike?: number | undefined;
  write?: number | undefined;
  src: Src;
  onDrag: DragStart;
  onMenu: (m: Menu) => void;
  className?: string;
  reveal?: number | undefined;
  children?: ReactNode;
}) {
  const press = usePress({
    onTap: (el) => onMenu({ kind: "mark", ...center(el), drag: false, digit: d, top: src.kind === "row" }),
    onLong: (el) => onMenu({ kind: "mark", ...center(el), drag: true, digit: d, top: src.kind === "row" }),
    onDragStart: (x, y, el, ev) => onDrag(d, src, x, y, el, ev),
  });
  // the eraser smudges the top row up to where it stands
  const blur = src.kind === "row" && reveal !== undefined ? eraseBlur(reveal) : 0;
  return (
    <div data-testid={src.kind === "row" ? `row-digit-${d}` : undefined} data-strip-digit={src.kind === "row" ? d : undefined} onPointerDown={press} style={{ touchAction: "none", ...(blur ? { filter: `blur(${blur.toFixed(2)}px)` } : {}) }} className={cn("relative cursor-grab", src.kind === "row" && reveal === undefined && "transition-[filter] duration-200 motion-reduce:transition-none", className)}>
      {children}
      <DigitGlyph d={d} mark={mark} strike={strike} write={write} reveal={reveal} />
    </div>
  );
}

export type BoardProps = {
  gameId: string;
  guesses: DuelMove[];
  marks: Record<string, Mark>;
  playing: boolean;
  onGuess: (digits: string) => void;
  onMark: (digit: string, mark: Mark | null) => void;
  onClearMarks: () => void;
  /** Opponent sheet; space is reserved for it only when present. */
  sheet?: ReactNode;
  /** Shown in place of the current-move row once the player can no longer move. */
  ended?: ReactNode;
  /** The two wide buttons left of the rules button. */
  actions: ReactNode;
  children?: ReactNode;
  /** Practice-only space for a note above the move area. */
  beforeMoves?: ReactNode;
  initialCells?: (string | null)[];
  onCellsChange?: (cells: (string | null)[]) => void;
  onTutorialEvent?: (event: TutorialEvent) => void;
  onStartTutorial?: (() => void) | undefined;
};

// The playing field shared by the solo game and duels: digits, dragging, marks, history.
export function GameBoard({ gameId, guesses, marks, playing, onGuess, onMark, onClearMarks, sheet, ended, actions, children, beforeMoves, initialCells, onCellsChange, onTutorialEvent, onStartTutorial }: BoardProps) {
  const t = useT();
  const [cells, setCells] = useState<(string | null)[]>(initialCells ?? [null, null, null, null]);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [arrival, setArrival] = useState<Arrival | null>(null);
  // thrown-out digits still on their way off the screen; several can fly at once and none of them blocks play
  const [tosses, setTosses] = useState<Toss[]>([]);
  const tossId = useRef(0);
  const endToss = useCallback((id: number) => setTosses((list) => list.filter((t) => t.id !== id)), []);
  const [hoverCell, setHoverCell] = useState<number | null>(null);
  const [menu, setMenu] = useState<Menu | null>(null);
  const [rules, setRules] = useState(false);
  const [name, setName] = useState<{ name: string; photo?: string | undefined } | null>(null);
  const [justAdded, setJustAdded] = useState(false);
  const [writtenMove, setWrittenMove] = useState<number | null>(null);
  // a clean miss (0 bulls, 0 cows) that has just arrived: its row waves it off while the digits get struck
  const [miss, setMiss] = useState<number | null>(null);
  const seenMoves = useRef({ game: gameId, count: guesses.length });
  const listRef = useRef<HTMLDivElement>(null);
  // how far finished moves are shrunk (1 = full size) so that the next move still fits
  // The top row is written by the pen only for a game that is untouched when it shows up;
  // a game already under way appears as it is.
  const untouched = guesses.length === 0 && Object.keys(marks).length === 0;
  const [rowWrite, setRowWrite] = useState({ game: gameId, on: untouched });
  if (rowWrite.game !== gameId) setRowWrite({ game: gameId, on: untouched });
  const writeRow = rowWrite.game === gameId ? rowWrite.on : untouched;
  const [fit, setFit] = useState({ game: gameId, scale: 1, slot: 56 });
  const fitRoom = useRef(0);
  const moveScale = fit.game === gameId ? fit.scale : 1;
  const sizes = moveSizes(moveScale, fit.slot);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const rows = guesses.length;
    const measure = () => {
      const style = getComputedStyle(list);
      const children = Array.from(list.children);
      const tail = children.slice(rows).reduce((sum, el) => sum + el.getBoundingClientRect().height, 0);
      const digits = list.querySelector<HTMLElement>("[data-move-digits]");
      const slot = digits ? (digits.getBoundingClientRect().width - 24) / 4 : 56;
      const available = list.clientHeight;
      const fresh = fitMoves({
        available: available - 0.5,
        rows,
        tail,
        slot,
        padding: parseFloat(style.paddingTop) + parseFloat(style.paddingBottom),
      });
      // within one game rows only shrink, unless the screen itself got taller
      const grew = available > fitRoom.current + 1;
      fitRoom.current = available;
      setFit((prev) => {
        const scale = prev.game === gameId && !grew ? Math.min(prev.scale, fresh) : fresh;
        return prev.game === gameId && Math.abs(prev.scale - scale) < 0.002 && (prev.scale === 1) === (scale === 1) && Math.abs(prev.slot - slot) < 0.5
          ? prev
          : { game: gameId, scale, slot };
      });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    Array.from(list.children).slice(rows).forEach((row) => observer.observe(row));
    measure();
    return () => observer.disconnect();
  }, [gameId, guesses.length, playing]);

  useEffect(() => {
    const u = tgUser();
    if (u) setName({ name: u.first_name ?? u.username ?? "", photo: u.photo_url });
  }, []);

  useEffect(() => {
    setCells(initialCells ?? [null, null, null, null]);
  }, [gameId]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [guesses.length]);

  useEffect(() => {
    const seen = seenMoves.current;
    seenMoves.current = { game: gameId, count: guesses.length };
    const move = guesses[guesses.length - 1];
    if (seen.game !== gameId || guesses.length !== seen.count + 1 || !move) { setWrittenMove(null); return; }
    setWrittenMove(guesses.length - 1);
    if (isMiss(move)) setMiss(guesses.length - 1);
    const timer = window.setTimeout(() => { setMiss(null); setWrittenMove(null); }, MISS_MS);
    return () => window.clearTimeout(timer);
  }, [gameId, guesses.length]); // eslint-disable-line react-hooks/exhaustive-deps

  // when each digit of the missed move gets struck, one after another
  const strikes: Record<string, number> = {};
  if (miss !== null) guesses[miss]?.digits.split("").forEach((d, j) => { strikes[d] = MISS_START_MS + j * MISS_STEP_MS; });

  const full = cells.every(Boolean);

  // drag tracking: the visible card (not the finger) chooses the cell
  const settling = drag?.settle != null;
  useEffect(() => {
    if (!drag || settling) return;
    const boxes = Array.from(listRef.current?.querySelectorAll<HTMLElement>("[data-cell]") ?? []).map((el) => el.getBoundingClientRect());
    const fromCell = drag.src.kind === "cell" ? drag.src.index : null;
    let last: number | null = null;
    const trail: Sample[] = [];
    const move = (e: PointerEvent) => {
      trail.push({ t: e.timeStamp, x: e.clientX, y: e.clientY });
      if (trail.length > 12) trail.shift();
      setDrag((d) => (d ? { ...d, x: e.clientX, y: e.clientY } : d));
      const c = pickDropCell(dragCardCenter(e.clientX, e.clientY, drag.lift, drag.minY, drag.side), boxes, last);
      if (c !== last) {
        last = c;
        setHoverCell(c);
        if (c !== null) haptic.tick();
      }
    };
    const up = (e: PointerEvent) => {
      const p = dragCardCenter(e.clientX, e.clientY, drag.lift, drag.minY, drag.side);
      const target = pickDropCell(p, boxes, last);
      const far = isFarFromCells(p, boxes);
      const box = target !== null ? boxes[target] : undefined;
      const clear = !box && fromCell !== null && far;
      const to = box
        ? { x: box.left + box.width / 2, y: box.top + box.height / 2 }
        : clear
          ? p
          : { x: drag.ox, y: drag.oy };
      if (clear) {
        // thrown out of its cell: it leaves along the line from the cell through the point of release,
        // as fast as the finger was moving
        const plan = tossPlan({
          from: { x: drag.ox, y: drag.oy }, at: p,
          velocity: releaseSpeed(trail, { t: e.timeStamp, x: e.clientX, y: e.clientY }),
          width: window.innerWidth, height: window.innerHeight, size: drag.size,
        });
        tossId.current += 1;
        const thrown: Toss = { id: tossId.current, digit: drag.digit, size: drag.size, plan };
        setTosses((list) => [...list, thrown]);
        const next = applyDrop(cells, drag.digit, fromCell, null, true);
        setCells(next);
        onCellsChange?.(next);
        onTutorialEvent?.("clear");
        setDrag(null);
        setHoverCell(null);
        haptic.tap();
        return;
      }
      setHoverCell(target);
      setDrag((d) => (d ? { ...d, settle: { ...to, fade: clear, placed: target !== null } } : d));
      if (target !== null) {
        // the displaced digit sets off while the card is still settling, so the two cross
        const back = swapsInto(cells, fromCell, target);
        const home = back !== null ? boxes[back] : undefined;
        setArrival({
          cell: target,
          how: "land",
          // over the row; under it while the row is the first one and has no room above
          ...(back !== null && box && home
            ? { swap: { cell: back, x: box.left - home.left, y: home.height * (guesses.length ? -0.7 : 0.7) } }
            : {}),
        });
        const next = applyDrop(cells, drag.digit, fromCell, target, far);
        setCells(next);
        onCellsChange?.(next);
        if (next.some((d, i) => d !== cells[i])) onTutorialEvent?.(back !== null ? "swap" : "place");
        haptic.tap();
      }
      window.setTimeout(() => {
        if (target === null) setCells((prev) => applyDrop(prev, drag.digit, fromCell, null, far));
        setDrag(null);
        setHoverCell(null);
      }, DRAG_SETTLE_MS);
    };
    const cancel = () => {
      setDrag(null);
      setHoverCell(null);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
    };
  }, [drag?.digit, drag?.src.kind, drag?.src.index, settling]); // eslint-disable-line react-hooks/exhaustive-deps

  const startDrag = useCallback(
    (d: string, src: Src, x: number, y: number, el: HTMLElement, ev: PointerEvent) => {
      if (!playing) return;
      const o = center(el);
      // the card is as big as a cell, so it scales with the screen like the board does
      const size = listRef.current?.querySelector<HTMLElement>("[data-cell]")?.getBoundingClientRect().width || 56;
      const card = size * DRAG_SCALE;
      const lift = dragLift({
        touch: ev.pointerType === "touch",
        card,
        viewport: Math.min(window.innerWidth, window.innerHeight),
        contact: ev.height,
      });
      const minY = card / 2 + 4;
      const side = x < window.innerWidth / 2 ? 1 : -1; // towards the middle of the screen
      const at = dragCardCenter(x, y, lift, minY, side);
      setArrival(null);
      setDrag({ digit: d, src, x, y, ox: o.x, oy: o.y, size, lift, minY, side, rise: { x: o.x - at.x, y: o.y - at.y } });
    },
    [playing],
  );

  const submit = () => {
    if (!full || !playing) return;
    onGuess(cells.join(""));
    setCells([null, null, null, null]);
    onTutorialEvent?.("send");
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1200);
    haptic.success();
  };

  const sectors: Sector[] = useMemo(() => {
    if (!menu) return [];
    if (menu.kind === "digit") {
      return DIGIT_SECTORS_ORDER.map((d) => ({
        key: d,
        disabled: cells.includes(d) && cells[menu.cell!] !== d,
        content: <DigitGlyph d={d} mark={marks[d]} />,
      }));
    }
    const items: [Mark | "cancel", string][] = [
      // inner ring, then outer ring
      ["yes", t("markYes")],
      ["no", t("markNo")],
      ["place", t("markPlace")],
      ["cancel", t("markClear")],
      ["maybe", t("markMaybe")],
    ];
    return items.map(([k, label]) => ({ key: k, label, content: <MarkIcon mark={k} digit={menu.digit!} /> }));
  }, [menu, cells, marks, t]);

  const pick = (key: string) => {
    if (!menu) return;
    if (menu.kind === "digit") {
      const c = menu.cell!;
      setArrival({ cell: c, how: "write" });
      const next = [...cells];
      const k = next.indexOf(key);
      if (k >= 0) next[k] = null;
      next[c] = key;
      setCells(next);
      onCellsChange?.(next);
      if (cells[c] !== key) onTutorialEvent?.("place");
    } else if (menu.digit) {
      const nextMark = key === "cancel" ? null : (key as Mark);
      onMark(menu.digit, nextMark);
      if ((marks[menu.digit] ?? null) !== nextMark) onTutorialEvent?.("mark");
    }
    setMenu(null);
  };

  const eraser = useDigitEraser({
    gameId, marks, onClear: onClearMarks,
    onMenu: (digit, el, hold) => setMenu({ kind: "mark", ...center(el), drag: hold, digit, top: true }),
    onDrag: (digit, x, y, el, ev) => {
      setMenu(null);
      startDrag(digit, { kind: "row", index: 0 }, x, y, el, ev);
    },
  });

  return (
    <Screen className="px-3" header={
      <h1 className="write-in flex h-11 min-w-0 items-center justify-center gap-1 font-hand text-xl min-[360px]:text-2xl font-bold leading-none">
        <span className="shrink-0">{t("hello")}</span>
        {name?.photo && (
          <span className="relative inline-block h-6 w-6 shrink-0">
            <img src={name.photo} alt="" className="h-6 w-6 rounded-full object-cover" />
            <SketchRing seed="me" />
          </span>
        )}
        <span className="min-w-0 truncate" title={name?.name || t("player")}>{name?.name || t("player")}!</span>
      </h1>
    }>
      {/* digit row */}
      <div data-tutorial="digits" data-testid="digit-strip" onPointerDownCapture={eraser.press} style={{ touchAction: "none" }} className="mt-0.5 grid shrink-0 grid-cols-10 gap-1">
        {/* written one after another when the screen opens and when a new game starts */}
        {DIGITS.map((d, i) => (
          <DraggableDigit
            key={gameId + d}
            d={d}
            write={writeRow ? i * 70 : undefined}
            mark={eraser.marks[d]}
            reveal={eraser.reveal(d)}
            strike={strikes[d]}
            src={{ kind: "row", index: 0 }}
            onDrag={startDrag}
            onMenu={setMenu}
            className="aspect-[4/5] text-3xl"
          >
            <SketchFrame seed={"r" + d} round={18} />
          </DraggableDigit>
        ))}
      </div>
      <svg viewBox="0 0 100 4" preserveAspectRatio="none" className="my-1 h-2 w-full shrink-0" fill="none" stroke="currentColor">
        <path d="M0.5,2 Q30,1.2 60,2.3 T99.5,1.8" strokeWidth={2} vectorEffect="non-scaling-stroke" />
      </svg>

      {/* history + current */}
      {beforeMoves}
      <div className={cn("relative flex min-h-0 flex-1", sheet && "pr-9")}>
      <div ref={listRef} data-testid="move-list" data-move-gap={sizes.gap.toFixed(2)} data-move-size={sizes.cell.toFixed(2)}
        style={{
          rowGap: sizes.gap,
          ["--move-cell" as string]: `${sizes.cell}px`,
          ["--move-icon" as string]: `${sizes.icon}px`,
          ["--move-result-gap" as string]: `${sizes.resultGap}px`,
        }}
        onTransitionEnd={(event) => {
          if (event.target === event.currentTarget && (event.propertyName === "row-gap" || event.propertyName === "--move-cell")) {
            event.currentTarget.scrollTo({ top: event.currentTarget.scrollHeight, behavior: "smooth" });
          }
        }}
        className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto pb-2 transition-[row-gap,--move-cell,--move-icon,--move-result-gap] duration-300 ease-in-out motion-reduce:transition-none">
        {guesses.map((g, i) => {
          const last = i === guesses.length - 1;
          return (
            <div key={i} data-tutorial={i === guesses.length - 1 ? "result" : undefined} data-miss={miss === i || undefined} className={cn("flex items-center gap-2", miss === i ? "anim-miss" : last && justAdded && "anim-row")}>
              <div className="flex w-9 shrink-0 items-center justify-center">
                <div className="relative flex size-[calc(var(--move-cell)*0.643)] items-center justify-center font-hand text-[length:calc(var(--move-cell)*0.357)] opacity-50">
                  <SketchRing seed={"h" + i} double={false} />
                  {i + 1}
                </div>
              </div>
              <div data-move-digits className="grid flex-1 grid-cols-4 justify-items-center gap-2">
                {g.digits.split("").map((d, j) => (
                  <DraggableDigit
                    key={j}
                    d={d}
                    mark={eraser.marks[d]}
                    reveal={eraser.reveal(d)}
                    strike={strikes[d]}
                    src={{ kind: "history", index: i }}
                    onDrag={startDrag}
                    onMenu={setMenu}
                    className="aspect-square w-full max-w-(--move-cell) text-[length:calc(var(--move-cell)*0.536)] leading-none"
                  >
                    <SketchFrame seed={`h${i}-${j}`} round={16} />
                  </DraggableDigit>
                ))}
              </div>
              <div data-testid="move-result"
                className={cn("flex w-16 shrink-0 flex-col justify-center gap-(--move-result-gap)", miss !== i && last && justAdded && "anim-hop")}>
                <div className="flex items-center gap-1">
                  <img src={bullIcon} alt="bulls" className="sketch-img size-(--move-icon)" />
                  <span className={cn("font-hand font-bold text-bull text-[length:var(--move-icon)] leading-none", miss === i && "anim-zero")}><PenNumber value={g.bulls} animate={writtenMove === i} delay={100} /></span>
                </div>
                <div className="flex items-center gap-1">
                  <img src={cowIcon} alt="cows" className="sketch-img size-(--move-icon)" />
                  <span className={cn("font-hand font-bold text-cow text-[length:var(--move-icon)] leading-none", miss === i && "anim-zero")}><PenNumber value={g.cows} animate={writtenMove === i} delay={420} /></span>
                </div>
              </div>
            </div>
          );
        })}

        {playing ? (
          <div data-tutorial="current" className="relative flex items-center gap-2 rounded-2xl bg-marker px-1 py-2">
            <div className="relative flex h-9 w-9 shrink-0 items-center justify-center font-hand text-xl font-bold">
              <SketchRing seed="cur" />
              {guesses.length + 1}
            </div>
            <div className="grid min-w-0 flex-1 grid-cols-4 gap-1">
              {cells.map((c, i) => (
                <Cell
                  key={i}
                  index={i}
                  value={c}
                  mark={c ? eraser.marks[c] : undefined}
                  reveal={c ? eraser.reveal(c) : undefined}
                  hover={hoverCell === i}
                  preview={drag && hoverCell === i ? drag.digit : null}
                  lifted={drag?.src.kind === "cell" && drag.src.index === i && !drag.settle?.placed}
                  arrive={arrival?.cell === i ? arrival.how : undefined}
                  swap={arrival?.swap?.cell === i ? arrival.swap : undefined}
                  onMenu={setMenu}
                  onDrag={startDrag}
                />
              ))}
            </div>
            <button
              onClick={submit}
              disabled={!full}
              className={cn("relative flex h-12 w-11 shrink-0 items-center justify-center transition-colors duration-300", full ? "text-ink" : "text-ink-soft")}
              data-tutorial="send"
              aria-label="submit"
            >
              <SketchFrame seed="send" round={22} key={String(full)} animate={full} />
              <IconSendArrow size={28} active={full} />
            </button>
          </div>
        ) : ended}
      </div>
      {sheet}
      </div>

      {/* actions */}
      <div className="grid shrink-0 grid-cols-[minmax(0,1fr)_minmax(0,1fr)_44px] items-center gap-2 pb-2 pt-1">
          {actions}
        <SketchButton seed="rules" onClick={() => setRules(true)} className="h-11 w-11 p-0" aria-label={t("rules")} title={t("rules")}>
          <IconQuestion size={30} />
        </SketchButton>
      </div>

      {children}

      {drag && (
        <div
          data-testid="drag-card"
          className="pointer-events-none fixed z-50 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center bg-card font-hand text-4xl text-ink shadow-lg"
          style={{
            width: drag.size,
            height: drag.size,
            left: drag.settle ? drag.settle.x : dragCardCenter(drag.x, drag.y, drag.lift, drag.minY, drag.side).x,
            top: drag.settle ? drag.settle.y : dragCardCenter(drag.x, drag.y, drag.lift, drag.minY, drag.side).y,
            borderRadius: 12,
            scale: drag.settle ? "1" : String(DRAG_SCALE),
            // rises out of the digit it was picked from instead of jumping to the finger
            ["--rise-x" as string]: `${drag.rise.x}px`,
            ["--rise-y" as string]: `${drag.rise.y}px`,
            animation: `drag-rise ${DRAG_RISE_MS}ms cubic-bezier(0.2, 0.8, 0.3, 1)`,
            opacity: drag.settle?.fade ? 0 : 1,
            transition: drag.settle
              ? `left ${DRAG_SETTLE_MS}ms ease-out, top ${DRAG_SETTLE_MS}ms ease-out, scale ${DRAG_SETTLE_MS}ms ease-out, opacity ${DRAG_SETTLE_MS}ms ease-out`
              : "scale 120ms ease-out",
          }}
        >
          <SketchFrame seed="ghost" round={16} />
          <DigitGlyph d={drag.digit} mark={marks[drag.digit]} />
        </div>
      )}

      {tosses.map((toss) => <CrumpleToss key={toss.id} toss={toss} onDone={endToss} />)}

      <DigitEraser preview={eraser.preview} />

      {menu && (
        <RadialMenu
          x={menu.x}
          y={menu.y}
          sectors={sectors}
          rings={menu.kind === "digit" ? DIGIT_RINGS : MARK_RINGS}
          prefer={menu.top ? "down" : "side"}
          dragMode={menu.drag}
          center={menu.kind === "mark" ? <DigitGlyph d={menu.digit!} mark={marks[menu.digit!]} /> : <span className="text-2xl">·</span>}
          onPick={pick}
          onClose={() => setMenu(null)}
        />
      )}

      {rules && <RulesDialog onClose={() => setRules(false)} onStartTutorial={onStartTutorial ? () => { setRules(false); onStartTutorial(); } : undefined} />}
    </Screen>
  );
}

function Cell({
  index,
  value,
  mark,
  reveal,
  hover,
  preview,
  lifted,
  arrive,
  swap,
  onMenu,
  onDrag,
}: {
  index: number;
  value: string | null;
  mark?: Mark | undefined;
  reveal?: number | undefined;
  hover: boolean;
  preview?: string | null;
  lifted?: boolean;
  arrive?: Arrival["how"] | undefined;
  swap?: Arrival["swap"] | undefined;
  onMenu: (m: Menu) => void;
  onDrag: DragStart;
}) {
  const press = usePress({
    onTap: (el) => onMenu({ kind: "digit", ...center(el), drag: false, cell: index }),
    onLong: (el) =>
      value
        ? onMenu({ kind: "mark", ...center(el), drag: true, digit: value })
        : onMenu({ kind: "digit", ...center(el), drag: true, cell: index }),
    onDragStart: value ? (x, y, el, ev) => onDrag(value, { kind: "cell", index }, x, y, el, ev) : undefined,
  });
  return (
    <div
      data-cell={index}
      data-testid={`game-cell-${index}`}
      onPointerDown={press}
      style={{ touchAction: "none" }}
      className={cn(
        "relative flex aspect-square max-h-14 items-center justify-center text-3xl transition-transform",
        hover && "scale-110",
        swap && "z-10",
      )}
    >
      <span aria-hidden className={cn("absolute inset-[5px] rounded-lg", hover ? "hatch" : "hatch-light")} />
      <SketchFrame seed={"c" + index} round={16} />
      {preview ? (
        <span data-testid="drop-preview" className="relative h-full w-full opacity-45">
          <DigitGlyph d={preview} />
        </span>
      ) : value ? (
        <span key={value} data-arrive={swap ? "swap" : arrive}
          className={cn("relative h-full w-full transition-opacity", lifted && "opacity-30", swap ? "anim-swap" : arrive === "land" && "anim-land")}
          style={swap && { ["--swap-x" as string]: `${swap.x}px`, ["--swap-y" as string]: `${swap.y}px` }}>
          <DigitGlyph d={value} mark={mark} write={arrive === "write"} reveal={reveal} />
        </span>
      ) : null}
    </div>
  );
}
