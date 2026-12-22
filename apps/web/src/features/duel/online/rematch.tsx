"use client";

import { Stack, Typography } from "@quizzme/ui";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { useDuelActions, type MemberState } from "@/convex/duel-client";
import { RematchButton } from "@/features/duel/result/rematch-button";
import { useRouter } from "@/i18n/navigation";
import { errorKey, type ErrorKey } from "./online-message";
import { opponentName } from "./to-screen-props";

/** Runs `action` once the tab is visible: at once, or when the player comes back to it. */
function whenVisible(action: () => void): () => void {
  if (document.visibilityState === "visible") {
    action();
    return () => {
      // Nothing left to cancel.
    };
  }
  const check = () => {
    if (document.visibilityState !== "visible") return;
    document.removeEventListener("visibilitychange", check);
    action();
  };
  document.addEventListener("visibilitychange", check);
  return () => {
    document.removeEventListener("visibilitychange", check);
  };
}

export interface RematchProps {
  readonly token: string;
  readonly inviteCode: string;
  readonly duel: MemberState;
}

/**
 * Same opponent, same settings, no new link. Whoever asked first waits here; their page starts
 * the new duel, so it never runs without them.
 */
export function Rematch({ token, inviteCode, duel }: RematchProps) {
  const t = useTranslations("Online");
  const { askRematch, beginRematch } = useDuelActions();
  const router = useRouter();
  const [error, setError] = useState<ErrorKey | null>(null);
  const [sending, setSending] = useState(false);
  const open = useRef(false);
  useEffect(() => {
    open.current = true;
    return () => {
      open.current = false;
    };
  }, []);
  const { askedBy, next } = duel.rematch;
  // An old result opened again later must not pull the player into another duel.
  const [waited] = useState(next === null);
  const name = opponentName(duel);

  const enter = useCallback(
    (code: string) => {
      // An answer that arrives late must not pull the player out of another page.
      if (open.current) router.replace(`/d/${code}`);
    },
    [router],
  );

  const toStart = waited && askedBy === "me" && next?.phase === "lobby" ? next.inviteCode : null;
  useEffect(() => {
    if (toStart === null) return;
    return whenVisible(() => {
      const go = () => {
        enter(toStart);
      };
      // If it does not start, the lobby of the new duel offers the button for it.
      beginRematch({ token, inviteCode: toStart }).then(go, go);
    });
  }, [toStart, beginRematch, token, enter]);

  const ask = () => {
    setError(null);
    setSending(true);
    askRematch({ token, inviteCode }).then(
      ({ inviteCode: code }) => {
        if (code === null) setSending(false);
        else enter(code);
      },
      (failure: unknown) => {
        setSending(false);
        setError(errorKey(failure));
      },
    );
  };

  if (next !== null) {
    return (
      <RematchButton
        label={t("rematchOpen")}
        onClick={() => {
          enter(next.inviteCode);
        }}
      />
    );
  }
  const news = { me: "rematchWaiting", opponent: "rematchAsked" } as const;
  return (
    <Stack spacing={1}>
      <Typography component="output" sx={{ fontWeight: 800, textAlign: "center" }}>
        {askedBy === null ? null : t(news[askedBy], { name })}
      </Typography>
      <RematchButton
        label={askedBy === "opponent" ? t("rematchAccept") : undefined}
        waiting={sending || askedBy === "me"}
        onClick={ask}
      />
      {error === null ? null : (
        <Typography role="alert" color="error">
          {t(`errors.${error}`)}
        </Typography>
      )}
    </Stack>
  );
}
