export class NotificationObserver {
  update(_notification) {
    throw new Error("δεν υλοποιήθηκε: update");
  }
}

export class NotificationCenter {
  #observers = new Set();
  #onError;

  constructor({ onError = console.error } = {}) {
    this.#onError = onError;
  }

  attach(observer) {
    this.#observers.add(observer);
  }

  detach(observer) {
    this.#observers.delete(observer);
  }

  notify(notification) {
    // Αντίγραφο: ένας παρατηρητής μπορεί να αποσυνδεθεί μέσα στην update().
    for (const observer of [...this.#observers]) {
      try {
        const result = observer.update(notification);
        // Ένας παρατηρητής μπορεί να γράφει σε βάση (async): το σφάλμα του έρχεται αργότερα.
        if (typeof result?.then === "function")
          result.then(undefined, this.#onError);
      } catch (error) {
        this.#onError(error);
      }
    }
  }
}
