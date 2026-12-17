/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as categories from "../categories.js";
import type * as contacts from "../contacts.js";
import type * as conversations from "../conversations.js";
import type * as groupConversations from "../groupConversations.js";
import type * as groupMessages from "../groupMessages.js";
import type * as lib_branches from "../lib/branches.js";
import type * as lib_guard from "../lib/guard.js";
import type * as lib_messaging from "../lib/messaging.js";
import type * as lib_notify from "../lib/notify.js";
import type * as lib_text from "../lib/text.js";
import type * as notifications from "../notifications.js";
import type * as posts from "../posts.js";
import type * as privateConversations from "../privateConversations.js";
import type * as privateMessages from "../privateMessages.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  categories: typeof categories;
  contacts: typeof contacts;
  conversations: typeof conversations;
  groupConversations: typeof groupConversations;
  groupMessages: typeof groupMessages;
  "lib/branches": typeof lib_branches;
  "lib/guard": typeof lib_guard;
  "lib/messaging": typeof lib_messaging;
  "lib/notify": typeof lib_notify;
  "lib/text": typeof lib_text;
  notifications: typeof notifications;
  posts: typeof posts;
  privateConversations: typeof privateConversations;
  privateMessages: typeof privateMessages;
  users: typeof users;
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
