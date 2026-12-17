import { api } from "@/convex/_generated/api";
import { ConvexRepository } from "@/server/repositories/convex.js";
import { NotificationObserver } from "./notification-center.js";

export class ConvexInbox extends NotificationObserver {
  #db;
  #isOnline;

  /** @param {{client: object, serverKey: string, isOnline?: (userId: string) => boolean}} deps */
  constructor({ client, serverKey, isOnline = () => false }) {
    super();
    this.#db = new ConvexRepository({ client, serverKey });
    this.#isOnline = isOnline;
  }

  /** Επιστρέφει Promise: το NotificationCenter καταγράφει αν αποτύχει. */
  update(notification) {
    if (this.#isOnline(notification.userId)) return undefined;
    return this.#db.mutation(api.notifications.add, {
      userId: String(notification.userId),
      kind: notification.kind,
      data: notification.data,
    });
  }

  /** Επιστρέφει τις αδιάβαστες και τις σημειώνει διαβασμένες. */
  async take(userId) {
    const items = await this.#db.query(api.notifications.unread, {
      userId: String(userId),
    });
    if (items.length > 0) {
      await this.#db.mutation(api.notifications.markSeen, {
        userId: String(userId),
        ids: items.map((item) => item.id),
      });
    }
    return items.map(({ kind, data, createdAt }) => ({
      kind,
      data,
      createdAt: new Date(createdAt),
    }));
  }
}
