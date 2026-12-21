"use client";

import { useTranslations, useLocale } from "next-intl";
import { useEffect, useState } from "react";
import { getQuizEntry } from "@/features/duel/registry";
import { ResultScreen } from "@/features/duel/result/result-screen";
import { QuestionScreen } from "@/features/duel/question/question-screen";
import { SetupScreen } from "@/features/duel/setup/setup-screen";
import { DEFAULT_SETTINGS, type DuelSettings } from "@/features/duel/types";
import {
  browserStorage,
  clearGame,
  newLocalDuel,
  resumeGame,
  saveGame,
  type RunningGame,
} from "./local-duel-storage";
import { useLocalDuel } from "./use-local-duel";

/**
 * Local duel against the bot: setup → questions → result. A reload brings the game back;
 * leaving the page (back button, header link) ends it.
 */
export function LocalDuelPage() {
  const locale = useLocale();
  const [running, setRunning] = useState<RunningGame | null>(() =>
    resumeGame(browserStorage(), locale, Date.now()),
  );

  // A reload does not unmount, so this only runs when the player goes to another page.
  useEffect(
    () => () => {
      clearGame(browserStorage());
    },
    [],
  );

  const start = (settings: DuelSettings) => {
    const now = Date.now();
    const game = { settings, seed: now, startedAt: now };
    setRunning({ game, initial: newLocalDuel(game, locale) });
  };

  if (!running) return <SetupScreen initial={DEFAULT_SETTINGS} onStart={start} />;
  return (
    <LocalDuel
      key={running.game.seed}
      running={running}
      onRematch={() => {
        start(running.game.settings);
      }}
    />
  );
}

function LocalDuel({ running, onRematch }: { running: RunningGame; onRematch: () => void }) {
  const t = useTranslations("Setup");
  const { game, initial } = running;
  const entry = getQuizEntry(game.settings.quizId);
  const duel = useLocalDuel(initial);
  const { phase, round, roundStartedAt, revealStartedAt, me, opponent, results } = duel.state;
  const { forfeited } = duel;

  // Keep the game for a reload; giving up ends it for good. The clock is not a dependency,
  // so nothing is written while only time passes.
  useEffect(() => {
    if (forfeited) {
      clearGame(browserStorage());
      return;
    }
    const progress = { phase, round, roundStartedAt, revealStartedAt, me, opponent, results };
    saveGame(browserStorage(), game, progress);
  }, [game, forfeited, phase, round, roundStartedAt, revealStartedAt, me, opponent, results]);

  if (duel.phase === "finished" || !duel.question) {
    return (
      <ResultScreen
        entry={entry}
        results={duel.results}
        scores={duel.scores}
        opponentName={t("bot")}
        forfeited={forfeited}
        onRematch={onRematch}
      />
    );
  }
  return (
    <QuestionScreen
      entry={entry}
      question={duel.question}
      round={duel.round}
      total={duel.total}
      timeLeftMs={duel.timeLeftMs}
      limitMs={duel.limitMs}
      scores={duel.scores}
      opponentName={t("bot")}
      own={duel.own}
      difficulty={game.settings.difficulty}
      reveal={duel.reveal}
      revealMsLeft={duel.revealMsLeft}
      onAnswer={duel.answer}
      onNext={duel.next}
      onForfeit={duel.forfeit}
    />
  );
}
