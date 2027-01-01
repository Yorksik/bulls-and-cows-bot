import { useT } from "@/components/AppShell";
import { MarkIcon } from "@/components/game/DigitGlyph";
import { SketchBox, SketchButton } from "@/components/sketch/Sketch";
import type { Key } from "@/lib/i18n";
import type { Mark } from "@/lib/game";

const SECTIONS: { title: Key; lines: Key[] }[] = [
  { title: "rulesGoalTitle", lines: ["rulesGoal"] },
  { title: "rulesHintsTitle", lines: ["rulesBull", "rulesCow", "rulesExample"] },
  { title: "rulesMoveTitle", lines: ["rulesMoveDrag", "rulesMoveTap", "rulesMoveSwap", "rulesMoveSend"] },
];
const MARKS: [Mark, Key][] = [
  ["yes", "rulesMarkYes"],
  ["no", "rulesMarkNo"],
  ["maybe", "rulesMarkMaybe"],
  ["place", "rulesMarkPlace"],
];

/** The "how to play" note, shared by the home screen and the playing field. */
export function RulesDialog({ onClose, onStartTutorial }: { onClose: () => void; onStartTutorial?: (() => void) | undefined }) {
  const t = useT();
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/70 p-4" onClick={onClose}>
      <SketchBox seed="rules" paper role="dialog" aria-modal="true" aria-labelledby="rules-title" className="anim-pop w-full max-w-sm p-4" onClick={(e) => e.stopPropagation()}>
        <h2 id="rules-title" className="write-in text-center font-hand text-3xl font-bold">{t("rules")}</h2>
        <div className="mt-1 max-h-[62dvh] overflow-y-auto pr-1 text-base leading-snug">
          {SECTIONS.map((s) => (
            <section key={s.title} className="mt-3">
              <h3 className="font-hand text-2xl font-bold leading-none">{t(s.title)}</h3>
              <ul className="mt-1 flex flex-col gap-1">
                {s.lines.map((l) => <li key={l}>{t(l)}</li>)}
              </ul>
            </section>
          ))}
          <section className="mt-3">
            <h3 className="font-hand text-2xl font-bold leading-none">{t("rulesMarksTitle")}</h3>
            <p className="mt-1">{t("rulesMarksIntro")}</p>
            <ul className="mt-1 flex flex-col gap-1">
              {MARKS.map(([m, k]) => (
                <li key={m} className="flex items-center gap-2">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center"><MarkIcon mark={m} digit="5" /></span>
                  <span>{t(k)}</span>
                </li>
              ))}
            </ul>
          </section>
          <section className="mt-3">
            <h3 className="font-hand text-2xl font-bold leading-none">{t("rulesDuelTitle")}</h3>
            <p className="mt-1">{t("duelIntro")}</p>
          </section>
        </div>
        <div className="mt-3 flex gap-2">
          <SketchButton seed="rules-ok" className="min-w-0 flex-1" onClick={onClose}>{t("close")}</SketchButton>
          {onStartTutorial && <SketchButton seed="rules-tutorial" className="min-w-0 flex-1" onClick={onStartTutorial}>{t("tutorial")}</SketchButton>}
        </div>
      </SketchBox>
    </div>
  );
}
