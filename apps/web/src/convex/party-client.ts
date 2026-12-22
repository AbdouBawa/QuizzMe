"use client";

// Everything a party ("Lobby" in the app) needs from Convex. Guest name, server clock and
// connection come from duel-client.
import { api } from "@quizzme/backend";
import { useMutation, useQuery_experimental as useQueryResult } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useMemo, useState } from "react";

type PartyView = NonNullable<FunctionReturnType<typeof api.party.view.me>>;
export type PartyMe = Extract<PartyView, { role: "member" }>;
export type PartyVisitor = Extract<PartyView, { role: "visitor" }>;
export type PartyBoard = NonNullable<FunctionReturnType<typeof api.party.view.board>>;
export type PartyPlayer = PartyBoard["players"][number];

export type PartyQuery =
  | { readonly status: "loading" }
  | { readonly status: "error"; readonly error: Error }
  | { readonly status: "ready"; readonly party: PartyView | null };

/** The player's own part of a party, or the preview for somebody who has not joined. */
export function usePartyMe(token: string, inviteCode: string): PartyQuery {
  const result = useQueryResult({ query: api.party.view.me, args: { token, inviteCode } });
  if (result.status === "pending") return { status: "loading" };
  if (result.status === "error") return { status: "error", error: result.error };
  return { status: "ready", party: result.data };
}

/**
 * What all players see; null while it loads. The key changes when somebody is removed. Until the
 * new view is there the last one stays, so the page does not flicker.
 */
export function usePartyBoard(inviteCode: string, key: string): PartyBoard | null {
  const result = useQueryResult({ query: api.party.view.board, args: { inviteCode, key } });
  const board = result.status === "success" ? result.data : null;
  const [last, setLast] = useState<PartyBoard | null>(null);
  if (board !== null && board !== last) setLast(board);
  return board ?? last;
}

/** The mutations of a party (stable identity across renders). */
export function usePartyActions() {
  const create = useMutation(api.party.lobby.create);
  const join = useMutation(api.party.lobby.join);
  const leave = useMutation(api.party.lobby.leave);
  const remove = useMutation(api.party.lobby.remove);
  const configure = useMutation(api.party.lobby.configure);
  const start = useMutation(api.party.lobby.start);
  const again = useMutation(api.party.lobby.again);
  const submitAnswer = useMutation(api.party.play.submitAnswer);
  const requestHint = useMutation(api.party.play.requestHint);
  const wake = useMutation(api.party.play.wake);
  return useMemo(
    () => ({
      create,
      join,
      leave,
      remove,
      configure,
      start,
      again,
      submitAnswer,
      requestHint,
      wake,
    }),
    [create, join, leave, remove, configure, start, again, submitAnswer, requestHint, wake],
  );
}
