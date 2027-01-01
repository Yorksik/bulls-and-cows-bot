import { createFileRoute, useHydrated } from "@tanstack/react-router";
import * as Dialog from "@radix-ui/react-dialog";
import { useEffect, useState } from "react";
import { Screen, useT } from "@/components/AppShell";
import { SketchBox, SketchButton } from "@/components/sketch/Sketch";
import { PenStrike } from "@/components/sketch/PenStrike";
import { WinFlourish } from "@/components/sketch/WinFlourish";
import { GameBoard } from "@/components/game/GameBoard";
import { TutorialGame } from "@/components/game/TutorialGame";
import { actions, useAppState } from "@/lib/store";

export const Route = createFileRoute("/game")({
  validateSearch: (search: Record<string, unknown>): { tutorial?: boolean } => search["tutorial"] === true || search["tutorial"] === "true" ? { tutorial: true } : {},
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

function GamePage() {
  const t = useT();
  const { game, tutorialSeen } = useAppState();
  const hydrated = useHydrated();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const [training, setTraining] = useState(false);
  const startTutorial = () => { actions.setTutorialSeen(); setTraining(true); };
  useEffect(() => {
    if (!hydrated) return;
    if (search.tutorial || !tutorialSeen) {
      actions.setTutorialSeen();
      setTraining(true);
      if (search.tutorial) navigate({ to: "/game", search: {}, replace: true });
    }
  }, [hydrated, search.tutorial, tutorialSeen]);
  const [dismissedWin, setDismissedWin] = useState<string | null>(null);

  useEffect(() => {
    actions.ensureGame();
  }, []);

  if (!game) return <Screen>{null}</Screen>;
  const playing = game.status === "playing";

  return (
    <>
    <div style={training ? { display: "none" } : undefined}>
    <GameBoard
      onStartTutorial={startTutorial}
      gameId={game.id}
      guesses={game.guesses}
      marks={game.marks}
      playing={playing}
      onGuess={(digits) => actions.guess(digits)}
      onMark={(digit, mark) => actions.setMark(digit, mark)}
      onClearMarks={() => actions.clearMarks()}
      ended={game.status === "gave_up" ? (
        <SketchBox seed="result" className="anim-pop mt-2 p-4 text-center">
          <div className="font-hand text-4xl font-bold">{t("over")}</div>
          <div className="mt-1 text-lg">
            {t("answer")}: <PenStrike seed={"gave-up-" + game.id} className="px-2 font-hand text-3xl tracking-widest">{game.secret}</PenStrike>
          </div>
        </SketchBox>
      ) : null}
      actions={<>
        <SketchButton seed="new" className="h-11 min-w-0 px-1 text-lg leading-tight" onClick={() => actions.newGame()}>
          {t("newGame")}
        </SketchButton>
        <SketchButton seed="giveup" className="h-11 min-w-0 px-1 text-lg leading-tight" onClick={() => actions.giveUp()} disabled={!playing}>
          {t("giveUp")}
        </SketchButton>
      </>}
    >
      <Dialog.Root open={!training && game.status === "won" && dismissedWin !== game.id} onOpenChange={(open) => { if (!open) setDismissedWin(game.id); }}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-game-scrim" />
          <Dialog.Content asChild aria-describedby="win-description">
            <SketchBox seed="win-result" paper className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 p-5 text-center">
              <Dialog.Title className="font-hand text-4xl font-bold">{t("won")}</Dialog.Title>
              <Dialog.Description id="win-description" asChild>
                <div className="mt-2">
                  <div className="text-lg">{t("answer")}</div>
                  <div className="mt-1">
                    <WinFlourish seed={game.id}>
                      <span data-testid="win-answer" className="font-hand text-5xl font-bold tracking-[0.2em] text-ink">{game.secret}</span>
                    </WinFlourish>
                  </div>
                  <div className="mt-2 font-hand text-2xl">{game.guesses.length} {t("inMoves")}</div>
                </div>
              </Dialog.Description>
              <SketchButton seed="win-close" className="mt-4 w-full" onClick={() => actions.newGame()}>{t("close")}</SketchButton>
            </SketchBox>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </GameBoard>
    </div>
    {training && <TutorialGame onClose={() => setTraining(false)} />}
    </>
  );
}
