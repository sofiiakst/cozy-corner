/** Τι μπορεί να συμβεί σε έναν χρήστη. */
export const NotificationKind = Object.freeze({
  MESSAGE: 'message',
  CONTACT_REQUEST: 'contact_request',
  CONTACT_ACCEPTED: 'contact_accepted',
  CONTACT_DECLINED: 'contact_declined',
});

export class Notification {
  /** @param {{userId: string, kind: string, data?: object}} data  userId: ο παραλήπτης */
  constructor({ userId, kind, data = {} }) {
    this.userId = userId;
    this.kind = kind;
    this.data = data;
    this.createdAt = new Date();
    Object.freeze(this);
  }
}
