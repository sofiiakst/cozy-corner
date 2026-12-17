import { ForbiddenError, ValidationError } from './errors.js';
import { GroupMessage, PrivateMessage } from './message.js';
import { lengthOf, pairKey } from './text.js';

const MAX_MESSAGE_LENGTH = 2000;

/**
 * FACTORY METHOD: ο «δημιουργός» (Creator).
 *
 * Η post() είναι ίδια για κάθε συνομιλία. Ποιο είδος μηνύματος θα φτιαχτεί το
 * αποφασίζει η υποκλάση στη createMessage(). Ο υπόλοιπος κώδικας δεν ρωτά ποτέ
 * «είσαι ιδιωτική ή ομαδική;».
 */
export class Conversation {
  #memberIds;
  #messages = [];

  constructor({ id = null, memberIds }) {
    this.id = id; // το δίνει το repository στην αποθήκευση
    this.#memberIds = [...new Set(memberIds)];
  }

  // ---- Ό,τι διαφέρει ανά είδος συνομιλίας ----

  /** Factory Method. @returns {import('./message.js').Message} */
  createMessage(_data) {
    throw new Error('δεν υλοποιήθηκε: createMessage');
  }

  /** Το είδος, μόνο για αποθήκευση και JSON· ο κώδικας δεν παίρνει αποφάσεις με αυτό. */
  get kind() {
    throw new Error('δεν υλοποιήθηκε: kind');
  }

  get name() {
    return null;
  }

  /** Κλειδί μοναδικότητας· null όταν επιτρέπονται πολλές ίδιες συνομιλίες. */
  get uniqueKey() {
    return null;
  }

  /** Πόσα μηνύματα φορτώνονται κάθε φορά στο ιστορικό. */
  get pageSize() {
    throw new Error('δεν υλοποιήθηκε: pageSize');
  }

  /** @param {(userId: string) => string} _nameOf */
  titleFor(_viewerId, _nameOf) {
    throw new Error('δεν υλοποιήθηκε: titleFor');
  }

  /** Η συνομιλία που προκύπτει όταν προστεθεί ο userId. */
  extendedWith(_userId, _groupName) {
    throw new Error('δεν υλοποιήθηκε: extendedWith');
  }

  // ---- Ό,τι είναι κοινό ----

  get memberIds() {
    return [...this.#memberIds];
  }

  get messages() {
    return [...this.#messages];
  }

  hasMember(userId) {
    return this.#memberIds.includes(userId);
  }

  assertMember(userId) {
    if (!this.hasMember(userId)) throw new ForbiddenError('δεν είσαι μέλος της συνομιλίας');
  }

  post(authorId, text) {
    this.assertMember(authorId);
    const clean = text.trim();
    if (!clean) throw new ValidationError('το μήνυμα είναι κενό');
    if (lengthOf(clean) > MAX_MESSAGE_LENGTH) {
      throw new ValidationError(`το μήνυμα ξεπερνά τους ${MAX_MESSAGE_LENGTH} χαρακτήρες`);
    }
    const message = this.createMessage({ authorId, text: clean });
    this.#messages.push(message);
    return message;
  }

  /** Ξαναφτιάχνει αποθηκευμένα μηνύματα, περνώντας κι αυτά από το Factory Method. */
  restoreMessages(records) {
    this.#messages = records.map((record) => this.createMessage(record));
    return this;
  }

  recipientsOf(authorId) {
    return this.#memberIds.filter((id) => id !== authorId);
  }

  unseenCount(userId) {
    return this.#messages.filter((message) => !message.isSeenBy(userId)).length;
  }

  markSeenBy(userId) {
    this.assertMember(userId);
    for (const message of this.#messages) message.markSeenBy(userId);
  }

  /** Μία «σελίδα» ιστορικού: τα τελευταία μηνύματα, ή όσα προηγούνται του beforeId. */
  history(beforeId = Infinity) {
    const older = this.#messages.filter((message) => message.id < beforeId);
    return {
      messages: older.slice(-this.pageSize),
      hasMore: older.length > this.pageSize,
    };
  }

  /** Τα ids μηνυμάτων αυξάνονται, άρα το μεγαλύτερο είναι η πιο πρόσφατη κίνηση. */
  get lastMessageId() {
    return this.#messages.at(-1)?.id ?? 0;
  }

  _addMember(userId) {
    if (!this.hasMember(userId)) this.#memberIds.push(userId);
  }
}

export class PrivateConversation extends Conversation {
  constructor(data) {
    super(data);
    if (this.memberIds.length !== 2) {
      throw new ValidationError('η ιδιωτική συνομιλία θέλει δύο διαφορετικούς χρήστες');
    }
  }

  createMessage(data) {
    return new PrivateMessage(data);
  }

  get kind() {
    return 'private';
  }

  get uniqueKey() {
    return pairKey(...this.memberIds);
  }

  get pageSize() {
    return 10;
  }

  titleFor(viewerId, nameOf) {
    return nameOf(this.recipientsOf(viewerId)[0]);
  }

  /** Η ιδιωτική μένει όπως είναι· γεννιέται νέα, ομαδική. */
  extendedWith(userId, groupName) {
    return new GroupConversation({ name: groupName, memberIds: [...this.memberIds, userId] });
  }
}

export class GroupConversation extends Conversation {
  #name;

  constructor({ name, ...data }) {
    super(data);
    this.#name = name;
  }

  createMessage(data) {
    return new GroupMessage(data);
  }

  get kind() {
    return 'group';
  }

  get name() {
    return this.#name;
  }

  get pageSize() {
    return 15;
  }

  titleFor() {
    return this.#name;
  }

  /** Η ομαδική δέχεται το μέλος στον εαυτό της. */
  extendedWith(userId) {
    this._addMember(userId);
    return this;
  }
}

/**
 * Από το αποθηκευμένο είδος στην κλάση. Νέο είδος συνομιλίας = νέα κλάση και
 * μία γραμμή εδώ.
 */
const KINDS = { private: PrivateConversation, group: GroupConversation };

export function restoreConversation({ kind, messages, ...data }) {
  return new KINDS[kind](data).restoreMessages(messages);
}
