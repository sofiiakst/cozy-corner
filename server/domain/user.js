import { ValidationError } from './errors.js';

export function normalizeEmail(email) {
  return email.trim().toLowerCase();
}

export class User {
  /**
   * @param {object} data
   * @param {string|null} data.passwordHash  null για λογαριασμό εξωτερικού παρόχου
   * @param {{provider: string, subject: string}|null} data.identity  null για τοπικό λογαριασμό
   */
  constructor({ id, name, email, passwordHash = null, identity = null }) {
    this.id = id;
    this.name = name.trim();
    this.email = normalizeEmail(email);
    this.passwordHash = passwordHash;
    this.identity = identity;

    if (!this.name || this.name.length > 100) {
      throw new ValidationError('το όνομα πρέπει να έχει 1 έως 100 χαρακτήρες');
    }
    if (!/^[^\s@]+@[^\s@]+$/.test(this.email) || this.email.length > 254) {
      throw new ValidationError('το email δεν είναι έγκυρο');
    }
  }
}
