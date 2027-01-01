import { useRef, useState } from "react";
import { useT } from "@/components/AppShell";
import { SketchButton } from "@/components/sketch/Sketch";
import { GameBoard } from "./GameBoard";
import { FriendSheet } from "./FriendSheet";
import { TutorialOverlay } from "./TutorialOverlay";
import { freshPractice, practiceGuess, preparePractice, tutorialNext, type TutorialEvent, type Practice } from "@/lib/tutorial";

export function TutorialGame({ onClose }: { onClose: () => void }) {
  const t = useT();
  const [step, setStep] = useState(0);
  const [practice, setPractice] = useState<Practice>(freshPractice);
  const latest = useRef(practice);
  const update = (next: Practice) => { latest.current = next; setPractice(next); };
  const advance = (event: TutorialEvent | "next") => {
    const next = tutorialNext(step, event);
    if (next === null) { onClose(); return; }
    if (next !== step) { update(preparePractice(next, latest.current)); setStep(next); }
  };
  return (
    <div data-tutorial-board>
      <GameBoard key={step} gameId={`practice-${step}`} guesses={practice.guesses} marks={practice.marks} playing
        initialCells={practice.cells}
        onCellsChange={(cells) => { latest.current = { ...latest.current, cells }; }}
        onGuess={(digits) => update(practiceGuess(latest.current, digits))}
        onMark={(digit, mark) => {
          const marks = { ...latest.current.marks };
          if (mark) marks[digit] = mark; else delete marks[digit];
          update({ ...latest.current, marks });
        }}
        onClearMarks={() => update({ ...latest.current, marks: {} })}
        onTutorialEvent={advance}
        beforeMoves={step === 5 ? <div aria-hidden className="h-[min(340px,45dvh)] shrink-0" /> : undefined}
        actions={<>
          <SketchButton seed="practice-restart" className="h-11 min-w-0 px-1 text-lg" onClick={() => { update(freshPractice()); setStep(0); }}>{t("newGame")}</SketchButton>
          <SketchButton seed="practice-close" className="h-11 min-w-0 px-1 text-lg" onClick={onClose}>{t("close")}</SketchButton>
        </>}
        sheet={step === 5 ? <FriendSheet name={t("tutorial")} secret="4271" moves={[{ digits: "4123", bulls: 1, cows: 2 }]} /> : undefined}
      >
        <TutorialOverlay step={step} onNext={() => advance("next")} onClose={onClose} />
      </GameBoard>
    </div>
  );
}