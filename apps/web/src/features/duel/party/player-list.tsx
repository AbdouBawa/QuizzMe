"use client";

import { Box, Chip, Paper, Typography } from "@quizzme/ui";
import { useTranslations } from "next-intl";
import type { PartyPlayer } from "@/convex/party-client";
import { ConfirmButton } from "@/features/duel/question/confirm-button";
import { namesOf } from "./party-state";

export interface PlayerListProps {
  readonly players: readonly PartyPlayer[];
  readonly mySeat: number;
  readonly hostSeat: number;
  readonly onRemove: (seat: number) => void;
}

/** Everybody in the waiting room, in the order they came. The host can send players away. */
export function PlayerList({ players, mySeat, hostSeat, onRemove }: PlayerListProps) {
  const t = useTranslations("Party");
  const q = useTranslations("Question");
  const names = namesOf(players);
  return (
    <Paper
      component="ul"
      elevation={0}
      aria-label={t("players")}
      sx={{ m: 0, px: 2, py: 1, listStyle: "none" }}
    >
      {players
        .toSorted((a, b) => a.seat - b.seat)
        .map(({ seat, name }) => {
          const label = names.get(seat) ?? name;
          return (
            <Box
              key={seat}
              component="li"
              sx={{ display: "flex", alignItems: "center", gap: 1, minHeight: 44 }}
            >
              <Typography component="bdi" noWrap sx={{ fontWeight: 700, minWidth: 0 }}>
                {label}
              </Typography>
              {seat === mySeat ? <Chip size="small" color="secondary" label={q("you")} /> : null}
              {seat === hostSeat ? <Chip size="small" label={t("host")} /> : null}
              {mySeat === hostSeat && seat !== mySeat ? (
                <Box sx={{ marginInlineStart: "auto", flexShrink: 0 }}>
                  <ConfirmButton
                    label={t("remove")}
                    ariaLabel={t("removeName", { name: label })}
                    title={t("removeTitle", { name: label })}
                    text={t("removeText")}
                    cancelLabel={q("giveUpCancel")}
                    confirmLabel={t("remove")}
                    onConfirm={() => {
                      onRemove(seat);
                    }}
                  />
                </Box>
              ) : null}
            </Box>
          );
        })}
    </Paper>
  );
}
