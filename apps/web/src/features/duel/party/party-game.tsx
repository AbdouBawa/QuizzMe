"use client";

import { useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { usePartyBoard, type PartyBoard, type PartyMe } from "@/convex/party-client";
import { Countdown } from "@/features/duel/online/countdown";
import { Loading } from "@/features/duel/online/online-message";
import { useClockOffset } from "@/features/duel/online/use-server-now";
import { useRecordRounds } from "@/progress/use-record-rounds";
import { getQuizEntry } from "@/quiz/registry";
import { PartyResult } from "./party-result";
import { PartyRound } from "./party-round";
import { useWake } from "./use-wake";
import { WaitingRoom } from "./waiting-room";

const NO_ROUNDS: NonNullable<PartyMe["results"]> = [];

export interface PartyGameProps {
  readonly token: string;
  readonly inviteCode: string;
  readonly me: PartyMe;
  readonly onLeave: () => void;
}

/** A party the player belongs to. The server sets the phase for everybody. */
export function PartyGame(props: PartyGameProps) {
  const { token, inviteCode, me } = props;
  const board = usePartyBoard(inviteCode, me.key);
  const offset = useClockOffset(token);
  if (board === null) return <Loading />;
  // Nothing of the last game may stay on screen in the next one.
  return <Phase key={board.game} {...props} board={board} offset={offset} />;
}

/** What every screen of a running party gets. */
export interface PartyScreenProps extends PartyGameProps {
  readonly board: PartyBoard;
  readonly offset: number;
}

function Phase(props: PartyScreenProps) {
  const t = useTranslations("Party");
  const { token, inviteCode, me, board, offset } = props;
  const { phase, game, round } = board;
  const entry = getQuizEntry(board.quizId);
  const { preload } = entry;
  // On every screen: whoever only looks at the result is here as well.
  const mine = board.players.find(({ seat }) => seat === me.seat);
  useWake(mine?.status === "away", token, inviteCode);
  // From the waiting room on, so no loading time counts against the first question.
  useEffect(preload, [preload]);
  // The server sends the own rounds once the game is over.
  const gameKey = `party:${inviteCode.toUpperCase()}:${String(game)}`;
  useRecordRounds(entry, gameKey, me.results ?? NO_ROUNDS);
  // True once a question was on screen: then the last solution is shown before the result.
  // After a reload of a finished game it stays false, and the result comes at once.
  const [played, setPlayed] = useState(false);
  const [resultWanted, setResultWanted] = useState(false);
  if (phase === "round-open" && !played) setPlayed(true);
  const showResult = useCallback(() => {
    setResultWanted(true);
  }, []);

  if (phase === "lobby") return <WaitingRoom {...props} />;
  if (phase === "countdown") {
    return <Countdown title={t("countdown")} startsAt={round?.startsAt} offset={offset} />;
  }
  if (phase === "finished" && (!played || resultWanted)) return <PartyResult {...props} />;
  return <PartyRound {...props} onLastRevealDone={showResult} />;
}
