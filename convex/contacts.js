import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { assertServer, fail, publicUser, requireUser } from "./lib/guard.js";
import { notify } from "./lib/notify.js";
import { pairKey } from "./lib/text.js";

async function findPair(ctx, a, b) {
  return ctx.db
    .query("contacts")
    .withIndex("by_pair", (q) => q.eq("pairKey", pairKey(a, b)))
    .first();
}

/** 2.1: αίτημα επαφής. Μία εγγραφή ανά ζεύγος, προς όποια κατεύθυνση. */
export const request = mutation({
  args: { serverKey: v.string(), userId: v.id("users"), recipientId: v.id("users") },
  handler: async (ctx, { serverKey, userId, recipientId }) => {
    assertServer(serverKey);
    await requireUser(ctx, userId);
    if (userId === recipientId) fail("invalid", "δεν γίνεται επαφή με τον εαυτό σου");
    if (!(await ctx.db.get(recipientId))) fail("not_found", "άγνωστος χρήστης");
    if (await findPair(ctx, userId, recipientId)) fail("conflict", "υπάρχει ήδη επαφή ή αίτημα");

    const requestId = await ctx.db.insert("contacts", {
      userId,
      contactId: recipientId,
      accepted: false,
      pairKey: pairKey(userId, recipientId),
    });
    await notify(ctx, {
      userId: recipientId,
      kind: "contact_request",
      data: { fromUserId: userId, requestId },
    });
    return requestId;
  },
});

/** 2.2: αποδοχή ή απόρριψη από τον παραλήπτη. Ο αποστολέας ειδοποιείται για την απάντηση. */
export const respond = mutation({
  args: {
    serverKey: v.string(),
    userId: v.id("users"),
    requestId: v.id("contacts"),
    accept: v.boolean(),
  },
  handler: async (ctx, { serverKey, userId, requestId, accept }) => {
    assertServer(serverKey);
    await requireUser(ctx, userId);
    const row = await ctx.db.get(requestId);
    if (!row) fail("not_found", "άγνωστο αίτημα");
    if (row.contactId !== userId) fail("forbidden", "το αίτημα το αποδέχεται μόνο ο παραλήπτης του");
    if (row.accepted) fail("conflict", "το αίτημα έχει ήδη γίνει δεκτό");

    if (accept) await ctx.db.patch(requestId, { accepted: true });
    else await ctx.db.delete(requestId);

    await notify(ctx, {
      userId: row.userId,
      kind: accept ? "contact_accepted" : "contact_declined",
      data: accept ? { fromUserId: userId, requestId } : { fromUserId: userId },
    });
    return accept ? "accepted" : "declined";
  },
});

/** 2.3: αφαίρεση επαφής (ή ακύρωση αιτήματος που έστειλες). */
export const remove = mutation({
  args: { serverKey: v.string(), userId: v.id("users"), otherUserId: v.id("users") },
  handler: async (ctx, { serverKey, userId, otherUserId }) => {
    assertServer(serverKey);
    await requireUser(ctx, userId);
    const row = await findPair(ctx, userId, otherUserId);
    if (!row) fail("not_found", "δεν υπάρχει επαφή");
    await ctx.db.delete(row._id);
  },
});

/** 2.2: εκκρεμή αιτήματα προς τον χρήστη, με μετρητή. */
export const pending = query({
  args: { serverKey: v.string(), userId: v.id("users") },
  handler: async (ctx, { serverKey, userId }) => {
    assertServer(serverKey);
    const rows = await ctx.db
      .query("contacts")
      .withIndex("by_recipient", (q) => q.eq("contactId", userId).eq("accepted", false))
      .order("desc")
      .collect();
    const requests = [];
    for (const row of rows) {
      const from = await ctx.db.get(row.userId);
      if (from) requests.push({ id: row._id, from: publicUser(from), createdAt: row._creationTime });
    }
    return { count: requests.length, requests };
  },
});

/** Οι αποδεκτές επαφές του χρήστη (για την επιλογή μελών ομάδας). */
export const list = query({
  args: { serverKey: v.string(), userId: v.id("users") },
  handler: async (ctx, { serverKey, userId }) => {
    assertServer(serverKey);
    const sent = await ctx.db
      .query("contacts")
      .withIndex("by_requester", (q) => q.eq("userId", userId).eq("accepted", true))
      .collect();
    const received = await ctx.db
      .query("contacts")
      .withIndex("by_recipient", (q) => q.eq("contactId", userId).eq("accepted", true))
      .collect();
    const ids = [...sent.map((row) => row.contactId), ...received.map((row) => row.userId)];
    const users = await Promise.all(ids.map((id) => ctx.db.get(id)));
    return users.filter(Boolean).map(publicUser);
  },
});

/**
 * Η κατάσταση ανάμεσα σε δύο χρήστες, για το παράθυρο συνομιλίας:
 *   none | sent (το έστειλα εγώ) | received (το έστειλε ο άλλος) | accepted
 */
export const between = query({
  args: { serverKey: v.string(), userId: v.id("users"), otherUserId: v.id("users") },
  handler: async (ctx, { serverKey, userId, otherUserId }) => {
    assertServer(serverKey);
    const row = await findPair(ctx, userId, otherUserId);
    if (!row) return { status: "none", requestId: null };
    if (row.accepted) return { status: "accepted", requestId: row._id };
    return { status: row.userId === userId ? "sent" : "received", requestId: row._id };
  },
});
