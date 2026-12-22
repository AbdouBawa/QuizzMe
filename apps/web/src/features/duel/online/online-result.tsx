"use client";

import { Button } from "@quizzme/ui";
import { useTranslations } from "next-intl";
import type { MemberState } from "@/convex/duel-client";
import { ResultScreen } from "@/features/duel/result/result-screen";
import { Link } from "@/i18n/navigation";
import { getQuizEntry } from "@/quiz/registry";
import { Rematch } from "./rematch";
import { opponentName, scoresOf } from "./to-screen-props";

export interface OnlineResultProps {
  readonly token: string;
  readonly inviteCode: string;
  readonly duel: MemberState;
}

/** The result, a rematch against the same friend, or a duel against somebody else. */
export function OnlineResult({ token, inviteCode, duel }: OnlineResultProps) {
  const t = useTranslations("Online");
  return (
    <ResultScreen
      entry={getQuizEntry(duel.quizId)}
      results={duel.results ?? []}
      scores={scoresOf(duel)}
      hintBonus={{ me: duel.me.hintBonus, opponent: duel.opponent?.hintBonus ?? 0 }}
      opponentName={opponentName(duel)}
      forfeited={duel.forfeited === "me"}
      opponentForfeited={duel.forfeited === "opponent"}
      rematch={<Rematch token={token} inviteCode={inviteCode} duel={duel} />}
      otherDuel={
        <Button component={Link} href="/play" variant="outlined" sx={{ minHeight: 56 }}>
          {t("otherOpponent")}
        </Button>
      }
    />
  );
}
