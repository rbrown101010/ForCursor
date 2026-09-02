/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as activity from "../activity.js";
import type * as agent from "../agent.js";
import type * as boards from "../boards.js";
import type * as conversations from "../conversations.js";
import type * as lib_docs from "../lib/docs.js";
import type * as lib_helpers from "../lib/helpers.js";
import type * as metrics from "../metrics.js";
import type * as projects from "../projects.js";
import type * as seed from "../seed.js";
import type * as seedData from "../seedData.js";
import type * as signups from "../signups.js";
import type * as social from "../social.js";
import type * as watch from "../watch.js";
import type * as whiteboard from "../whiteboard.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  activity: typeof activity;
  agent: typeof agent;
  boards: typeof boards;
  conversations: typeof conversations;
  "lib/docs": typeof lib_docs;
  "lib/helpers": typeof lib_helpers;
  metrics: typeof metrics;
  projects: typeof projects;
  seed: typeof seed;
  seedData: typeof seedData;
  signups: typeof signups;
  social: typeof social;
  watch: typeof watch;
  whiteboard: typeof whiteboard;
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
