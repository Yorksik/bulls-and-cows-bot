import { createFileRoute } from "@tanstack/react-router";
import * as Dialog from "@radix-ui/react-dialog";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Screen, useT } from "@/components/AppShell";
import { SketchBox, SketchButton, SketchFrame, SketchRing } from "@/components/sketch/Sketch";
import { IconQuestion, IconSendArrow } from "@/components/sketch/Icons";
import { DigitGlyph, MarkIcon } from "@/components/game/DigitGlyph";
import { DIGIT_SECTORS_ORDER, RadialMenu, type Sector } from "@/components/game/RadialMenu";
import { actions, useAppState } from "@/lib/store";
import { DIGITS, isValidGuess, makeSecret, score, type Mark } from "@/lib/game";
import { FriendSheet, type FriendMove } from "@/components/game/FriendSheet";
import { haptic, tgUser } from "@/lib/telegram";
import { cn } from "@/lib/utils";
import { applyDrop, dragCardCenter, DRAG_LIFT, DRAG_SETTLE_MS, DRAG_START, isFarFromCells, pickDropCell } from "@/components/game/digit-drag";
import bullIcon from "@/assets/bull-icon.png";
import cowIcon from "@/assets/cow-icon.png";

export const Route = createFileRoute("/game")({
  head: () => ({
    meta: [
      { title: "Партия — Быки и Коровы" },
      { name: "description", content: "Угадай загаданное число из 4 разных цифр." },
      { property: "og:title", content: "Партия — Быки и Коровы" },
      { property: "og:description", content: "Угадай загаданное число из 4 разных цифр." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: GamePage,
});

type Src = { kind: "row" | "history" | "cell"; index: number };
type Drag = { digit: string; src: Src; x: number; y: number; ox: number; oy: number; settle?: { x: number; y: number; fade: boolean } };
type Menu = { kind: "digit" | "mark"; x: number; y: number; drag: boolean; cell?: number; digit?: string };

// Press helper: tap / long-press (menu) / move (drag)
function usePress(opts: {
  onTap: (el: HTMLElement) => void;
  onLong: (el: HTMLElement) => void;
  onDragStart?: ((x: number, y: number, el: HTMLElement) => void) | undefined;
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
          opts.onDragStart(ev.clientX, ev.clientY, el);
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
  src,
  onDrag,
  onMenu,
  className,
  children,
}: {
  d: string;
  mark?: Mark | undefined;
  src: Src;
  onDrag: (d: string, src: Src, x: number, y: number, el: HTMLElement) => void;
  onMenu: (m: Menu) => void;
  className?: string;
  children?: ReactNode;
}) {
  const press = usePress({
    onTap: (el) => onMenu({ kind: "mark", ...center(el), drag: false, digit: d }),
    onLong: (el) => onMenu({ kind: "mark", ...center(el), drag: true, digit: d }),
    onDragStart: (x, y, el) => onDrag(d, src, x, y, el),
  });
  return (
    <div onPointerDown={press} style={{ touchAction: "none" }} className={cn("relative cursor-grab", className)}>
      {children}
      <DigitGlyph d={d} mark={mark} />
    </div>
  );
}

function GamePage() {
  const t = useT();
  const { game } = useAppState();
  const [cells, setCells] = useState<(string | null)[]>([null, null, null, null]);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [hoverCell, setHoverCell] = useState<number | null>(null);
  const [menu, setMenu] = useState<Menu | null>(null);
  const [rules, setRules] = useState(false);
  const [dismissedWin, setDismissedWin] = useState<string | null>(null);
  const [name, setName] = useState<{ name: string; photo?: string | undefined } | null>(null);
  const [justAdded, setJustAdded] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const [demo, setDemo] = useState<{ secret: string; moves: FriendMove[] } | null>(null);

  // Simulated friend (until real 1v1 exists): new secret with every game of mine.
  useEffect(() => {
    if (game?.id) setDemo({ secret: makeSecret(), moves: [] });
  }, [game?.id]);

  // Demo opponent: guesses my number in "real time" until 4 bulls.
  useEffect(() => {
    if (!demo) return;
    const done = demo.moves.at(-1)?.bulls === 4;
    if (done) return;
    const id = window.setTimeout(() => {
      setDemo((d) => {
        if (!d) return d;
        const g = d.moves.length >= 7 ? d.secret : makeSecret();
        if (!isValidGuess(g)) return d;
        return { ...d, moves: [...d.moves, { digits: g, ...score(d.secret, g) }] };
      });
    }, 4000 + Math.random() * 3000);
    return () => clearTimeout(id);
  }, [demo]);

  useEffect(() => {
    actions.ensureGame();
    const u = tgUser();
    if (u) setName({ name: u.first_name ?? u.username ?? "", photo: u.photo_url });
  }, []);

  useEffect(() => {
    setCells([null, null, null, null]);
  }, [game?.id]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [game?.guesses.length]);

  const marks = game?.marks ?? {};
  const playing = game?.status === "playing";
  const full = cells.every(Boolean);

  // drag tracking: the visible card (not the finger) chooses the cell
  const settling = drag?.settle != null;
  useEffect(() => {
    if (!drag || settling) return;
    const boxes = Array.from(document.querySelectorAll<HTMLElement>("[data-cell]")).map((el) => el.getBoundingClientRect());
    const fromCell = drag.src.kind === "cell" ? drag.src.index : null;
    let last: number | null = null;
    const move = (e: PointerEvent) => {
      setDrag((d) => (d ? { ...d, x: e.clientX, y: e.clientY } : d));
      const c = pickDropCell(dragCardCenter(e.clientX, e.clientY), boxes, last);
      if (c !== last) {
        last = c;
        setHoverCell(c);
        if (c !== null) haptic.tick();
      }
    };
    const up = (e: PointerEvent) => {
      const p = dragCardCenter(e.clientX, e.clientY);
      const target = pickDropCell(p, boxes, last);
      const far = isFarFromCells(p, boxes);
      const box = target !== null ? boxes[target] : undefined;
      const clear = !box && fromCell !== null && far;
      const to = box
        ? { x: box.left + box.width / 2, y: box.top + box.height / 2 }
        : clear
          ? p
          : { x: drag.ox, y: drag.oy };
      setHoverCell(target);
      setDrag((d) => (d ? { ...d, settle: { ...to, fade: clear } } : d));
      if (target !== null) haptic.tap();
      window.setTimeout(() => {
        setCells((prev) => applyDrop(prev, drag.digit, fromCell, target, far));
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
    (d: string, src: Src, x: number, y: number, el: HTMLElement) => {
      if (!playing) return;
      const o = center(el);
      setDrag({ digit: d, src, x, y, ox: o.x, oy: o.y });
    },
    [playing],
  );

  const submit = () => {
    if (!full || !playing) return;
    actions.guess(cells.join(""));
    setCells([null, null, null, null]);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1200);
    haptic.success();
  };

  const sectors: Sector[] = useMemo(() => {
    if (!menu) return [];
    if (menu.kind === "digit") {
      return DIGIT_SECTORS_ORDER.map((d, i) => ({
        key: d,
        angle: -36 + i * 36,
        span: 36,
        disabled: cells.includes(d) && cells[menu.cell!] !== d,
        content: <DigitGlyph d={d} mark={marks[d]} />,
      }));
    }
    const items: [Mark | "cancel", number][] = [
      ["cancel", 0],
      ["yes", 72],
      ["place", 144],
      ["maybe", 216],
      ["no", 288],
    ];
    return items.map(([k, a]) => ({ key: k, angle: a, span: 72, content: <MarkIcon mark={k} digit={menu.digit!} /> }));
  }, [menu, cells, marks]);

  const pick = (key: string) => {
    if (!menu) return;
    if (menu.kind === "digit") {
      const c = menu.cell!;
      setCells((prev) => {
        const next = [...prev];
        const k = next.indexOf(key);
        if (k >= 0) next[k] = null;
        next[c] = key;
        return next;
      });
    } else if (menu.digit) {
      actions.setMark(menu.digit, key === "cancel" ? null : (key as Mark));
    }
    setMenu(null);
  };

  if (!game) return <Screen>{null}</Screen>;

  return (
    <Screen className="px-3" header={
      <h1 className="flex h-11 min-w-0 items-center justify-center gap-1 font-hand text-xl min-[360px]:text-2xl font-bold leading-none">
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
      <div className="mt-0.5 grid shrink-0 grid-cols-10 gap-1">
        {DIGITS.map((d) => (
          <DraggableDigit
            key={d}
            d={d}
            mark={marks[d]}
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
      <div className="relative flex min-h-0 flex-1 pr-9">
      <div ref={listRef} className="flex min-h-0 min-w-0 flex-1 flex-col gap-2 overflow-y-auto pb-2">
        {game.guesses.map((g, i) => {
          const last = i === game.guesses.length - 1;
          return (
            <div key={i} className={cn("flex items-center gap-2", last && justAdded && "anim-row")}>
              <div className="relative flex h-9 w-9 shrink-0 items-center justify-center font-hand text-xl opacity-50">
                <SketchRing seed={"h" + i} double={false} />
                {i + 1}
              </div>
              <div className="grid flex-1 grid-cols-4 gap-2">
                {g.digits.split("").map((d, j) => (
                  <DraggableDigit
                    key={j}
                    d={d}
                    mark={marks[d]}
                    src={{ kind: "history", index: i }}
                    onDrag={startDrag}
                    onMenu={setMenu}
                    className="aspect-square max-h-14 text-3xl"
                  >
                    <SketchFrame seed={`h${i}-${j}`} round={16} />
                  </DraggableDigit>
                ))}
              </div>
              <div className={cn("flex w-16 shrink-0 flex-col gap-0.5", last && justAdded && "anim-hop")}>
                <div className="flex items-center gap-1">
                  <img src={bullIcon} alt="bulls" className="sketch-img h-6 w-6" />
                  <span className="font-hand text-2xl font-bold text-bull">{g.bulls}</span>
                </div>
                <div className="flex items-center gap-1">
                  <img src={cowIcon} alt="cows" className="sketch-img h-6 w-6" />
                  <span className="font-hand text-2xl font-bold text-cow">{g.cows}</span>
                </div>
              </div>
            </div>
          );
        })}

        {playing ? (
          <div className="relative flex items-center gap-2 rounded-2xl bg-marker px-1 py-2">
            <div className="relative flex h-9 w-9 shrink-0 items-center justify-center font-hand text-xl font-bold">
              <SketchRing seed="cur" />
              {game.guesses.length + 1}
            </div>
            <div className="grid min-w-0 flex-1 grid-cols-4 gap-1">
              {cells.map((c, i) => (
                <Cell
                  key={i}
                  index={i}
                  value={c}
                  mark={c ? marks[c] : undefined}
                  hover={hoverCell === i}
                  preview={drag && hoverCell === i ? drag.digit : null}
                  lifted={drag?.src.kind === "cell" && drag.src.index === i}
                  onMenu={setMenu}
                  onDrag={startDrag}
                />
              ))}
            </div>
            <button
              onClick={submit}
              disabled={!full}
              className={cn("relative flex h-12 w-11 shrink-0 items-center justify-center transition-colors", full ? "text-ink" : "text-ink-soft")}
              aria-label="submit"
            >
              <SketchFrame seed="send" round={22} key={String(full)} animate={full} />
              <IconSendArrow size={28} active={full} />
            </button>
          </div>
        ) : game.status === "gave_up" ? (
          <SketchBox seed="result" className="anim-pop mt-2 p-4 text-center">
            <div className="font-hand text-4xl font-bold">{t("over")}</div>
            <div className="mt-1 text-lg">
              {t("answer")}:{" "}
              <span className={cn("relative inline-block px-2 font-hand text-3xl tracking-widest", game.status === "gave_up" && "line-through")}>
                {game.secret}
              </span>
            </div>
          </SketchBox>
        ) : null}
      </div>
      {demo && <FriendSheet name={t("friendName")} secret={demo.secret} moves={demo.moves} />}
      </div>

      {/* actions */}
      <div className="grid shrink-0 grid-cols-[minmax(0,1fr)_minmax(0,1fr)_44px] items-center gap-2 pb-2 pt-1">
          <SketchButton seed="new" className="h-11 min-w-0 px-1 text-lg leading-tight" onClick={() => actions.newGame()}>
            {t("newGame")}
          </SketchButton>
          <SketchButton seed="giveup" className="h-11 min-w-0 px-1 text-lg leading-tight" onClick={() => actions.giveUp()} disabled={!playing}>
            {t("giveUp")}
          </SketchButton>
        <SketchButton seed="rules" onClick={() => setRules(true)} className="h-11 w-11 p-0" aria-label={t("rules")} title={t("rules")}>
          <IconQuestion size={30} />
        </SketchButton>
      </div>

      <Dialog.Root open={game.status === "won" && dismissedWin !== game.id} onOpenChange={(open) => { if (!open) setDismissedWin(game.id); }}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-game-scrim" />
          <Dialog.Content asChild aria-describedby="win-description">
            <SketchBox seed="win-result" paper className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 p-5 text-center">
              <Dialog.Title className="font-hand text-4xl font-bold">{t("won")}</Dialog.Title>
              <Dialog.Description id="win-description" asChild>
                <div className="mt-2">
                  <div className="text-lg">{t("answer")}: <span className="relative inline-block px-2 font-hand text-3xl tracking-widest">{game.secret}<SketchRing seed="win-answer" className="scale-x-125" /></span></div>
                  <div className="mt-2 font-hand text-2xl">{game.guesses.length} {t("inMoves")}</div>
                </div>
              </Dialog.Description>
              <SketchButton seed="win-close" className="mt-4 w-full" onClick={() => setDismissedWin(game.id)}>{t("close")}</SketchButton>
            </SketchBox>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {drag && (
        <div
          data-testid="drag-card"
          className="pointer-events-none fixed z-50 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center bg-card font-hand text-4xl text-ink shadow-lg"
          style={{
            left: drag.settle ? drag.settle.x : drag.x,
            top: drag.settle ? drag.settle.y : drag.y - DRAG_LIFT,
            borderRadius: 12,
            scale: drag.settle ? "1" : "1.15",
            opacity: drag.settle?.fade ? 0 : 1,
            transition: drag.settle
              ? `left ${DRAG_SETTLE_MS}ms ease-out, top ${DRAG_SETTLE_MS}ms ease-out, scale ${DRAG_SETTLE_MS}ms ease-out, opacity ${DRAG_SETTLE_MS}ms ease-out`
              : "scale 120ms ease-out",
          }}
        >
          <SketchFrame seed="ghost" round={16} />
          {drag.digit}
        </div>
      )}

      {menu && (
        <RadialMenu
          x={menu.x}
          y={menu.y}
          sectors={sectors}
          dragMode={menu.drag}
          center={menu.kind === "mark" ? <DigitGlyph d={menu.digit!} mark={marks[menu.digit!]} /> : <span className="text-2xl">·</span>}
          onPick={pick}
          onClose={() => setMenu(null)}
        />
      )}

      {rules && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/70 p-6" onClick={() => setRules(false)}>
          <SketchBox seed="rules" className="anim-pop max-w-sm bg-card p-5" onClick={(e) => e.stopPropagation()}>
            <h2 className="font-hand text-3xl font-bold">{t("rules")}</h2>
            <p className="mt-2 text-lg leading-snug">{t("rulesText")}</p>
            <div className="mt-3 flex flex-wrap gap-3 text-sm">
              {(["no", "yes", "maybe", "place"] as Mark[]).map((m) => (
                <span key={m} className="flex items-center">
                  <MarkIcon mark={m} digit="5" />
                </span>
              ))}
            </div>
            <SketchButton seed="rules-ok" className="mt-4 w-full" onClick={() => setRules(false)}>
              {t("close")}
            </SketchButton>
          </SketchBox>
        </div>
      )}
    </Screen>
  );
}

function Cell({
  index,
  value,
  mark,
  hover,
  preview,
  lifted,
  onMenu,
  onDrag,
}: {
  index: number;
  value: string | null;
  mark?: Mark | undefined;
  hover: boolean;
  preview?: string | null;
  lifted?: boolean;
  onMenu: (m: Menu) => void;
  onDrag: (d: string, src: Src, x: number, y: number, el: HTMLElement) => void;
}) {
  const press = usePress({
    onTap: (el) => onMenu({ kind: "digit", ...center(el), drag: false, cell: index }),
    onLong: (el) =>
      value
        ? onMenu({ kind: "mark", ...center(el), drag: true, digit: value })
        : onMenu({ kind: "digit", ...center(el), drag: true, cell: index }),
    onDragStart: value ? (x, y, el) => onDrag(value, { kind: "cell", index }, x, y, el) : undefined,
  });
  return (
    <div
      data-cell={index}
      onPointerDown={press}
      style={{ touchAction: "none" }}
      className={cn(
        "relative flex aspect-square max-h-14 items-center justify-center text-3xl transition-transform",
        hover && "scale-110",
      )}
    >
      <span aria-hidden className={cn("absolute inset-[5px] rounded-lg", hover ? "hatch" : "hatch-light")} />
      <SketchFrame seed={"c" + index} round={16} />
      {preview ? (
        <span data-testid="drop-preview" className="relative h-full w-full opacity-45">
          <DigitGlyph d={preview} />
        </span>
      ) : value ? (
        <span key={value} className={cn("anim-pop relative h-full w-full transition-opacity", lifted && "opacity-30")}>
          <DigitGlyph d={value} mark={mark} />
        </span>
      ) : null}
    </div>
  );
}
