"use client";

import { useTranslations, useLocale } from "next-intl";
import { useState } from "react";
import { getQuizEntry } from "@/features/duel/registry";
import { ResultScreen } from "@/features/duel/result/result-screen";
import { QuestionScreen } from "@/features/duel/question/question-screen";
import { SetupScreen } from "@/features/duel/setup/setup-screen";
import { DEFAULT_SETTINGS, type DuelSettings } from "@/features/duel/types";
import { useLocalDuel } from "./use-local-duel";

interface Game {
  readonly settings: DuelSettings;
  readonly seed: number;
  readonly startedAt: number;
}

/** Local duel against the bot: setup → questions → result. */
export function LocalDuelPage() {
  const [settings, setSettings] = useState<DuelSettings>(DEFAULT_SETTINGS);
  const [game, setGame] = useState<Game | null>(null);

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

function LocalDuel({ game, onRematch }: { game: Game; onRematch: () => void }) {
  const t = useTranslations("Setup");
  const locale = useLocale();
  const entry = getQuizEntry(game.settings.quizId);
  const duel = useLocalDuel({
    definition: entry.definition,
    settings: game.settings,
    locale,
    seed: game.seed,
    now: game.startedAt,
  });

  if (duel.phase === "finished" || !duel.question) {
    return (
      <ResultScreen
        entry={entry}
        results={duel.results}
        scores={duel.scores}
        opponentName={t("bot")}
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
      onAnswer={duel.answer}
      onNext={duel.next}
    />
  );
}
