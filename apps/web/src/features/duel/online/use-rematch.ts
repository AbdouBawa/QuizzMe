"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useDuelActions, type MemberState } from "@/convex/duel-client";
import type { DuelSettings } from "@/features/duel/types";
import { useRouter } from "@/i18n/navigation";
import { errorKey, type ErrorKey } from "./online-message";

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
 * Proposing and accepting a rematch. Whoever made the accepted proposal waits on the result; their
 * page starts the new duel, so it never runs without them.
 */
export function useRematch({ token, inviteCode, duel }: RematchProps) {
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

  /** Proposes these settings, or accepts them if the opponent wants the same. */
  const propose = (settings: DuelSettings, onProposed: () => void) => {
    setError(null);
    setSending(true);
    askRematch({ token, inviteCode, settings }).then(
      ({ inviteCode: code }) => {
        if (code !== null) {
          enter(code);
          return;
        }
        setSending(false);
        onProposed();
      },
      (failure: unknown) => {
        setSending(false);
        setError(errorKey(failure));
      },
    );
  };

  const clearError = () => {
    setError(null);
  };

  return { error, sending, enter, propose, clearError };
}
