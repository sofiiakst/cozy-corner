import { NotFoundError } from '@/server/domain/errors.js';

/** Μία ευθύνη: «ποιος είναι αυτός ο χρήστης;». */
export class UserDirectory {
  #users;

  /** @param {{users: import('../repositories/contracts.js').UserRepository}} deps */
  constructor({ users }) {
    this.#users = users;
  }

  /** Ο χρήστης, ή null αν δεν υπάρχει. */
  find(id) {
    return this.#users.get(id);
  }

  /** Ο χρήστης, ή NotFoundError αν δεν υπάρχει. */
  async get(id) {
    const user = await this.find(id);
    if (!user) throw new NotFoundError('άγνωστος χρήστης');
    return user;
  }

  /** Αναζήτηση για τη γραμμή πλοήγησης. Ο ίδιος ο χρήστης δεν εμφανίζεται. */
  async search(text, viewerId, limit = 8) {
    if (!text.trim()) return [];
    const found = await this.#users.search(text.trim().slice(0, 100), limit + 1);
    return found.filter((user) => user.id !== viewerId).slice(0, limit);
  }

  /** @returns {Promise<(id: string) => string>} συνάρτηση id -> όνομα */
  async namesOf(ids) {
    const users = await this.#users.getMany([...new Set(ids)]);
    const names = new Map(users.map((user) => [user.id, user.name]));
    return (id) => names.get(id) ?? 'Άγνωστος χρήστης';
  }
}
