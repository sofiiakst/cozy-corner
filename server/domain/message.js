/** Τα «προϊόντα» του Factory Method: δύο είδη μηνύματος με την ίδια διεπαφή. */
export class Message {
  constructor({ id = null, authorId, text, createdAt = new Date() }) {
    this.id = id; // το δίνει το repository στην αποθήκευση
    this.authorId = authorId;
    this.text = text;
    this.createdAt = createdAt;
  }

  /** Ποιοι παραλήπτες το έχουν διαβάσει. */
  get readerIds() {
    throw new Error('δεν υλοποιήθηκε: readerIds');
  }

  markSeenBy(_userId) {
    throw new Error('δεν υλοποιήθηκε: markSeenBy');
  }

  isSeenBy(userId) {
    return userId === this.authorId || this.readerIds.includes(userId);
  }
}

/** Ένας μόνο παραλήπτης: αρκεί να ξέρουμε αν το είδε. */
export class PrivateMessage extends Message {
  #readerId;

  constructor({ readerIds = [], ...data }) {
    super(data);
    this.#readerId = readerIds[0] ?? null;
  }

  get seen() {
    return this.#readerId !== null;
  }

  get readerIds() {
    return this.seen ? [this.#readerId] : [];
  }

  markSeenBy(userId) {
    if (userId !== this.authorId) this.#readerId = userId;
  }
}

/** Πολλοί παραλήπτες: κρατάμε ποιοι το είδαν. */
export class GroupMessage extends Message {
  #readers;

  constructor({ readerIds = [], ...data }) {
    super(data);
    this.#readers = new Set(readerIds);
  }

  get readerIds() {
    return [...this.#readers];
  }

  markSeenBy(userId) {
    if (userId !== this.authorId) this.#readers.add(userId);
  }
}
