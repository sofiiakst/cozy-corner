import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCallback);
const KEY_LENGTH = 64;

/** Οι κωδικοί αποθηκεύονται μόνο ως hash (scrypt, με τυχαίο salt ανά χρήστη). */
export class PasswordHasher {
  async hash(password) {
    const salt = randomBytes(16);
    const key = await scrypt(password, salt, KEY_LENGTH);
    return `scrypt$${salt.toString('base64')}$${key.toString('base64')}`;
  }

  async verify(password, stored) {
    const [, salt, key] = stored.split('$').map((part) => Buffer.from(part, 'base64'));
    return timingSafeEqual(await scrypt(password, salt, KEY_LENGTH), key);
  }
}
