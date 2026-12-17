import { ForbiddenError, ValidationError } from './errors.js';

export class Contact {
  constructor({ requesterId, recipientId, accepted = false }) {
    if (requesterId === recipientId) {
      throw new ValidationError('δεν γίνεται επαφή με τον εαυτό σου');
    }
    this.requesterId = requesterId;
    this.recipientId = recipientId;
    this.accepted = accepted;
  }

  accept(userId) {
    if (userId !== this.recipientId) {
      throw new ForbiddenError('το αίτημα το αποδέχεται μόνο ο παραλήπτης του');
    }
    this.accepted = true;
  }

  /** Είναι αίτημα που περιμένει απάντηση από τον userId; */
  isPendingFor(userId) {
    return !this.accepted && this.recipientId === userId;
  }

  other(userId) {
    return userId === this.requesterId ? this.recipientId : this.requesterId;
  }
}
