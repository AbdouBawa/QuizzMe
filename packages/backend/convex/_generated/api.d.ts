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
import type * as duels from "../duels.js";
import type * as examples from "../examples.js";
import type * as guest from "../guest.js";
import type * as lobby from "../lobby.js";
import type * as play from "../play.js";
import type * as players from "../players.js";
import type * as registry from "../registry.js";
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
  duels: typeof duels;
  examples: typeof examples;
  guest: typeof guest;
  lobby: typeof lobby;
  play: typeof play;
  players: typeof players;
  registry: typeof registry;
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
