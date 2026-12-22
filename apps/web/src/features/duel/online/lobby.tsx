"use client";

import { Button, Container, Paper, Stack, Typography } from "@quizzme/ui";
import { useTranslations } from "next-intl";
import { useState } from "react";
import type { MemberState } from "@/convex/duel-client";
import { Link } from "@/i18n/navigation";
import { CopyLink } from "./copy-link";
import { DuelInfo } from "./duel-info";
import { errorKey, type ErrorKey } from "./online-message";
import { opponentName } from "./to-screen-props";

/** The link to share. Without a language, so the friend gets the page in their own. */
export function inviteLink(inviteCode: string): string {
  return `${globalThis.location.origin}/d/${inviteCode}`;
}

function ShareLink({ inviteCode }: { inviteCode: string }) {
  const t = useTranslations("Online");
  return (
    <Paper elevation={0} sx={{ p: 2, display: "grid", gap: 1.5 }}>
      <Typography>{t("shareText")}</Typography>
      <CopyLink link={inviteLink(inviteCode)} />
    </Paper>
  );
}

export interface LobbyProps {
  readonly duel: MemberState;
  readonly inviteCode: string;
  readonly onStart: () => Promise<unknown>;
}

/** Before the duel: share the link, wait for the opponent, then the host starts. */
export function Lobby({ duel, inviteCode, onStart }: LobbyProps) {
  const t = useTranslations("Online");
  const [error, setError] = useState<ErrorKey | null>(null);
  const { opponent, isHost, isRematch } = duel;
  // In a rematch the opponent is a member from the start, which does not mean they are here.
  const here = isRematch ? "rematchAgainst" : "opponentHere";
  const status = opponent === null ? t("waiting") : t(here, { name: opponent.name });
  const startsWhen = isRematch ? t("rematchStarts", { name: opponentName(duel) }) : t("hostStarts");
  return (
    <Container component="main" maxWidth="sm" sx={{ py: 3 }}>
      <Stack spacing={2.5}>
        <Typography variant="h2" component="h1" color="primary" sx={{ fontSize: "2rem" }}>
          {t("lobbyTitle")}
        </Typography>
        <DuelInfo quizId={duel.quizId} difficulty={duel.difficulty} />
        {isHost && opponent === null ? <ShareLink inviteCode={inviteCode} /> : null}
        <Typography component="output" sx={{ fontWeight: 700 }}>
          {status}
        </Typography>
        {error === null ? null : (
          <Typography role="alert" color="error">
            {t(`errors.${error}`)}
          </Typography>
        )}
        {isHost ? (
          <Button
            variant="contained"
            disabled={opponent === null}
            onClick={() => {
              onStart().catch((failure: unknown) => {
                setError(errorKey(failure));
              });
            }}
            sx={{ minHeight: 60, fontWeight: 850, fontSize: "1.15rem" }}
          >
            {t("start")}
          </Button>
        ) : (
          <Typography>{startsWhen}</Typography>
        )}
        <Button component={Link} href="/" variant="text" sx={{ minHeight: 48 }}>
          {t("home")}
        </Button>
      </Stack>
    </Container>
  );
}
