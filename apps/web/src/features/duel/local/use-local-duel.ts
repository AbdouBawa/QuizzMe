"use client";

import { DUEL_CONFIG, toPublicQuestion, type Answer } from "@quizzme/quiz-core";
import { NO_ANSWER, type OwnAnswerState } from "@/features/duel/question/own-answer";
import { useCallback, useEffect, useMemo, useReducer } from "react";
import {
  botHintShown,
  localDuelReducer,
  myHintsLeft,
  totalScores,
  type LocalDuelState,
} from "./local-duel-reducer";

const TICK_MS = 200;

/**
 * Runs a local duel against the bot: reducer plus a clock that ticks while a question is open.
 * `initial` is a new game (initLocalDuel) or a restored one (resumeGame).
 */
export function useLocalDuel(initial: LocalDuelState) {
  const [state, dispatch] = useReducer(localDuelReducer, initial);
  const { phase } = state;

  useEffect(() => {
    if (phase !== "question") return undefined;
    const timer = setInterval(() => {
      dispatch({ type: "tick", now: Date.now() });
    }, TICK_MS);
    return () => {
      clearInterval(timer);
    };
  }, [phase]);

  const answer = useCallback((given: Answer) => {
    dispatch({ type: "answer", answer: given, now: Date.now() });
  }, []);
  const next = useCallback(() => {
    dispatch({ type: "next", now: Date.now() });
  }, []);

  const forfeit = useCallback(() => {
    dispatch({ type: "forfeit", now: Date.now() });
  }, []);

  const takeHint = useCallback(() => {
    dispatch({ type: "hint", now: Date.now() });
  }, []);

  const question = state.questions[state.round];
  const publicQuestion = useMemo(() => (question ? toPublicQuestion(question) : null), [question]);
  const timeLeftMs = Math.max(0, state.limitMs - (state.now - state.roundStartedAt));
  // Time left of the reveal; the state's clock is frozen during it, so this stays stable.
  const revealMsLeft = Math.max(0, DUEL_CONFIG.revealMs - (state.now - state.revealStartedAt));
  const reveal = phase === "reveal" ? (state.results.at(-1) ?? null) : null;
  // Bot mode: the own result is shown right away, before the bot has answered.
  const own: OwnAnswerState =
    state.me && question
      ? { kind: "judged", result: state.me, solutionId: question.itemId }
      : NO_ANSWER;

  return {
    phase,
    question: publicQuestion,
    round: state.round + 1,
    total: state.questions.length,
    limitMs: state.limitMs,
    timeLeftMs,
    own,
    reveal,
    revealMsLeft,
    state,
    results: state.results,
    scores: totalScores(state.results),
    hint: state.hint,
    hintsLeft: myHintsLeft(state),
    opponentHintUsed: botHintShown(state),
    takeHint,
    answer,
    next,
    forfeit,
    forfeited: state.forfeited,
  };
}
