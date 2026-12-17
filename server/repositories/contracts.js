/**
 * REPOSITORY: οι διεπαφές αποθήκευσης. Οι υπηρεσίες ξέρουν μόνο αυτές (DIP).
 *
 * Η JavaScript δεν έχει interface, γι' αυτό τις γράφουμε ως κλάσεις που ρίχνουν
 * σφάλμα. Μία μικρή διεπαφή ανά οντότητα (ISP). Όλες οι μέθοδοι είναι async,
 * ώστε να χωρά και βάση πάνω από δίκτυο, π.χ. PostgreSQL.
 *
 * Κάθε υλοποίηση περνά τους ίδιους ελέγχους: tests/repositories.test.js (LSP).
 */
const missing = (name) => {
  throw new Error(`δεν υλοποιήθηκε: ${name}`);
};

export class UserRepository {
  /** @throws {ConflictError} αν υπάρχει ήδη το email ή η εξωτερική ταυτότητα */
  async add(_user) { missing('add'); }
  async get(_id) { missing('get'); }
  async getMany(_ids) { missing('getMany'); }
  async findByEmail(_email) { missing('findByEmail'); }
  async findByIdentity(_provider, _subject) { missing('findByIdentity'); }
  /**
   * Χρήστες με λέξη του ονόματος που αρχίζει από το text, χωρίς κεφαλαία και τόνους.
   * @returns {Promise<User[]>}
   */
  async search(_text, _limit) { missing('search'); }
}

export class PostRepository {
  /** Επιστρέφει το post με id. */
  async add(_post) { missing('add'); }
  /** @returns {Promise<Post|null>} null και για id που δεν είναι σωστό id */
  async get(_id) { missing('get'); }
  /**
   * Posts των κατηγοριών που περιέχουν το text σε τίτλο ή περιεχόμενο, νεότερα πρώτα.
   * Με authorId: μόνο του συγκεκριμένου συντάκτη (σελίδα προφίλ).
   * @param {{categories: string[], text?: string, authorId?: string, beforeId?: string|number, limit: number}} _criteria
   */
  async search(_criteria) { missing('search'); }
  /** @returns {Promise<Map<string, number>>} */
  async countByCategory() { missing('countByCategory'); }
}

export class ContactRepository {
  /** @throws {ConflictError} αν υπάρχει ήδη εγγραφή για το ζεύγος, προς όποια κατεύθυνση */
  async add(_contact) { missing('add'); }
  async update(_contact) { missing('update'); }
  async remove(_contact) { missing('remove'); }
  async findBetween(_a, _b) { missing('findBetween'); }
  async listFor(_userId) { missing('listFor'); }
}

export class ConversationRepository {
  /**
   * Αποθηκεύει νέα ή αλλαγμένη συνομιλία και δίνει id σε ό,τι δεν έχει.
   * @throws {ConflictError} αν υπάρχει ήδη συνομιλία με το ίδιο uniqueKey
   */
  async save(_conversation) { missing('save'); }
  async get(_id) { missing('get'); }
  async findByUniqueKey(_key) { missing('findByUniqueKey'); }
  async listFor(_userId) { missing('listFor'); }
}
