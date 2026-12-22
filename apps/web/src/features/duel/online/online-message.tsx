"use client";

import { Button, Container, Stack, Typography } from "@quizzme/ui";
import { useTranslations } from "next-intl";
import { useEffect, useState, type ReactNode } from "react";
import { useConnected } from "@/convex/duel-client";
import { errorCode } from "@/convex/error-code";
import { Link } from "@/i18n/navigation";

const KNOWN_ERRORS = [
  "already-started",
  "answered",
  "duel-full",
  "duel-not-found",
  "invalid-code",
  "invalid-name",
  "late",
  "no-hints-left",
  "no-opponent",
  "not-joinable",
] as const;

export type ErrorKey = (typeof KNOWN_ERRORS)[number] | "unknown";

/** Message key (Online.errors) for a failure; codes a player cannot act on become "unknown". */
export function errorKey(error: unknown): ErrorKey {
  const code = errorCode(error);
  return KNOWN_ERRORS.find((known) => known === code) ?? "unknown";
}

export interface OnlineMessageProps {
  readonly title: string;
  readonly text?: string;
  /** The first way out; a new duel if missing. */
  readonly action?: ReactNode;
}

/** A full page with one message and the ways out. */
export function OnlineMessage({ title, text, action }: OnlineMessageProps) {
  const t = useTranslations("Online");
  return (
    <Container component="main" maxWidth="sm" sx={{ py: 3 }}>
      <Stack spacing={2.5}>
        <Typography variant="h2" component="h1" color="primary" sx={{ fontSize: "2rem" }}>
          {title}
        </Typography>
        {text === undefined ? null : <Typography>{text}</Typography>}
        {action ?? (
          <Button component={Link} href="/play" variant="contained" sx={{ minHeight: 56 }}>
            {t("newDuel")}
          </Button>
        )}
        <Button component={Link} href="/" variant="outlined" sx={{ minHeight: 56 }}>
          {t("home")}
        </Button>
      </Stack>
    </Container>
  );
}

export function Unavailable() {
  const t = useTranslations("Online");
  return <OnlineMessage title={t("unavailableTitle")} text={t("unavailableText")} />;
}

const PATIENCE_MS = 5_000;

/** Loading state that says so when there is still no connection after a few seconds. */
export function Loading() {
  const t = useTranslations("Online");
  const connected = useConnected();
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => {
      setSlow(true);
    }, PATIENCE_MS);
    return () => {
      clearTimeout(timer);
    };
  }, []);
  if (slow && !connected) {
    return <OnlineMessage title={t("offlineTitle")} text={t("offlineText")} />;
  }
  return (
    <Container component="main" maxWidth="sm" sx={{ py: 3 }}>
      <Typography component="output">{t("loading")}</Typography>
    </Container>
  );
}
