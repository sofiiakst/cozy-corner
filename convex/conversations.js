import { v } from "convex/values";
import { query } from "./_generated/server";
import { assertServer } from "./lib/guard.js";
import { groupUnread, privateUnread } from "./lib/messaging.js";

async function lastMessage(ctx, table, conversationId) {
  const message = await ctx.db
    .query(table)
    .withIndex("by_conversation", (q) => q.eq("conversationId", conversationId))
    .order("desc")
    .first();
  return message ? { text: message.text, authorId: message.userId } : null;
}

/** Η ενιαία λίστα ιδιωτικών και ομαδικών συνομιλιών, η πιο πρόσφατη κίνηση πρώτη. */
async function summaries(ctx, userId) {
  const items = [];

  const asSender = await ctx.db
    .query("privateConversations")
    .withIndex("by_sender", (q) => q.eq("senderId", userId))
    .collect();
  const asRecipient = await ctx.db
    .query("privateConversations")
    .withIndex("by_recipient", (q) => q.eq("recipientId", userId))
    .collect();
  for (const c of [...asSender, ...asRecipient]) {
    const otherId = c.senderId === userId ? c.recipientId : c.senderId;
    const other = await ctx.db.get(otherId);
    items.push({
      id: c._id,
      type: "private",
      title: other?.name ?? "",
      memberIds: [c.senderId, c.recipientId],
      lastMessageTime: c.lastMessageTime || c._creationTime,
      lastMessage: await lastMessage(ctx, "privateMessages", c._id),
      unread: await privateUnread(ctx, c._id, userId),
    });
  }

  const memberships = await ctx.db
    .query("groupMembers")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .collect();
  for (const membership of memberships) {
    const g = await ctx.db.get(membership.conversationId);
    if (!g) continue;
    const members = await ctx.db
      .query("groupMembers")
      .withIndex("by_conversation", (q) => q.eq("conversationId", g._id))
      .collect();
    items.push({
      id: g._id,
      type: "group",
      title: g.name,
      memberIds: members.map((m) => m.userId),
      lastMessageTime: g.lastMessageTime || g._creationTime,
      lastMessage: await lastMessage(ctx, "groupMessages", g._id),
      unread: await groupUnread(ctx, g._id, userId, membership._creationTime),
    });
  }

  return items.sort((a, b) => b.lastMessageTime - a.lastMessageTime);
}

/** 4.5 (messenger) και γραμμή πλοήγησης: λίστα συνομιλιών με αδιάβαστα. */
export const list = query({
  args: { serverKey: v.string(), userId: v.id("users") },
  handler: async (ctx, { serverKey, userId }) => {
    assertServer(serverKey);
    return summaries(ctx, userId);
  },
});

/** 5.2: οι δύο μετρητές της γραμμής πλοήγησης. */
export const counters = query({
  args: { serverKey: v.string(), userId: v.id("users") },
  handler: async (ctx, { serverKey, userId }) => {
    assertServer(serverKey);
    const items = await summaries(ctx, userId);
    const pending = await ctx.db
      .query("contacts")
      .withIndex("by_recipient", (q) => q.eq("contactId", userId).eq("accepted", false))
      .collect();
    return {
      unreadConversations: items.filter((item) => item.unread > 0).length,
      pendingRequests: pending.length,
    };
  },
});
