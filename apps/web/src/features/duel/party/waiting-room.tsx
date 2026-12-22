"use client";

import { MAX_PARTY_PLAYERS, MIN_PARTY_PLAYERS } from "@quizzme/quiz-core";
import { Button, Container, Stack, Typography } from "@quizzme/ui";
import { useTranslations } from "next-intl";
import { usePartyActions } from "@/convex/party-client";
import { DuelInfo } from "@/features/duel/online/duel-info";
import { ChangeGame } from "./change-game";
import { PageTitle } from "./page-title";
import type { PartyScreenProps } from "./party-game";
import { namesOf } from "./party-state";
import { PlayerList } from "./player-list";
import { ShareParty } from "./share-party";
import { StickyActions } from "./sticky-actions";
import { useAttempt } from "./use-attempt";

/** Before a game: share the code, see who is there, and the host starts. */
export function WaitingRoom({ token, inviteCode, me, board, onLeave }: PartyScreenProps) {
  const t = useTranslations("Party");
  const actions = usePartyActions();
  const { busy, error, attempt } = useAttempt();
  const { players, hostSeat, quizId, difficulty } = board;
  const target = { token, inviteCode };
  const isHost = hostSeat === me.seat;
  const enough = players.length >= MIN_PARTY_PLAYERS;
  const waitingFor = isHost
    ? t(enough ? "canStart" : "needPlayers")
    : t("hostStarts", { name: namesOf(players).get(hostSeat) ?? "" });
  return (
    <Container component="main" maxWidth="sm" sx={{ pt: 3 }}>
      <Stack spacing={2}>
        <PageTitle>{t("title")}</PageTitle>
        <DuelInfo quizId={quizId} difficulty={difficulty} />
        {isHost ? (
          <ChangeGame
            value={{ quizId, difficulty }}
            saving={busy}
            onChange={(settings) => {
              attempt(() => actions.configure({ ...target, ...settings }));
            }}
          />
        ) : null}
        <ShareParty inviteCode={inviteCode} />
        <Typography component="output" sx={{ fontWeight: 700 }}>
          {t("playersCount", { count: players.length, max: MAX_PARTY_PLAYERS })}
        </Typography>
        <PlayerList
          players={players}
          mySeat={me.seat}
          hostSeat={hostSeat}
          onRemove={(seat) => {
            attempt(() => actions.remove({ ...target, seat }));
          }}
        />
        <Button variant="text" onClick={onLeave} sx={{ minHeight: 48 }}>
          {t("leave")}
        </Button>
        <StickyActions error={error}>
          <Typography component="output" id="party-start" sx={{ textAlign: "center" }}>
            {waitingFor}
          </Typography>
          {isHost ? (
            <Button
              variant="contained"
              disabled={!enough || busy}
              aria-describedby="party-start"
              onClick={() => {
                attempt(() => actions.start(target));
              }}
              sx={{ minHeight: 60, fontWeight: 850, fontSize: "1.15rem" }}
            >
              {t("start")}
            </Button>
          ) : null}
        </StickyActions>
      </Stack>
    </Container>
  );
}
