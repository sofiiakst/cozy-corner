import { Contact } from '@/server/domain/contact.js';
import { ForbiddenError, NotFoundError } from '@/server/domain/errors.js';
import { pairKey } from '@/server/domain/text.js';
import { Notification, NotificationKind } from '@/server/notifications/notification.js';

/** Μία ευθύνη: αιτήματα επαφής και επαφές. */
export class ContactService {
  #contacts;
  #conversations;
  #directory;
  #center;

  /**
   * @param {object} deps
   * @param {import('../repositories/contracts.js').ContactRepository} deps.contacts
   * @param {import('../repositories/contracts.js').ConversationRepository} deps.conversations
   * @param {import('./user-directory.js').UserDirectory} deps.directory
   * @param {import('../notifications/notification-center.js').NotificationCenter} deps.center
   */
  constructor({ contacts, conversations, directory, center }) {
    this.#contacts = contacts;
    this.#conversations = conversations;
    this.#directory = directory;
    this.#center = center;
  }

  async request(requesterId, recipientId) {
    const contact = new Contact({ requesterId, recipientId });
    await this.#directory.get(recipientId);
    if (!(await this.#conversations.findByUniqueKey(pairKey(requesterId, recipientId)))) {
      throw new ForbiddenError('στείλε πρώτα μήνυμα: το αίτημα επαφής γίνεται μέσα από συνομιλία');
    }
    await this.#contacts.add(contact);
    await this.#notify(recipientId, NotificationKind.CONTACT_REQUEST, requesterId);
    return contact;
  }

  async accept(userId, requesterId) {
    const contact = await this.#between(userId, requesterId);
    if (contact.accepted) return contact;
    contact.accept(userId);
    await this.#contacts.update(contact);
    await this.#notify(requesterId, NotificationKind.CONTACT_ACCEPTED, userId);
    return contact;
  }

  /** Απόρριψη αιτήματος, ανάκληση αιτήματος ή αφαίρεση επαφής. */
  async remove(userId, otherId) {
    const contact = await this.#between(userId, otherId);
    await this.#contacts.remove(contact);
    if (contact.isPendingFor(userId)) {
      await this.#notify(otherId, NotificationKind.CONTACT_DECLINED, userId);
    }
  }

  listFor(userId) {
    return this.#contacts.listFor(userId);
  }

  async pendingCount(userId) {
    const contacts = await this.listFor(userId);
    return contacts.filter((contact) => contact.isPendingFor(userId)).length;
  }

  /**
   * Η σχέση με έναν άλλον χρήστη, όπως τη βλέπει ο userId:
   * none | sent (το έστειλε ο userId) | received (περιμένει απάντηση από αυτόν) | accepted
   */
  async statusWith(userId, otherId) {
    const contact = await this.#contacts.findBetween(userId, otherId);
    if (!contact) return 'none';
    if (contact.accepted) return 'accepted';
    return contact.isPendingFor(userId) ? 'received' : 'sent';
  }

  async areContacts(a, b) {
    return (await this.#contacts.findBetween(a, b))?.accepted ?? false;
  }

  async #between(a, b) {
    const contact = await this.#contacts.findBetween(a, b);
    if (!contact) throw new NotFoundError('δεν υπάρχει επαφή ή αίτημα');
    return contact;
  }

  /** Το όνομα πάει μαζί, για να γράψει η οθόνη «Η Άννα σού έστειλε αίτημα». */
  async #notify(userId, kind, fromId) {
    const from = await this.#directory.find(fromId);
    this.#center.notify(
      new Notification({ userId, kind, data: { fromId, fromName: from?.name ?? 'Άγνωστος χρήστης' } }),
    );
  }
}
