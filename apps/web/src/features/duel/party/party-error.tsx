"use client";

import { Button } from "@quizzme/ui";
import { useTranslations } from "next-intl";
import { errorCode } from "@/convex/error-code";
import { OnlineMessage } from "@/features/duel/online/online-message";
import { Link } from "@/i18n/navigation";

const KNOWN_ERRORS = [
  "already-started",
  "answered",
  "invalid-code",
  "invalid-name",
  "late",
  "no-hints-left",
  "not-enough-players",
  "not-host",
  "party-full",
  "party-not-found",
  "removed",
] as const;

export type PartyErrorKey = (typeof KNOWN_ERRORS)[number] | "unknown";

/** Message key (Party.errors) for a failure; codes a player cannot act on become "unknown". */
export function partyErrorKey(failure: unknown): PartyErrorKey {
  const code = errorCode(failure);
  return KNOWN_ERRORS.find((known) => known === code) ?? "unknown";
}

/** Turns a failure into a sentence for the player. */
export function usePartyErrorText(): (failure: unknown) => string {
  const t = useTranslations("Party");
  return (failure) => t(`errors.${partyErrorKey(failure)}`);
}

/** A full page saying why there is no party here. */
export function PartyError({ error }: { error: PartyErrorKey }) {
  const t = useTranslations("Party");
  const online = useTranslations("Online");
  return (
    <OnlineMessage
      title={online("errorTitle")}
      text={t(`errors.${error}`)}
      action={
        <Button component={Link} href="/party" variant="contained" sx={{ minHeight: 56 }}>
          {t("create")}
        </Button>
      }
    />
  );
}
