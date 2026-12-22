"use client";

// Everything the online duel needs from Convex. Features use only this file, never convex itself.
import { api } from "@quizzme/backend";
import {
  useConvexConnectionState,
  useMutation,
  useQuery_experimental as useQueryResult,
} from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useMemo } from "react";

export type DuelState = NonNullable<FunctionReturnType<typeof api.online.state>>;
export type MemberState = Extract<DuelState, { role: "member" }>;
export type VisitorState = Extract<DuelState, { role: "visitor" }>;

export type DuelQuery =
  | { readonly status: "loading" }
  | { readonly status: "error"; readonly error: Error }
  | { readonly status: "ready"; readonly duel: DuelState | null };

/** Live state of a duel. A guest the server does not know yet gets the join preview. */
export function useDuelState(token: string, inviteCode: string): DuelQuery {
  const result = useQueryResult({ query: api.online.state, args: { token, inviteCode } });
  if (result.status === "pending") return { status: "loading" };
  if (result.status === "error") return { status: "error", error: result.error };
  return { status: "ready", duel: result.data };
}

/** The mutations of the online duel (stable identity across renders). */
export function useDuelActions() {
  const ensurePlayer = useMutation(api.players.ensure);
  const serverNow = useMutation(api.clock.now);
  const create = useMutation(api.duels.create);
  const join = useMutation(api.duels.join);
  const start = useMutation(api.duels.start);
  const submitAnswer = useMutation(api.duels.submitAnswer);
  const requestHint = useMutation(api.duels.requestHint);
  const giveUp = useMutation(api.forfeit.giveUp);
  const askRematch = useMutation(api.rematch.ask);
  const beginRematch = useMutation(api.rematch.begin);
  return useMemo(
    () => ({
      ensurePlayer,
      serverNow,
      create,
      join,
      start,
      submitAnswer,
      requestHint,
      giveUp,
      askRematch,
      beginRematch,
    }),
    [
      ensurePlayer,
      serverNow,
      create,
      join,
      start,
      submitAnswer,
      requestHint,
      giveUp,
      askRematch,
      beginRematch,
    ],
  );
}

export function useConnected(): boolean {
  return useConvexConnectionState().isWebSocketConnected;
}
