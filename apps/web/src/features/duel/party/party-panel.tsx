"use client";

import { Typography } from "@quizzme/ui";
import { useLocale, useTranslations } from "next-intl";
import type { PartyBoard, PartyMe } from "@/convex/party-client";
import { OwnSection } from "@/features/duel/question/own-section";
import { ResultPanel } from "@/features/duel/question/result-panel";
import type { QuizEntry } from "@/quiz/registry";
import type { RoundView } from "./party-state";

export interface PartyPanelProps {
  readonly entry: QuizEntry;
  readonly me: PartyMe;
  readonly board: PartyBoard;
  readonly round: NonNullable<PartyBoard["round"]>;
  readonly view: RoundView;
  readonly revealMs: number;
  readonly onNext: () => void;
}

/** For latecomers: when they can play, and the solution once it is out. */
function Watching({ entry, board, round }: Pick<PartyPanelProps, "entry" | "board" | "round">) {
  const t = useTranslations("Party");
  const q = useTranslations("Question");
  const locale = useLocale();
  const isLast = round.index + 1 >= board.roundCount;
  return (
    <>
      <Typography sx={{ fontWeight: 700 }}>{t(isLast ? "nextGame" : "nextQuestion")}</Typography>
      {round.solutionItemId === null ? null : (
        <Typography>
          {q("solution", { name: entry.itemLabel(round.solutionItemId, locale) })}
        </Typography>
      )}
    </>
  );
}

/** After the own answer: how many others have answered, then the solution and the own place. */
export function PartyPanel(props: PartyPanelProps) {
  const t = useTranslations("Party");
  const { entry, me, board, round, view } = props;
  const { players } = board;
  const { closed } = view;
  const place = players.find(({ seat }) => seat === me.seat)?.place ?? players.length;
  return (
    <ResultPanel
      closed={closed}
      isLast={round.index + 1 >= board.roundCount}
      revealMs={props.revealMs}
      onNext={props.onNext}
    >
      {view.watching ? (
        <Watching entry={entry} board={board} round={round} />
      ) : (
        <OwnSection
          entry={entry}
          own={view.own}
          hintUsed={view.hint !== null}
          solutionId={round.solutionItemId}
        />
      )}
      <Typography color="text.secondary">
        {closed
          ? t("place", { place, count: players.length })
          : t("answered", { answered: round.answered, expected: round.expected })}
      </Typography>
    </ResultPanel>
  );
}
