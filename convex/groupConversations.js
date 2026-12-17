import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { assertServer, fail, requireUser } from "./lib/guard.js";
import {
  groupMemberIds,
  insertGroupMessage,
  requireGroupMember,
  requirePrivateMember,
} from "./lib/messaging.js";
import { lengthOf, pairKey } from "./lib/text.js";

async function requireAcceptedContact(ctx, userId, otherId) {
  const row = await ctx.db
    .query("contacts")
    .withIndex("by_pair", (q) => q.eq("pairKey", pairKey(userId, otherId)))
    .first();
  if (!row || !row.accepted) fail("forbidden", "ο χρήστης δεν είναι επαφή σου");
}

const names = (users) => users.map((u) => u.name).join(", ");

/**
 * 4.3: ομαδική συνομιλία από μια ιδιωτική, με επιλογή μίας επαφής.
 * Μέλη: οι δύο της ιδιωτικής και η επαφή. Η ιδιωτική μένει όπως ήταν.
 * Ένα αυτόματο πρώτο μήνυμα ενημερώνει τα μέλη.
 */
export const createFromPrivate = mutation({
  args: {
    serverKey: v.string(),
    userId: v.id("users"),
    privateConversationId: v.id("privateConversations"),
    contactId: v.id("users"),
    name: v.string(),
  },
  handler: async (ctx, { serverKey, userId, privateConversationId, contactId, name }) => {
    assertServer(serverKey);
    const creator = await requireUser(ctx, userId);
    const privateConversation = await requirePrivateMember(ctx, userId, privateConversationId);
    const groupName = name.trim();
    if (!groupName || lengthOf(groupName) > 100) fail("invalid", "το όνομα πρέπει να έχει 1 έως 100 χαρακτήρες");

    const memberIds = [privateConversation.senderId, privateConversation.recipientId];
    if (memberIds.includes(contactId)) fail("invalid", "διάλεξε τρίτο χρήστη");
    await requireAcceptedContact(ctx, userId, contactId);

    const groupId = await ctx.db.insert("groupConversations", { name: groupName, lastMessageTime: 0 });
    const all = [...memberIds, contactId];
    for (const memberId of all) {
      await ctx.db.insert("groupMembers", { conversationId: groupId, userId: memberId });
    }

    const members = await Promise.all(all.map((id) => ctx.db.get(id)));
    await insertGroupMessage(
      ctx,
      groupId,
      userId,
      `Ο χρήστης ${creator.name} δημιούργησε την ομάδα «${groupName}» με μέλη: ${names(members)}.`,
      { addedUsers: all.filter((id) => id !== userId), system: true },
    );
    return groupId;
  },
});

/**
 * 4.3: προσθήκη κι άλλης επαφής αργότερα, με ενημερωτικό μήνυμα για κάθε προσθήκη.
 */
export const addMember = mutation({
  args: {
    serverKey: v.string(),
    userId: v.id("users"),
    conversationId: v.id("groupConversations"),
    newUserId: v.id("users"),
  },
  handler: async (ctx, { serverKey, userId, conversationId, newUserId }) => {
    assertServer(serverKey);
    const actor = await requireUser(ctx, userId);
    await requireGroupMember(ctx, userId, conversationId);
    const newcomer = await ctx.db.get(newUserId);
    if (!newcomer) fail("not_found", "άγνωστος χρήστης");
    if ((await groupMemberIds(ctx, conversationId)).includes(newUserId)) {
      fail("conflict", "ο χρήστης είναι ήδη μέλος");
    }
    await requireAcceptedContact(ctx, userId, newUserId);

    await ctx.db.insert("groupMembers", { conversationId, userId: newUserId });
    await insertGroupMessage(
      ctx,
      conversationId,
      userId,
      `Ο χρήστης ${actor.name} πρόσθεσε τον χρήστη ${newcomer.name}.`,
      { addedUsers: [newUserId], system: true },
    );
  },
});

export const get = query({
  args: {
    serverKey: v.string(),
    userId: v.id("users"),
    conversationId: v.id("groupConversations"),
  },
  handler: async (ctx, { serverKey, userId, conversationId }) => {
    assertServer(serverKey);
    const { conversation } = await requireGroupMember(ctx, userId, conversationId);
    const ids = await groupMemberIds(ctx, conversationId);
    const users = await Promise.all(ids.map((id) => ctx.db.get(id)));
    return {
      id: conversation._id,
      type: "group",
      title: conversation.name,
      members: users.filter(Boolean).map((u) => ({ id: u._id, name: u.name })),
      memberIds: ids,
      lastMessageTime: conversation.lastMessageTime,
    };
  },
});
