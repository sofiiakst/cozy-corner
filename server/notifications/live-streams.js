import { NotificationObserver } from "./notification-center.js";

export class LiveStreams extends NotificationObserver {
  #listeners = new Map();

  /**
   * @param {(notification: object) => void} listener
   * @returns {() => void} κλείνει τη σύνδεση
   */
  open(userId, listener) {
    const listeners = this.#listeners.get(userId) ?? new Set();
    this.#listeners.set(userId, listeners.add(listener));
    return () => {
      listeners.delete(listener);
      if (listeners.size === 0 && this.#listeners.get(userId) === listeners) {
        this.#listeners.delete(userId);
      }
    };
  }

  /** Έχει ο χρήστης ανοιχτή σελίδα αυτή τη στιγμή; */
  isOnline(userId) {
    return this.#listeners.has(userId);
  }

  update(notification) {
    for (const listener of [
      ...(this.#listeners.get(notification.userId) ?? []),
    ]) {
      listener(notification);
    }
  }
}
