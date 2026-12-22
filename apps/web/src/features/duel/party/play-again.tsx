"use client";

import { Button, Typography } from "@quizzme/ui";
import { useTranslations } from "next-intl";
import { usePartyActions } from "@/convex/party-client";
import { useServerNow } from "@/features/duel/online/use-server-now";
import type { PartyScreenProps } from "./party-game";
import { StickyActions } from "./sticky-actions";
import { useAttempt } from "./use-attempt";

export interface PlayAgainProps extends Pick<
  PartyScreenProps,
  "token" | "inviteCode" | "me" | "board" | "offset"
> {
  readonly nameOf: (seat: number) => string;
}

/** Back to the waiting room for everybody. The others can do it too if the host does nothing. */
export function PlayAgain({ token, inviteCode, me, board, offset, nameOf }: PlayAgainProps) {
  const t = useTranslations("Party");
  const { again } = usePartyActions();
  const { busy, error, attempt } = useAttempt();
  const now = useServerNow(offset);
  const { hostSeat, takeOverAt } = board;
  const allowed = hostSeat === me.seat || (takeOverAt !== null && now >= takeOverAt);
  return (
    <StickyActions error={error}>
      {allowed ? (
        <Button
          variant="contained"
          disabled={busy}
          onClick={() => {
            attempt(() => again({ token, inviteCode }));
          }}
          sx={{ minHeight: 60, fontWeight: 850, fontSize: "1.15rem" }}
        >
          {t("again")}
        </Button>
      ) : (
        <Typography component="output" sx={{ textAlign: "center", fontWeight: 700 }}>
          {t("hostContinues", { name: nameOf(hostSeat) })}
        </Typography>
      )}
    </StickyActions>
  );
}
