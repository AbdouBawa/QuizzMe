"use client";

import { Box, ExpressiveShape, Typography } from "@quizzme/ui";
import { useTranslations } from "next-intl";
import type { PartyPlayer } from "@/convex/party-client";
import { totalOf } from "./party-state";

/** The winner stands in the middle; screen readers still get the order of the places. */
const STEPS = [
  { order: 2, size: 104, shape: "sunny", bgcolor: "warning.main" },
  { order: 1, size: 76, shape: "cookie", bgcolor: "secondary.light" },
  { order: 3, size: 76, shape: "clover", bgcolor: "error.light" },
] as const;

export interface PodiumProps {
  /** Best first. */
  readonly players: readonly PartyPlayer[];
  readonly nameOf: (seat: number) => string;
}

/** The three best. Equal points show the same place. */
export function Podium({ players, nameOf }: PodiumProps) {
  const t = useTranslations("Party");
  return (
    <Box
      component="ol"
      aria-label={t("podium")}
      sx={{
        m: 0,
        p: 0,
        listStyle: "none",
        display: "grid",
        gridTemplateColumns: `repeat(${String(Math.min(STEPS.length, players.length))}, minmax(0, 1fr))`,
        gap: 1,
        alignItems: "end",
      }}
    >
      {STEPS.map(({ order, size, shape, bgcolor }, index) => {
        const player = players[index];
        if (player === undefined) return null;
        return (
          <Box
            key={player.seat}
            component="li"
            sx={{ order, display: "grid", justifyItems: "center", minWidth: 0, gap: 0.5 }}
          >
            <ExpressiveShape shape={shape} size={size} bgcolor={bgcolor}>
              <Typography
                component="span"
                sx={{ fontWeight: 900, fontSize: index === 0 ? "2.4rem" : "1.6rem" }}
              >
                {player.place}
              </Typography>
            </ExpressiveShape>
            <Typography component="bdi" noWrap sx={{ fontWeight: 800, maxWidth: "100%" }}>
              {nameOf(player.seat)}
            </Typography>
            <Typography sx={{ fontWeight: 850, lineHeight: 1 }}>{totalOf(player)}</Typography>
          </Box>
        );
      })}
    </Box>
  );
}
