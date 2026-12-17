import { fail } from "./guard.js";
import { notify } from "./notify.js";
import { lengthOf } from "./text.js";

const MAX_MESSAGE_LENGTH = 2000;

/** Κοινός έλεγχος κειμένου για ιδιωτικά και ομαδικά μηνύματα. */
export function cleanText(text) {
  const clean = text.trim();
  if (!clean) fail("invalid", "το μήνυμα είναι κενό");
  if (lengthOf(clean) > MAX_MESSAGE_LENGTH) {
    fail("invalid", `το μήνυμα ξεπερνά τους ${MAX_MESSAGE_LENGTH} χαρακτήρες`);
  }
  return clean;
}

export async function insertPrivateMessage(ctx, conversation, userId, text) {
  const messageId = await ctx.db.insert("privateMessages", {
    text: cleanText(text),
    userId,
    conversationId: conversation._id,
    seen: false,
  });
  const message = await ctx.db.get(messageId);
  await ctx.db.patch(conversation._id, { lastMessageTime: message._creationTime });

  const recipientId =
    conversation.senderId === userId ? conversation.recipientId : conversation.senderId;
  await notify(ctx, {
    userId: recipientId,
    kind: "message",
    data: {
      fromUserId: userId,
      conversationType: "private",
      conversationId: conversation._id,
      messageId,
    },
  });
  return messageId;
}

export async function groupMemberIds(ctx, conversationId) {
  const rows = await ctx.db
    .query("groupMembers")
    .withIndex("by_conversation", (q) => q.eq("conversationId", conversationId))
    .collect();
  return rows.map((row) => row.userId);
}

/** system = true για τα αυτόματα ενημερωτικά μηνύματα (δημιουργία, προσθήκη μέλους). */
export async function insertGroupMessage(
  ctx,
  conversationId,
  userId,
  text,
  { addedUsers = [], system = false } = {},
) {
  const messageId = await ctx.db.insert("groupMessages", {
    text: system ? text : cleanText(text),
    userId,
    conversationId,
    seenBy: [],
    addedUsers,
  });
  const message = await ctx.db.get(messageId);
  await ctx.db.patch(conversationId, { lastMessageTime: message._creationTime });

  for (const memberId of await groupMemberIds(ctx, conversationId)) {
    if (memberId === userId) continue;
    await notify(ctx, {
      userId: memberId,
      kind: "message",
      data: { fromUserId: userId, conversationType: "group", conversationId, messageId },
    });
  }
  return messageId;
}

export async function requirePrivateMember(ctx, userId, conversationId) {
  const conversation = await ctx.db.get(conversationId);
  if (!conversation) fail("not_found", "άγνωστη συνομιλία");
  if (conversation.senderId !== userId && conversation.recipientId !== userId) {
    fail("forbidden", "δεν είσαι μέλος της συνομιλίας");
  }
  return conversation;
}

/** Επιστρέφει την εγγραφή μέλους, ή σφάλμα αν ο χρήστης δεν ανήκει στην ομάδα. */
export async function requireGroupMember(ctx, userId, conversationId) {
  const conversation = await ctx.db.get(conversationId);
  if (!conversation) fail("not_found", "άγνωστη συνομιλία");
  const membership = await ctx.db
    .query("groupMembers")
    .withIndex("by_conversation_user", (q) =>
      q.eq("conversationId", conversationId).eq("userId", userId),
    )
    .unique();
  if (!membership) fail("forbidden", "δεν είσαι μέλος της συνομιλίας");
  return { conversation, membership };
}

/** Αδιάβαστα μιας ιδιωτικής συνομιλίας: μηνύματα του άλλου με seen = false. */
export async function privateUnread(ctx, conversationId, viewerId) {
  const rows = await ctx.db
    .query("privateMessages")
    .withIndex("by_conversation_seen", (q) =>
      q.eq("conversationId", conversationId).eq("seen", false),
    )
    .collect();
  return rows.filter((message) => message.userId !== viewerId).length;
}

/**
 * Αδιάβαστα μιας ομάδας. Διαβάζουμε από το νεότερο προς το παλαιότερο και
 * σταματάμε στο πρώτο που το έχει δει ο χρήστης (τα παλαιότερα το έχουν δει κι αυτά),
 * ή σε μήνυμα από πριν μπει στην ομάδα.
 */
export async function groupUnread(ctx, conversationId, viewerId, joinedAt) {
  let count = 0;
  const rows = ctx.db
    .query("groupMessages")
    .withIndex("by_conversation", (q) => q.eq("conversationId", conversationId))
    .order("desc");
  for await (const message of rows) {
    if (message._creationTime < joinedAt || message.seenBy.includes(viewerId)) break;
    if (message.userId !== viewerId) count++;
  }
  return count;
}
