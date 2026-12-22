"use client";

import { useTranslations, useLocale } from "next-intl";
import { useEffect, useState } from "react";
import { getQuizEntry, isQuizId } from "@/quiz/registry";
import { RematchButton } from "@/features/duel/result/rematch-button";
import { ResultScreen } from "@/features/duel/result/result-screen";
import { QuestionScreen } from "@/features/duel/question/question-screen";
import { SetupScreen } from "@/features/duel/setup/setup-screen";
import { useRecordRounds } from "@/progress/use-record-rounds";
import { DEFAULT_SETTINGS, NO_BONUS, type DuelSettings } from "@/features/duel/types";
import {
  browserStorage,
  clearGame,
  newLocalDuel,
  saveGame,
  type RunningGame,
} from "./local-duel-storage";
import { resumeAfterReload } from "./resume-after-reload";
import { savedHints } from "./saved-hints";
import { useLocalDuel } from "./use-local-duel";

/**
 * Local duel against the bot: setup → questions → result. A reload brings the game back;
 * leaving the page (back button, header link) ends it. `quiz` (from the address) preselects a quiz.
 */
export function LocalDuelPage({ quiz }: { quiz?: string | undefined }) {
  const locale = useLocale();
  const [running, setRunning] = useState<RunningGame | null>(() =>
    resumeAfterReload(locale, Date.now()),
  );

  // A reload does not unmount, so the cleanup only runs when the player goes to another page.
  // The browser can also freeze the whole page and show it again later (pageshow, persisted).
  useEffect(() => {
    const endGame = () => {
      clearGame(browserStorage());
    };
    const onShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      endGame();
      setRunning(null);
    };
    window.addEventListener("pageshow", onShow);
    return () => {
      window.removeEventListener("pageshow", onShow);
      endGame();
    };
  }, []);

  const start = (settings: DuelSettings) => {
    const now = Date.now();
    const game = { settings, seed: now, startedAt: now };
    setRunning({ game, initial: newLocalDuel(game, locale) });
  };

  if (!running) {
    const chosen = quiz !== undefined && isQuizId(quiz) ? { quizId: quiz } : {};
    return <SetupScreen initial={{ ...DEFAULT_SETTINGS, ...chosen }} onStart={start} />;
  }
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
  const { phase, round, roundStartedAt, revealStartedAt, me, opponent, hint, results } = duel.state;
  const { forfeited } = duel;
  useRecordRounds(entry, String(game.seed), results);

  // Keep the game for a reload; giving up ends it for good. The clock is not a dependency,
  // so nothing is written while only time passes.
  useEffect(() => {
    if (forfeited) {
      clearGame(browserStorage());
      return;
    }
    const times = { phase, round, roundStartedAt, revealStartedAt };
    saveGame(browserStorage(), game, { ...times, me, opponent, hint, results });
  }, [game, forfeited, phase, round, roundStartedAt, revealStartedAt, me, opponent, hint, results]);

  if (duel.phase === "finished" || !duel.question) {
    return (
      <ResultScreen
        entry={entry}
        results={duel.results}
        scores={duel.scores}
        hintBonus={forfeited ? NO_BONUS : savedHints(results)}
        opponentName={t("bot")}
        forfeited={forfeited}
        rematch={<RematchButton onClick={onRematch} />}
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
      hint={duel.hint}
      hintsLeft={duel.hintsLeft}
      opponentHintUsed={duel.opponentHintUsed}
      onHint={duel.takeHint}
      onAnswer={duel.answer}
      onNext={duel.next}
      onForfeit={duel.forfeit}
    />
  );
}
