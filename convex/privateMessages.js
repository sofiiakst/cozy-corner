import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { assertServer } from "./lib/guard.js";
import { insertPrivateMessage, requirePrivateMember } from "./lib/messaging.js";
import { clearMessageNotifications } from "./lib/notify.js";

const PAGE_SIZE = 10; // ιστορικό ιδιωτικής συνομιλίας: 10 ανά φορά

/** Νέο μήνυμα σε υπάρχουσα συνομιλία. Ο παραλήπτης ειδοποιείται. */
export const send = mutation({
  args: {
    serverKey: v.string(),
    userId: v.id("users"),
    conversationId: v.id("privateConversations"),
    text: v.string(),
  },
  handler: async (ctx, { serverKey, userId, conversationId, text }) => {
    assertServer(serverKey);
    const conversation = await requirePrivateMember(ctx, userId, conversationId);
    return insertPrivateMessage(ctx, conversation, userId, text);
  },
});

/**
 * 4.4: το ιστορικό φορτώνεται σταδιακά. Επιστρέφει τα μηνύματα από το παλαιότερο
 * στο νεότερο. Για την επόμενη (παλαιότερη) σελίδα στείλε before = nextBefore.
 */
export const history = query({
  args: {
    serverKey: v.string(),
    userId: v.id("users"),
    conversationId: v.id("privateConversations"),
    before: v.optional(v.number()),
  },
  handler: async (ctx, { serverKey, userId, conversationId, before }) => {
    assertServer(serverKey);
    await requirePrivateMember(ctx, userId, conversationId);
    const rows = await ctx.db
      .query("privateMessages")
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
        seen: m.seen,
        createdAt: m._creationTime,
      })),
      hasMore: rows.length > PAGE_SIZE,
      nextBefore: rows.length > PAGE_SIZE ? page[0]._creationTime : null,
    };
  },
});

/** 4.4: ένα μήνυμα διαβάζεται όταν ο παραλήπτης ανοίξει τη συνομιλία. */
export const markSeen = mutation({
  args: {
    serverKey: v.string(),
    userId: v.id("users"),
    conversationId: v.id("privateConversations"),
  },
  handler: async (ctx, { serverKey, userId, conversationId }) => {
    assertServer(serverKey);
    await requirePrivateMember(ctx, userId, conversationId);
    const unseen = await ctx.db
      .query("privateMessages")
      .withIndex("by_conversation_seen", (q) =>
        q.eq("conversationId", conversationId).eq("seen", false),
      )
      .collect();
    let marked = 0;
    for (const message of unseen) {
      if (message.userId === userId) continue; // τα δικά σου δεν «διαβάζονται» από σένα
      await ctx.db.patch(message._id, { seen: true });
      marked++;
    }
    await clearMessageNotifications(ctx, userId, "private", conversationId);
    return marked;
  },
});
