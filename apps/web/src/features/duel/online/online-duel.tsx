"use client";

import { DUEL_CONFIG, type Answer } from "@quizzme/quiz-core";
import { Typography } from "@quizzme/ui";
import { useLocale, useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { useDuelActions, type MemberState } from "@/convex/duel-client";
import { QuestionScreen } from "@/features/duel/question/question-screen";
import { getQuizEntry } from "@/quiz/registry";
import { useRecordRounds } from "@/progress/use-record-rounds";
import { Countdown } from "./countdown";
import { Lobby } from "./lobby";
import { errorKey, Loading, type ErrorKey } from "./online-message";
import { OnlineResult } from "./online-result";
import { timeLeft } from "./server-clock";
import { opponentName, ownState, revealOf, scoresOf, type PendingAnswer } from "./to-screen-props";
import { useRevealTime } from "./use-reveal-time";
import { useClockOffset, useServerNow } from "./use-server-now";

const NO_ROUNDS: NonNullable<MemberState["results"]> = [];

const ignoreClick = () => {
  // The server starts the next round for both players at the same time.
};

export interface OnlineDuelProps {
  readonly token: string;
  readonly inviteCode: string;
  readonly duel: MemberState;
}

/** A duel the player belongs to: lobby, countdown, questions, result. The server sets the phase. */
export function OnlineDuel({ token, inviteCode, duel }: OnlineDuelProps) {
  const t = useTranslations("Online");
  const { start } = useDuelActions();
  const offset = useClockOffset(token);
  const { preload } = getQuizEntry(duel.quizId);
  // From the lobby on, so no loading time counts against the first question.
  useEffect(preload, [preload]);
  // The server sends all rounds once the duel is over. It accepts the code in any case.
  useRecordRounds(getQuizEntry(duel.quizId), inviteCode.toUpperCase(), duel.results ?? NO_ROUNDS);
  // True once a question was on screen: then the last solution is shown before the result.
  // After a reload of a finished duel it stays false, and the result comes at once.
  const [played, setPlayed] = useState(false);
  const [resultWanted, setResultWanted] = useState(false);
  if (duel.phase === "round-open" && !played) setPlayed(true);
  const showResult = useCallback(() => {
    setResultWanted(true);
  }, []);

  if (duel.phase === "lobby") {
    return (
      <Lobby duel={duel} inviteCode={inviteCode} onStart={() => start({ token, inviteCode })} />
    );
  }
  if (duel.phase === "countdown") {
    const title = t("countdown", { name: opponentName(duel) });
    return <Countdown title={title} startsAt={duel.round?.startsAt} offset={offset} />;
  }
  const lastReveal = played && !resultWanted && duel.forfeited === null;
  if (duel.phase === "finished" && !lastReveal) {
    return <OnlineResult token={token} inviteCode={inviteCode} duel={duel} />;
  }
  return (
    <OnlineRound
      token={token}
      inviteCode={inviteCode}
      duel={duel}
      offset={offset}
      onLastRevealDone={showResult}
    />
  );
}

interface OnlineRoundProps extends OnlineDuelProps {
  readonly offset: number;
  readonly onLastRevealDone: () => void;
}

/**
 * The rounds. It stays mounted from round to round, so an open "give up" dialog does not vanish;
 * local state therefore carries the round it belongs to.
 */
function OnlineRound({ token, inviteCode, duel, offset, onLastRevealDone }: OnlineRoundProps) {
  const t = useTranslations("Online");
  const locale = useLocale();
  const actions = useDuelActions();
  const now = useServerNow(offset);
  const [pending, setPending] = useState<PendingAnswer | null>(null);
  const [failed, setFailed] = useState<{ roundIndex: number; error: ErrorKey } | null>(null);
  const revealMsLeft = useRevealTime(duel, now);
  const { round } = duel;
  if (!round?.question) return <Loading />;

  const { roundMs } = DUEL_CONFIG;
  const reveal = revealOf(duel);
  const roundIndex = round.index;
  const target = { token, inviteCode, roundIndex };
  const error = failed?.roundIndex === roundIndex ? failed.error : null;
  const fail = (failure: unknown) => {
    setFailed({ roundIndex, error: errorKey(failure) });
  };
  const answer = (given: Answer) => {
    setFailed(null);
    setPending({ roundIndex, answer: given });
    actions.submitAnswer({ ...target, answer: given }).catch((failure: unknown) => {
      setPending(null);
      fail(failure);
    });
  };
  return (
    <>
      {error !== null && reveal === null ? (
        <Typography role="alert" color="error" sx={{ pt: 2, textAlign: "center" }}>
          {t(`errors.${error}`)}
        </Typography>
      ) : null}
      <QuestionScreen
        entry={getQuizEntry(duel.quizId)}
        question={round.question}
        round={roundIndex + 1}
        total={duel.roundCount}
        difficulty={duel.difficulty}
        timeLeftMs={timeLeft(round.deadline, now, roundMs)}
        limitMs={roundMs}
        scores={scoresOf(duel)}
        opponentName={opponentName(duel)}
        own={ownState(duel, pending)}
        reveal={reveal}
        hint={round.myHint}
        hintsLeft={round.myHintsLeft}
        opponentHintUsed={round.opponentHintUsed}
        onHint={() => {
          actions.requestHint({ ...target, locale }).catch(fail);
        }}
        onAnswer={answer}
        revealMsLeft={revealMsLeft}
        onNext={duel.phase === "finished" ? onLastRevealDone : ignoreClick}
        onForfeit={() => {
          actions.giveUp({ token, inviteCode }).catch(fail);
        }}
      />
    </>
  );
}
