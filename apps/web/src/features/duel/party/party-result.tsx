"use client";

import { Button, Container, Stack } from "@quizzme/ui";
import { useTranslations } from "next-intl";
import type { PartyPlayer } from "@/convex/party-client";
import { LevelStats, Missed } from "@/features/duel/result/round-review";
import { getQuizEntry } from "@/quiz/registry";
import { FinalStandings } from "./final-standings";
import { PageTitle } from "./page-title";
import type { PartyScreenProps } from "./party-game";
import { namesOf, rankedPlayers } from "./party-state";
import { PlayAgain } from "./play-again";
import { Podium } from "./podium";

/** The own outcome in one line. Whoever came after the last question has none. */
function useHeadline(ranked: readonly PartyPlayer[], mySeat: number): string {
  const t = useTranslations("Party");
  const result = useTranslations("Result");
  const mine = ranked.find(({ seat }) => seat === mySeat);
  if (mine === undefined) return t("nextGame");
  const { place } = mine;
  if (place > 1) return t("place", { place, count: ranked.length });
  const shared = ranked.filter((player) => player.place === 1).length > 1;
  return shared ? t("sharedFirst") : result("won");
}

/** End of a game: podium, everybody's points, the own mistakes, and once more. */
export function PartyResult(props: PartyScreenProps) {
  const t = useTranslations("Party");
  const q = useTranslations("Question");
  const { me, board, onLeave } = props;
  const names = namesOf(board.players);
  const nameOf = (seat: number) => (seat === me.seat ? q("you") : (names.get(seat) ?? ""));
  const ranked = rankedPlayers(board.players);
  const results = me.results ?? [];
  return (
    <Container component="main" maxWidth="sm" sx={{ pt: 3 }}>
      <Stack spacing={2.5}>
        <PageTitle>{useHeadline(ranked, me.seat)}</PageTitle>
        <Podium players={ranked} nameOf={nameOf} />
        <FinalStandings players={ranked} mySeat={me.seat} nameOf={nameOf} />
        {results.length === 0 ? null : (
          <>
            <LevelStats results={results} />
            <Missed entry={getQuizEntry(board.quizId)} results={results} />
          </>
        )}
        <Button variant="outlined" onClick={onLeave} sx={{ minHeight: 56 }}>
          {t("leave")}
        </Button>
        <PlayAgain {...props} nameOf={nameOf} />
      </Stack>
    </Container>
  );
}
