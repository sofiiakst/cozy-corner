import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { assertServer, fail, publicUser, requireUser } from "./lib/guard.js";
import { insertPrivateMessage, requirePrivateMember } from "./lib/messaging.js";
import { pairKey } from "./lib/text.js";

/**
 * 4.1: πρώτο μήνυμα προς τον συντάκτη ενός post. Αν υπάρχει ήδη συνομιλία με
 * αυτόν τον χρήστη, το μήνυμα μπαίνει σε αυτήν (μία ιδιωτική συνομιλία ανά ζεύγος).
 */
export const start = mutation({
  args: {
    serverKey: v.string(),
    userId: v.id("users"),
    recipientId: v.id("users"),
    text: v.string(),
  },
  handler: async (ctx, { serverKey, userId, recipientId, text }) => {
    assertServer(serverKey);
    await requireUser(ctx, userId);
    if (userId === recipientId) fail("invalid", "δεν μπορείς να στείλεις μήνυμα στον εαυτό σου");
    if (!(await ctx.db.get(recipientId))) fail("not_found", "άγνωστος χρήστης");

    const key = pairKey(userId, recipientId);
    let conversation = await ctx.db
      .query("privateConversations")
      .withIndex("by_pair", (q) => q.eq("pairKey", key))
      .first();
    const created = conversation === null;
    if (created) {
      const id = await ctx.db.insert("privateConversations", {
        senderId: userId,
        recipientId,
        pairKey: key,
        lastMessageTime: 0,
      });
      conversation = await ctx.db.get(id);
    }
    const messageId = await insertPrivateMessage(ctx, conversation, userId, text);
    return { conversationId: conversation._id, messageId, created };
  },
});

/** Σελίδα post: υπάρχει ήδη συνομιλία με τον συντάκτη; */
export const findBetween = query({
  args: { serverKey: v.string(), userId: v.id("users"), otherUserId: v.id("users") },
  handler: async (ctx, { serverKey, userId, otherUserId }) => {
    assertServer(serverKey);
    const conversation = await ctx.db
      .query("privateConversations")
      .withIndex("by_pair", (q) => q.eq("pairKey", pairKey(userId, otherUserId)))
      .first();
    return conversation ? { conversationId: conversation._id } : null;
  },
});

export const get = query({
  args: {
    serverKey: v.string(),
    userId: v.id("users"),
    conversationId: v.id("privateConversations"),
  },
  handler: async (ctx, { serverKey, userId, conversationId }) => {
    assertServer(serverKey);
    const conversation = await requirePrivateMember(ctx, userId, conversationId);
    const otherId =
      conversation.senderId === userId ? conversation.recipientId : conversation.senderId;
    const other = await ctx.db.get(otherId);
    return {
      id: conversation._id,
      type: "private",
      title: other?.name ?? "",
      other: other ? publicUser(other) : null,
      memberIds: [conversation.senderId, conversation.recipientId],
      lastMessageTime: conversation.lastMessageTime,
    };
  },
});
