import { NotificationObserver } from "./notification-center.js";

export class Inbox extends NotificationObserver {
  #items = new Map();
  #limit;
  #isOnline;

  constructor({ limit = 100, isOnline = () => false } = {}) {
    super();
    this.#limit = limit;
    this.#isOnline = isOnline;
  }

  update(notification) {
    if (this.#isOnline(notification.userId)) return;
    const items = this.#items.get(notification.userId) ?? [];
    this.#items.set(
      notification.userId,
      [...items, notification].slice(-this.#limit)
    );
  }

  /** Επιστρέφει τις ειδοποιήσεις και αδειάζει το κουτί. */
  take(userId) {
    const items = this.#items.get(userId) ?? [];
    this.#items.delete(userId);
    return items;
  }
}
