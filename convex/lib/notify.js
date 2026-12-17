/** Γράφει μια ειδοποίηση για έναν χρήστη. Τη διαβάζει ο server μέσω notifications.js. */
export async function notify(ctx, { userId, kind, data = {} }) {
  await ctx.db.insert("notifications", { userId, kind, data, seen: false });
}

/** Όταν ο χρήστης ανοίγει μια συνομιλία, οι ειδοποιήσεις μηνυμάτων της θεωρούνται διαβασμένες. */
export async function clearMessageNotifications(ctx, userId, conversationType, conversationId) {
  const waiting = await ctx.db
    .query("notifications")
    .withIndex("by_user_seen", (q) => q.eq("userId", userId).eq("seen", false))
    .collect();
  for (const item of waiting) {
    if (
      item.kind === "message" &&
      item.data.conversationType === conversationType &&
      item.data.conversationId === conversationId
    ) {
      await ctx.db.patch(item._id, { seen: true });
    }
  }
}
