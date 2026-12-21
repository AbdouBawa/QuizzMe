"use client";

import { toPublicQuestion, type Answer } from "@quizzme/quiz-core";
import { NO_ANSWER, type OwnAnswerState } from "@/features/duel/question/own-answer";
import { useCallback, useEffect, useMemo, useReducer } from "react";
import {
  initLocalDuel,
  localDuelReducer,
  totalScores,
  type LocalDuelInit,
} from "./local-duel-reducer";

const TICK_MS = 200;

/** Runs a local duel against the bot: reducer plus a clock that ticks while a question is open. */
export function useLocalDuel(init: LocalDuelInit) {
  const [state, dispatch] = useReducer(localDuelReducer, init, initLocalDuel);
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

  const question = state.questions[state.round];
  const publicQuestion = useMemo(() => (question ? toPublicQuestion(question) : null), [question]);
  const timeLeftMs = Math.max(0, state.limitMs - (state.now - state.roundStartedAt));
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
    results: state.results,
    scores: totalScores(state.results),
    answer,
    next,
  };
}
