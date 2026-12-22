/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as assets from "../assets.js";
import type * as clock from "../clock.js";
import type * as duels from "../duels.js";
import type * as forfeit from "../forfeit.js";
import type * as guest from "../guest.js";
import type * as lobby from "../lobby.js";
import type * as online from "../online.js";
import type * as party_data from "../party/data.js";
import type * as party_lobby from "../party/lobby.js";
import type * as party_play from "../party/play.js";
import type * as party_rounds from "../party/rounds.js";
import type * as party_shapes from "../party/shapes.js";
import type * as party_validators from "../party/validators.js";
import type * as party_view from "../party/view.js";
import type * as play from "../play.js";
import type * as players from "../players.js";
import type * as registry from "../registry.js";
import type * as rematch from "../rematch.js";
import type * as rounds from "../rounds.js";
import type * as validators from "../validators.js";
import type * as view from "../view.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  assets: typeof assets;
  clock: typeof clock;
  duels: typeof duels;
  forfeit: typeof forfeit;
  guest: typeof guest;
  lobby: typeof lobby;
  online: typeof online;
  "party/data": typeof party_data;
  "party/lobby": typeof party_lobby;
  "party/play": typeof party_play;
  "party/rounds": typeof party_rounds;
  "party/shapes": typeof party_shapes;
  "party/validators": typeof party_validators;
  "party/view": typeof party_view;
  play: typeof play;
  players: typeof players;
  registry: typeof registry;
  rematch: typeof rematch;
  rounds: typeof rounds;
  validators: typeof validators;
  view: typeof view;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
