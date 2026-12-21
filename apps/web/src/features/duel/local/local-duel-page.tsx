"use client";

import { useTranslations, useLocale } from "next-intl";
import { useEffect, useState } from "react";
import { getQuizEntry } from "@/features/duel/registry";
import { ResultScreen } from "@/features/duel/result/result-screen";
import { QuestionScreen } from "@/features/duel/question/question-screen";
import { SetupScreen } from "@/features/duel/setup/setup-screen";
import { DEFAULT_SETTINGS, type DuelSettings } from "@/features/duel/types";
import { initLocalDuel } from "./local-duel-reducer";
import {
  browserStorage,
  clearGame,
  loadGame,
  restoreLocalDuel,
  saveGame,
  type GameId,
} from "./local-duel-storage";
import { useLocalDuel } from "./use-local-duel";

/** Local duel against the bot: setup → questions → result. A reload brings the game back. */
export function LocalDuelPage() {
  const [game, setGame] = useState<GameId | null>(() => loadGame(browserStorage())?.game ?? null);
  const [settings, setSettings] = useState<DuelSettings>(game?.settings ?? DEFAULT_SETTINGS);

  const start = (chosen: DuelSettings) => {
    const now = Date.now();
    setSettings(chosen);
    setGame({ settings: chosen, seed: now, startedAt: now });
  };

  if (!game) return <SetupScreen initial={settings} onStart={start} />;
  return (
    <LocalDuel
      key={game.seed}
      game={game}
      onRematch={() => {
        start(game.settings);
      }}
    />
  );
}

function LocalDuel({ game, onRematch }: { game: GameId; onRematch: () => void }) {
  const t = useTranslations("Setup");
  const locale = useLocale();
  const entry = getQuizEntry(game.settings.quizId);
  const [initial] = useState(() => {
    const saved = loadGame(browserStorage());
    const resumable = saved?.game.seed === game.seed ? saved : null;
    return resumable
      ? restoreLocalDuel({
          saved: resumable,
          definition: entry.definition,
          locale,
          now: Date.now(),
        })
      : initLocalDuel({
          definition: entry.definition,
          settings: game.settings,
          locale,
          seed: game.seed,
          now: game.startedAt,
        });
  });
  const duel = useLocalDuel(initial);
  const { state } = duel;

  // Keep the game for a reload; giving up ends it for good.
  useEffect(() => {
    if (state.forfeited) clearGame(browserStorage());
    else saveGame(browserStorage(), game, state);
  }, [game, state]);

  if (duel.phase === "finished" || !duel.question) {
    return (
      <ResultScreen
        entry={entry}
        results={duel.results}
        scores={duel.scores}
        opponentName={t("bot")}
        forfeited={duel.forfeited}
        onRematch={onRematch}
        onHome={() => {
          clearGame(browserStorage());
        }}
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
