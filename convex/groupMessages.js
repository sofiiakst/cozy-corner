import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { assertServer } from "./lib/guard.js";
import { insertGroupMessage, requireGroupMember } from "./lib/messaging.js";
import { clearMessageNotifications } from "./lib/notify.js";

const PAGE_SIZE = 15; // ιστορικό ομαδικής συνομιλίας: 15 ανά φορά

export const send = mutation({
  args: {
    serverKey: v.string(),
    userId: v.id("users"),
    conversationId: v.id("groupConversations"),
    text: v.string(),
  },
  handler: async (ctx, { serverKey, userId, conversationId, text }) => {
    assertServer(serverKey);
    await requireGroupMember(ctx, userId, conversationId);
    return insertGroupMessage(ctx, conversationId, userId, text);
  },
});

/** Όπως το privateMessages.history, με 15 μηνύματα ανά φορά. */
export const history = query({
  args: {
    serverKey: v.string(),
    userId: v.id("users"),
    conversationId: v.id("groupConversations"),
    before: v.optional(v.number()),
  },
  handler: async (ctx, { serverKey, userId, conversationId, before }) => {
    assertServer(serverKey);
    await requireGroupMember(ctx, userId, conversationId);
    const rows = await ctx.db
      .query("groupMessages")
      .withIndex("by_conversation", (q) =>
        before === undefined
          ? q.eq("conversationId", conversationId)
          : q.eq("conversationId", conversationId).lt("_creationTime", before),
      )
      .order("desc")
      .take(PAGE_SIZE + 1);
    const page = rows.slice(0, PAGE_SIZE).reverse();
    return {
      messages: page.map((m) => ({
        id: m._id,
        text: m.text,
        authorId: m.userId,
        seenBy: m.seenBy,
        addedUsers: m.addedUsers,
        createdAt: m._creationTime,
      })),
      hasMore: rows.length > PAGE_SIZE,
      nextBefore: rows.length > PAGE_SIZE ? page[0]._creationTime : null,
    };
  },
});

/** Ο χρήστης μπαίνει στο seenBy των μηνυμάτων άλλων που δεν έχει δει ακόμη. */
export const markSeen = mutation({
  args: {
    serverKey: v.string(),
    userId: v.id("users"),
    conversationId: v.id("groupConversations"),
  },
  handler: async (ctx, { serverKey, userId, conversationId }) => {
    assertServer(serverKey);
    const { membership } = await requireGroupMember(ctx, userId, conversationId);
    let marked = 0;
    const rows = ctx.db
      .query("groupMessages")
      .withIndex("by_conversation", (q) => q.eq("conversationId", conversationId))
      .order("desc");
    for await (const message of rows) {
      if (message._creationTime < membership._creationTime || message.seenBy.includes(userId)) break;
      if (message.userId === userId) continue;
      await ctx.db.patch(message._id, { seenBy: [...message.seenBy, userId] });
      marked++;
    }
    await clearMessageNotifications(ctx, userId, "group", conversationId);
    return marked;
  },
});
