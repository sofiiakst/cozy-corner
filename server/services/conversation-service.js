import { PrivateConversation } from '@/server/domain/conversation.js';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '@/server/domain/errors.js';
import { pairKey } from '@/server/domain/text.js';
import { Notification, NotificationKind } from '@/server/notifications/notification.js';

/**
 * Μία ευθύνη: συνομιλίες και μηνύματα. Πουθενά δεν ρωτά αν η συνομιλία είναι
 * ιδιωτική ή ομαδική.
 */
export class ConversationService {
  #conversations;
  #posts;
  #contacts;
  #directory;
  #center;

  /**
   * @param {object} deps
   * @param {import('../repositories/contracts.js').ConversationRepository} deps.conversations
   * @param {import('./post-service.js').PostService} deps.posts
   * @param {import('./contact-service.js').ContactService} deps.contacts
   * @param {import('./user-directory.js').UserDirectory} deps.directory
   * @param {import('../notifications/notification-center.js').NotificationCenter} deps.center
   */
  constructor({ conversations, posts, contacts, directory, center }) {
    this.#conversations = conversations;
    this.#posts = posts;
    this.#contacts = contacts;
    this.#directory = directory;
    this.#center = center;
  }

  /** Πρώτο μήνυμα προς τον συντάκτη ενός post. Μία ιδιωτική συνομιλία ανά ζεύγος. */
  async contactAuthor(userId, postId, text) {
    const { authorId } = await this.#posts.get(postId);
    if (authorId === userId) throw new ValidationError('το post είναι δικό σου');
    return this.startWith(userId, authorId, text);
  }

  /** Μήνυμα σε χρήστη (π.χ. από το προφίλ του): στην ιδιωτική συνομιλία τους, ή σε νέα. */
  async startWith(userId, otherId, text) {
    if (otherId === userId) throw new ValidationError('δεν μπορείς να στείλεις μήνυμα στον εαυτό σου');
    await this.#directory.get(otherId);

    const key = pairKey(userId, otherId);
    const existing = await this.#conversations.findByUniqueKey(key);
    const conversation = existing ?? new PrivateConversation({ memberIds: [userId, otherId] });
    try {
      await this.#deliver(conversation, userId, text);
      return conversation;
    } catch (error) {
      if (!(error instanceof ConflictError)) throw error;
      // Στο μεταξύ τη δημιούργησε άλλο αίτημα (π.χ. διπλό κλικ): γράφουμε σε εκείνη.
      const created = await this.#conversations.findByUniqueKey(key);
      await this.#deliver(created, userId, text);
      return created;
    }
  }

  /** Η ιδιωτική συνομιλία δύο χρηστών, ή null. */
  findWith(userId, otherId) {
    return this.#conversations.findByUniqueKey(pairKey(userId, otherId));
  }

  async send(userId, conversationId, text) {
    return this.#deliver(await this.#get(conversationId), userId, text);
  }

  async get(userId, conversationId) {
    const conversation = await this.#get(conversationId);
    conversation.assertMember(userId);
    return conversation;
  }

  async history(userId, conversationId, beforeId) {
    return (await this.get(userId, conversationId)).history(beforeId);
  }

  /** Ο χρήστης άνοιξε τη συνομιλία: τα μηνύματά της θεωρούνται διαβασμένα. */
  async markSeen(userId, conversationId) {
    const conversation = await this.#get(conversationId);
    conversation.markSeenBy(userId);
    await this.#conversations.save(conversation);
  }

  /** Η πιο πρόσφατη πρώτη. */
  async listFor(userId) {
    const conversations = await this.#conversations.listFor(userId);
    return conversations.sort((a, b) => b.lastMessageId - a.lastMessageId);
  }

  async unreadCount(userId) {
    const conversations = await this.#conversations.listFor(userId);
    return conversations.filter((conversation) => conversation.unseenCount(userId) > 0).length;
  }

  /** Από ιδιωτική προκύπτει νέα ομαδική· σε ομαδική μπαίνει νέο μέλος. */
  async addMember(userId, conversationId, contactId) {
    const conversation = await this.get(userId, conversationId);
    if (conversation.hasMember(contactId)) {
      throw new ValidationError('ο χρήστης είναι ήδη μέλος της συνομιλίας');
    }
    if (!(await this.#contacts.areContacts(userId, contactId))) {
      throw new ForbiddenError('προσθέτεις μόνο χρήστες που είναι επαφές σου');
    }
    const memberIds = [...conversation.memberIds, contactId];
    const nameOf = await this.#directory.namesOf(memberIds);
    const extended = conversation.extendedWith(contactId, memberIds.map(nameOf).join(', '));
    await this.#deliver(extended, userId, `Νέο μέλος στη συνομιλία: ${nameOf(contactId)}`);
    return extended;
  }

  /** Πρώτα έλεγχος, μετά αποθήκευση, τελευταία η ειδοποίηση. */
  async #deliver(conversation, authorId, text) {
    const message = conversation.post(authorId, text); // Factory Method μέσα στην post()
    await this.#conversations.save(conversation);
    const author = await this.#directory.find(authorId);
    for (const userId of conversation.recipientsOf(authorId)) {
      this.#center.notify(
        new Notification({
          userId,
          kind: NotificationKind.MESSAGE,
          data: {
            conversationId: conversation.id,
            conversationKind: conversation.kind, // μόνο για την οθόνη: πού θα δείξει το μήνυμα
            messageId: message.id,
            fromId: authorId,
            fromName: author?.name ?? 'Άγνωστος χρήστης',
            text: message.text,
            createdAt: message.createdAt.toISOString(),
          },
        }),
      );
    }
    return message;
  }

  async #get(id) {
    const conversation = await this.#conversations.get(id);
    if (!conversation) throw new NotFoundError('άγνωστη συνομιλία');
    return conversation;
  }
}
