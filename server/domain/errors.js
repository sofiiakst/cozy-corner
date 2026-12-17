/**
 * Σφάλματα του πεδίου. Δεν γνωρίζουν HTTP: το code αντιστοιχίζεται σε κωδικό
 * (422, 401, ...) μόνο στο http/handle.js.
 */
export class DomainError extends Error {
  constructor(code, message) {
    super(message);
    this.name = new.target.name;
    this.code = code;
  }
}

/** Τα δεδομένα παραβιάζουν κανόνα. */
export class ValidationError extends DomainError {
  constructor(message) {
    super('invalid', message);
  }
}

/** Λάθος στοιχεία ή μη συνδεδεμένος χρήστης. */
export class AuthError extends DomainError {
  constructor(message) {
    super('unauthenticated', message);
  }
}

/** Ο χρήστης δεν έχει δικαίωμα για την ενέργεια. */
export class ForbiddenError extends DomainError {
  constructor(message) {
    super('forbidden', message);
  }
}

/** Το αντικείμενο που ζητήθηκε δεν υπάρχει. */
export class NotFoundError extends DomainError {
  constructor(message) {
    super('not_found', message);
  }
}

/** Υπάρχει ήδη εγγραφή που έπρεπε να είναι μοναδική. */
export class ConflictError extends DomainError {
  constructor(message) {
    super('conflict', message);
  }
}
