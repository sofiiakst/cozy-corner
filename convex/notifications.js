import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { assertServer } from "./lib/guard.js";

/**
 * Οι ειδοποιήσεις που ο χρήστης δεν πρόλαβε ζωντανά (δεν είχε ανοιχτή σελίδα).
 * Τις γράφει ο παρατηρητής ConvexInbox του server και τις διαβάζει η σελίδα
 * μόλις ανοίξει (GET /api/notifications).
 */
const KINDS = v.union(
  v.literal("message"),
  v.literal("contact_request"),
  v.literal("contact_accepted"),
  v.literal("contact_declined"),
);

export const add = mutation({
  args: { serverKey: v.string(), userId: v.string(), kind: KINDS, data: v.any() },
  handler: async (ctx, { serverKey, userId, kind, data }) => {
    assertServer(serverKey);
    const user = ctx.db.normalizeId("users", userId);
    if (!user) return null; // ο χρήστης δεν είναι στη βάση: δεν έχει πού να πάει
    return ctx.db.insert("notifications", { userId: user, kind, data, seen: false });
  },
});

/** Οι αδιάβαστες, η παλαιότερη πρώτη (με τη σειρά που συνέβησαν). */
export const unread = query({
  args: { serverKey: v.string(), userId: v.string() },
  handler: async (ctx, { serverKey, userId }) => {
    assertServer(serverKey);
    const user = ctx.db.normalizeId("users", userId);
    if (!user) return [];
    const rows = await ctx.db
      .query("notifications")
      .withIndex("by_user_seen", (q) => q.eq("userId", user).eq("seen", false))
      .order("desc")
      .take(50);
    return rows.reverse().map((row) => ({
      id: row._id,
      kind: row.kind,
      data: row.data,
      createdAt: row._creationTime,
    }));
  },
});

export const markSeen = mutation({
  args: { serverKey: v.string(), userId: v.string(), ids: v.array(v.id("notifications")) },
  handler: async (ctx, { serverKey, userId, ids }) => {
    assertServer(serverKey);
    for (const id of ids) {
      const row = await ctx.db.get(id);
      if (row && row.userId === userId) await ctx.db.patch(id, { seen: true });
    }
  },
});
