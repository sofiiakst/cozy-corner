import { ConflictError } from '@/server/domain/errors.js';
import { Post } from '@/server/domain/post.js';
import { fold, pairKey } from '@/server/domain/text.js';
import { normalizeEmail } from '@/server/domain/user.js';
import {
  ContactRepository,
  ConversationRepository,
  PostRepository,
  UserRepository,
} from './contracts.js';

/** Υλοποιήσεις στη μνήμη: για ελέγχους και για γρήγορη δοκιμή χωρίς βάση. */

export class MemoryUserRepository extends UserRepository {
  #users = new Map();

  async add(user) {
    const sameIdentity =
      user.identity && (await this.findByIdentity(user.identity.provider, user.identity.subject));
    if (sameIdentity || (await this.findByEmail(user.email))) {
      throw new ConflictError('υπάρχει ήδη λογαριασμός με αυτά τα στοιχεία');
    }
    this.#users.set(user.id, user);
    return user;
  }

  async get(id) {
    return this.#users.get(id) ?? null;
  }

  async getMany(ids) {
    return ids.map((id) => this.#users.get(id)).filter(Boolean);
  }

  async findByEmail(email) {
    return this.#first((user) => user.email === normalizeEmail(email));
  }

  async findByIdentity(provider, subject) {
    return this.#first(
      ({ identity }) => identity?.provider === provider && identity.subject === subject,
    );
  }

  async search(text, limit) {
    const terms = fold(text).split(/\s+/).filter(Boolean);
    if (terms.length === 0) return [];
    return [...this.#users.values()]
      .filter((user) => {
        const words = fold(user.name).split(/\s+/);
        return terms.every((term) => words.some((word) => word.startsWith(term)));
      })
      .slice(0, limit);
  }

  #first(matches) {
    return [...this.#users.values()].find(matches) ?? null;
  }
}

export class MemoryPostRepository extends PostRepository {
  #posts = [];

  async add(post) {
    const saved = new Post({ ...post, id: this.#posts.length + 1 });
    this.#posts.push(saved);
    return saved;
  }

  async get(id) {
    return this.#posts[id - 1] ?? null;
  }

  async search({ categories, text = '', authorId, beforeId = Infinity, limit }) {
    const needle = fold(text.trim());
    return this.#posts
      .filter(
        (post) =>
          post.id < beforeId &&
          categories.includes(post.category) &&
          (authorId === undefined || post.authorId === authorId) &&
          (fold(post.title).includes(needle) || fold(post.content).includes(needle)),
      )
      .reverse()
      .slice(0, limit);
  }

  async countByCategory() {
    const counts = new Map();
    for (const { category } of this.#posts) counts.set(category, (counts.get(category) ?? 0) + 1);
    return counts;
  }
}

export class MemoryContactRepository extends ContactRepository {
  #contacts = new Map();

  async add(contact) {
    const key = pairKey(contact.requesterId, contact.recipientId);
    if (this.#contacts.has(key)) throw new ConflictError('υπάρχει ήδη επαφή ή αίτημα');
    this.#contacts.set(key, contact);
  }

  async update(contact) {
    this.#contacts.set(pairKey(contact.requesterId, contact.recipientId), contact);
  }

  async remove(contact) {
    this.#contacts.delete(pairKey(contact.requesterId, contact.recipientId));
  }

  async findBetween(a, b) {
    return this.#contacts.get(pairKey(a, b)) ?? null;
  }

  async listFor(userId) {
    return [...this.#contacts.values()].filter(
      (contact) => contact.requesterId === userId || contact.recipientId === userId,
    );
  }
}

export class MemoryConversationRepository extends ConversationRepository {
  #conversations = new Map();
  #lastMessageId = 0;

  async save(conversation) {
    if (conversation.id === null) {
      const key = conversation.uniqueKey;
      if (key && this.#byKey(key)) throw new ConflictError('υπάρχει ήδη αυτή η συνομιλία');
      conversation.id = this.#conversations.size + 1;
    }
    for (const message of conversation.messages) message.id ??= ++this.#lastMessageId;
    this.#conversations.set(conversation.id, conversation);
  }

  async get(id) {
    return this.#conversations.get(id) ?? null;
  }

  async findByUniqueKey(key) {
    return this.#byKey(key) ?? null;
  }

  async listFor(userId) {
    return [...this.#conversations.values()].filter((c) => c.hasMember(userId));
  }

  #byKey(key) {
    return [...this.#conversations.values()].find((c) => c.uniqueKey === key);
  }
}
