import { api } from '@/convex/_generated/api';
import {
  AuthError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '@/server/domain/errors.js';
import { Post } from '@/server/domain/post.js';
import { User } from '@/server/domain/user.js';
import { PostRepository, UserRepository } from './contracts.js';

/**
 * Υλοποιήσεις των repositories πάνω στο Convex. Ίδιες διεπαφές με τις
 * Memory*Repository, άρα οι υπηρεσίες δεν αλλάζουν καθόλου (DIP, LSP).
 *
 * Το client είναι ό,τι έχει query(ref, args) και mutation(ref, args): στην
 * εφαρμογή ένας ConvexHttpClient, στους ελέγχους το convex-test.
 */

const DOMAIN_ERRORS = {
  invalid: ValidationError,
  unauthenticated: AuthError,
  forbidden: ForbiddenError,
  not_found: NotFoundError,
  conflict: ConflictError,
};

/** Τα σφάλματα του Convex ({ code, message }) γίνονται ξανά σφάλματα του πεδίου. */
async function call(promise) {
  try {
    return await promise;
  } catch (error) {
    const { code, message } = error?.data ?? {};
    const DomainError = DOMAIN_ERRORS[code];
    if (DomainError) throw new DomainError(message);
    if (code === 'server_key') throw new Error(`Convex: ${message}`);
    throw error;
  }
}

/** Το Convex δεν δέχεται πεδία με τιμή undefined. */
const defined = (object) =>
  Object.fromEntries(Object.entries(object).filter(([, value]) => value !== undefined && value !== null));

class ConvexRepository {
  #client;
  #serverKey;

  constructor({ client, serverKey }) {
    this.#client = client;
    this.#serverKey = serverKey;
  }

  query(ref, args = {}) {
    return call(this.#client.query(ref, { serverKey: this.#serverKey, ...args }));
  }

  mutation(ref, args = {}) {
    return call(this.#client.mutation(ref, { serverKey: this.#serverKey, ...args }));
  }
}

const toUser = (record) =>
  record &&
  new User({
    id: record.id,
    name: record.name,
    email: record.email,
    passwordHash: record.passwordHash,
    identity: record.provider ? { provider: record.provider, subject: record.providerSubject } : null,
  });

export class ConvexUserRepository extends UserRepository {
  #db;

  constructor(deps) {
    super();
    this.#db = new ConvexRepository(deps);
  }

  /** Το id το δίνει το Convex: επιστρέφεται ο χρήστης με το νέο id. */
  async add(user) {
    const record = await this.#db.mutation(
      api.users.create,
      defined({
        name: user.name,
        email: user.email,
        passwordHash: user.passwordHash,
        provider: user.identity?.provider,
        providerSubject: user.identity?.subject,
      }),
    );
    return toUser(record);
  }

  async get(id) {
    return toUser(await this.#db.query(api.users.getById, { userId: String(id) }));
  }

  async getMany(ids) {
    if (ids.length === 0) return [];
    return (await this.#db.query(api.users.getMany, { ids: ids.map(String) })).map(toUser);
  }

  async findByEmail(email) {
    return toUser(await this.#db.query(api.users.findByEmail, { email }));
  }

  async findByIdentity(provider, subject) {
    return toUser(await this.#db.query(api.users.findByIdentity, { provider, subject }));
  }

  async search(text, limit) {
    return (await this.#db.query(api.users.search, { text, limit })).map(toUser);
  }
}

const toPost = (record) =>
  record &&
  new Post({
    id: record.id,
    authorId: record.authorId,
    category: record.category,
    title: record.title,
    content: record.content,
    createdAt: new Date(record.createdAt),
  });

/** Τα id των posts είναι κείμενα του Convex: ό,τι έρχεται από το URL περνά ως έχει. */
export class ConvexPostRepository extends PostRepository {
  #db;

  constructor(deps) {
    super();
    this.#db = new ConvexRepository(deps);
  }

  async add(post) {
    return toPost(
      await this.#db.mutation(api.posts.create, {
        authorId: String(post.authorId),
        category: post.category,
        title: post.title,
        content: post.content,
      }),
    );
  }

  async get(id) {
    return toPost(await this.#db.query(api.posts.get, { postId: String(id) }));
  }

  async search({ categories, text, authorId, beforeId, limit }) {
    const records = await this.#db.query(
      api.posts.search,
      defined({
        categories,
        text,
        authorId: authorId === undefined ? undefined : String(authorId),
        beforeId: beforeId === undefined ? undefined : String(beforeId),
        limit,
      }),
    );
    return records.map(toPost);
  }

  async countByCategory() {
    const rows = await this.#db.query(api.posts.countByCategory);
    return new Map(rows.filter((row) => row.count > 0).map((row) => [row.path, row.count]));
  }
}

/** Για τον ConvexInbox: η ίδια μετάφραση σφαλμάτων, χωρίς να ξέρει το client. */
export { ConvexRepository };
