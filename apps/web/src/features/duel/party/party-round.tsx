"use client";

import { DUEL_CONFIG, type Answer } from "@quizzme/quiz-core";
import { Stack, Typography } from "@quizzme/ui";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { usePartyActions, type PartyBoard } from "@/convex/party-client";
import { Loading } from "@/features/duel/online/online-message";
import { timeLeft } from "@/features/duel/online/server-clock";
import { useRevealTime } from "@/features/duel/online/use-reveal-time";
import { useServerNow } from "@/features/duel/online/use-server-now";
import { ConfirmButton } from "@/features/duel/question/confirm-button";
import { QuestionFrame } from "@/features/duel/question/question-frame";
import { RoundLine, TimeBar } from "@/features/duel/question/round-status";
import { getQuizEntry } from "@/quiz/registry";
import { usePartyErrorText } from "./party-error";
import type { PartyScreenProps } from "./party-game";
import { PartyPanel } from "./party-panel";
import { roundViewOf, type PendingAnswer } from "./party-state";
import { StandingsStrip } from "./standings-strip";

const ignoreClick = () => {
  // The server starts the next round for everybody at the same time.
};

export interface PartyRoundProps extends PartyScreenProps {
  readonly onLastRevealDone: () => void;
}

/** Answer and joker of the open round; what is not confirmed yet belongs to one round only. */
function useRoundActions(props: PartyRoundProps, roundIndex: number) {
  const locale = useLocale();
  const errorText = usePartyErrorText();
  const actions = usePartyActions();
  const [pending, setPending] = useState<PendingAnswer | null>(null);
  const [failed, setFailed] = useState<{ roundIndex: number; text: string } | null>(null);
  const { token, inviteCode, board } = props;
  const target = { token, inviteCode, game: board.game, roundIndex };
  const fail = (failure: unknown) => {
    setFailed({ roundIndex, text: errorText(failure) });
  };
  return {
    pending,
    error: failed?.roundIndex === roundIndex ? failed.text : null,
    answer: (given: Answer) => {
      setFailed(null);
      setPending({ roundIndex, answer: given });
      actions.submitAnswer({ ...target, answer: given }).catch((failure: unknown) => {
        setPending(null);
        fail(failure);
      });
    },
    hint: () => {
      actions.requestHint({ ...target, locale }).catch(fail);
    },
  };
}

interface HeaderProps extends Pick<PartyRoundProps, "board" | "me" | "onLeave"> {
  readonly round: NonNullable<PartyBoard["round"]>;
  readonly timeLeftMs: number;
}

function Header({ board, me, round, timeLeftMs, onLeave }: HeaderProps) {
  const t = useTranslations("Party");
  const q = useTranslations("Question");
  return (
    <Stack spacing={1}>
      <RoundLine
        round={round.index + 1}
        total={board.roundCount}
        difficulty={board.difficulty}
        action={
          <ConfirmButton
            label={t("leaveShort")}
            title={t("leaveTitle")}
            text={t("leaveText")}
            cancelLabel={q("giveUpCancel")}
            confirmLabel={t("leaveShort")}
            onConfirm={onLeave}
          />
        }
      />
      <StandingsStrip
        players={board.players}
        mySeat={me.seat}
        showGains={round.status === "closed"}
      />
      <TimeBar timeLeftMs={timeLeftMs} limitMs={DUEL_CONFIG.roundMs} />
    </Stack>
  );
}

/** One question for everybody. It stays mounted from round to round, like in a duel. */
export function PartyRound(props: PartyRoundProps) {
  const { me, board, offset, onLastRevealDone } = props;
  const { round, phase } = board;
  const now = useServerNow(offset);
  const revealMs = useRevealTime(board, now);
  const { pending, error, answer, hint } = useRoundActions(props, round?.index ?? 0);
  if (!round?.question) return <Loading />;

  const entry = getQuizEntry(board.quizId);
  const view = roundViewOf(me, round, pending);
  const { closed } = view;
  const timeLeftMs = closed ? 0 : timeLeft(round.deadline, now, DUEL_CONFIG.roundMs);
  return (
    <>
      {error !== null && !closed ? (
        <Typography role="alert" color="error" sx={{ pt: 2, textAlign: "center" }}>
          {error}
        </Typography>
      ) : null}
      <QuestionFrame
        entry={entry}
        question={round.question}
        header={
          <Header
            board={board}
            me={me}
            round={round}
            timeLeftMs={timeLeftMs}
            onLeave={props.onLeave}
          />
        }
        answer={view.answer}
        solutionId={round.solutionItemId}
        locked={view.locked}
        hint={view.hint}
        hintsLeft={me.hintsLeft}
        earnsBonus={me.earnsBonus}
        timeLeftMs={timeLeftMs}
        onHint={hint}
        onAnswer={answer}
        panel={
          <PartyPanel
            entry={entry}
            me={me}
            board={board}
            round={round}
            view={view}
            revealMs={revealMs}
            onNext={phase === "finished" ? onLastRevealDone : ignoreClick}
          />
        }
      />
    </>
  );
}
