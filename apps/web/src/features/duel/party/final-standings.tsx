"use client";

import { Box, Paper, Typography } from "@quizzme/ui";
import { useTranslations } from "next-intl";
import type { PartyPlayer } from "@/convex/party-client";
import { totalOf } from "./party-state";

export interface FinalStandingsProps {
  readonly players: readonly PartyPlayer[];
  readonly mySeat: number;
  readonly nameOf: (seat: number) => string;
}

function Remarks({ player }: { player: PartyPlayer }) {
  const t = useTranslations("Party");
  const { hintBonus, status } = player;
  const remarks = [
    ...(hintBonus > 0 ? [t("hintBonus", { bonus: hintBonus })] : []),
    ...(status === "left" ? [t("left")] : []),
  ];
  return remarks.length === 0 ? null : (
    <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
      {remarks.join(" · ")}
    </Typography>
  );
}

/** Every player with place and points; points for saved jokers are already in them. */
export function FinalStandings({ players, mySeat, nameOf }: FinalStandingsProps) {
  const t = useTranslations("Party");
  return (
    <Paper
      component="ol"
      elevation={0}
      aria-label={t("standings")}
      sx={{ m: 0, p: 1, listStyle: "none", display: "grid", gap: 0.5 }}
    >
      {players.map((player) => (
        <Box
          key={player.seat}
          component="li"
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1.25,
            px: 1.5,
            py: 0.75,
            borderRadius: "16px 16px 16px 6px",
            bgcolor: player.seat === mySeat ? "secondary.light" : undefined,
          }}
        >
          <Typography sx={{ fontWeight: 850, minWidth: 24 }}>
            {t("placeShort", { place: player.place })}
          </Typography>
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography noWrap sx={{ fontWeight: 700 }}>
              <bdi>{nameOf(player.seat)}</bdi>
            </Typography>
            <Remarks player={player} />
          </Box>
          <Typography sx={{ fontWeight: 850 }}>{totalOf(player)}</Typography>
        </Box>
      ))}
    </Paper>
  );
}
