"use client";

import { Box, Typography } from "@quizzme/ui";
import { useTranslations } from "next-intl";
import type { PartyPlayer } from "@/convex/party-client";
import { namesOf, stripPlayers, totalOf } from "./party-state";

export interface StandingsStripProps {
  readonly players: readonly PartyPlayer[];
  readonly mySeat: number;
  /** While the solution is shown: what the last question brought. */
  readonly showGains: boolean;
}

/** The best players and the own place, always in view and always equally high. */
export function StandingsStrip({ players, mySeat, showGains }: StandingsStripProps) {
  const t = useTranslations("Party");
  const q = useTranslations("Question");
  const names = namesOf(players);
  const shown = stripPlayers(players, mySeat);
  return (
    <Box
      component="ol"
      aria-label={t("standings")}
      sx={{
        m: 0,
        p: 0,
        listStyle: "none",
        display: "grid",
        gridTemplateColumns: `repeat(${String(shown.length)}, minmax(0, 1fr))`,
        gap: 0.75,
        height: 48,
      }}
    >
      {shown.map((player) => {
        const { seat, name, place, lastPoints, status } = player;
        const mine = seat === mySeat;
        return (
          <Box
            key={seat}
            component="li"
            data-mine={mine}
            sx={{
              bgcolor: mine ? "secondary.light" : "background.paper",
              borderRadius: "16px 16px 16px 6px",
              px: 1,
              display: "grid",
              alignContent: "center",
              opacity: status === "here" ? 1 : 0.55,
            }}
          >
            <Typography noWrap sx={{ fontSize: "0.8rem", fontWeight: 700, lineHeight: 1.3 }}>
              {t("placeShort", { place })} <bdi>{mine ? q("you") : (names.get(seat) ?? name)}</bdi>
            </Typography>
            <Typography noWrap sx={{ fontWeight: 850, lineHeight: 1.2 }}>
              {totalOf(player)}
              {showGains && lastPoints > 0 ? (
                <Box
                  component="span"
                  // Its own block, or right-to-left text would join it with the total.
                  sx={{
                    display: "inline-block",
                    marginInlineStart: 0.5,
                    fontSize: "0.75rem",
                    color: "success.main",
                  }}
                >
                  {q("points", { points: lastPoints })}
                </Box>
              ) : null}
            </Typography>
          </Box>
        );
      })}
    </Box>
  );
}
