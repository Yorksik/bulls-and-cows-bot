import { useState } from "react";
import { SketchButton, SketchFrame } from "@/components/sketch/Sketch";
import { DigitGlyph } from "@/components/game/DigitGlyph";
import { useT } from "@/components/AppShell";
import { DIGITS, makeSecret } from "@/lib/game";
import { haptic } from "@/lib/telegram";
import { cn } from "@/lib/utils";

// Choosing the four different digits the friend will have to guess.
export function SecretPicker({ busy, onSubmit }: { busy: boolean; onSubmit: (secret: string) => void }) {
  const t = useT();
  const [picked, setPicked] = useState<string[]>([]);
  const toggle = (d: string) => {
    haptic.tick();
    setPicked((p) => (p.includes(d) ? p.filter((x) => x !== d) : p.length < 4 ? [...p, d] : p));
  };
  return (
    <div className="flex flex-col gap-3">
      <h2 className="write-in text-center font-hand text-2xl font-bold">{t("duelPickSecret")}</h2>
      <div className="mx-auto grid w-full max-w-[15rem] grid-cols-4 gap-2 rounded-2xl bg-marker p-2">
        {[0, 1, 2, 3].map((i) => {
          const d = picked[i];
          return (
            <button key={i} type="button" data-testid={`secret-cell-${i + 1}`} disabled={!d} onClick={() => d && toggle(d)} className="relative flex aspect-square items-center justify-center text-3xl text-ink">
              <span aria-hidden className="hatch-light absolute inset-[5px] rounded-lg" />
              <SketchFrame seed={"sc" + i} round={16} />
              {d && <span key={d} className="relative h-full w-full"><DigitGlyph d={d} write /></span>}
            </button>
          );
        })}
      </div>
      <div className="grid grid-cols-5 gap-2">
        {DIGITS.map((d) => (
          <button key={d} type="button" aria-label={d} aria-pressed={picked.includes(d)} onClick={() => toggle(d)}
            className={cn("relative aspect-[4/5] text-3xl text-ink transition-opacity", picked.includes(d) && "opacity-30")}>
            <SketchFrame seed={"sp" + d} round={18} />
            <DigitGlyph d={d} />
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <SketchButton seed="secret-random" className="h-11 min-w-0 px-1 text-lg leading-tight" onClick={() => setPicked(makeSecret().split(""))}>{t("duelRandom")}</SketchButton>
        <SketchButton seed="secret-set" hatched className="h-11 min-w-0 px-1 text-lg leading-tight" disabled={picked.length !== 4 || busy} onClick={() => onSubmit(picked.join(""))}>{t("duelSet")}</SketchButton>
      </div>
    </div>
  );
}
