import { randomUUID } from 'node:crypto';
import { AuthError, ValidationError } from '@/server/domain/errors.js';
import { User } from '@/server/domain/user.js';

/** Μία ευθύνη: εγγραφή και σύνδεση με email και κωδικό. */
export class AuthService {
  #users;
  #hasher;

  /**
   * @param {object} deps
   * @param {import('../repositories/contracts.js').UserRepository} deps.users
   * @param {import('../security/password-hasher.js').PasswordHasher} deps.hasher
   */
  constructor({ users, hasher }) {
    this.#users = users;
    this.#hasher = hasher;
  }

  async signup({ name, email, password }) {
    if (password.length < 8 || password.length > 200) {
      throw new ValidationError('ο κωδικός πρέπει να έχει 8 έως 200 χαρακτήρες');
    }
    const passwordHash = await this.#hasher.hash(password);
    return this.#users.add(new User({ id: randomUUID(), name, email, passwordHash }));
  }

  async login({ email, password }) {
    const user = await this.#users.findByEmail(email);
    const valid = user?.passwordHash && (await this.#hasher.verify(password, user.passwordHash));
    // Ίδιο μήνυμα σε κάθε περίπτωση: δεν αποκαλύπτουμε ποια email υπάρχουν.
    if (!valid) throw new AuthError('λάθος email ή κωδικός');
    return user;
  }
}
