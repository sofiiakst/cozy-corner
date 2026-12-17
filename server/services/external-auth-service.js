import { randomUUID } from "node:crypto";
import { ConflictError, NotFoundError } from "@/server/domain/errors.js";
import { User } from "@/server/domain/user.js";

/**
 * Μία ευθύνη: ποιος δικός μας χρήστης αντιστοιχεί σε έναν εξωτερικό λογαριασμό.
 * Γνωρίζει μόνο τη διεπαφή IdentityProvider. Ούτε «Google» ούτε «Auth.js» υπάρχει εδώ.
 */
export class ExternalAuthService {
  #users;
  #providers;

  /**
   * @param {object} deps
   * @param {import('../repositories/contracts.js').UserRepository} deps.users
   * @param {Map<string, import('../identity/identity-provider.js').IdentityProvider>} deps.providers
   */
  constructor({ users, providers }) {
    this.#users = users;
    this.#providers = providers;
  }

  /**
   * Βρίσκει τον χρήστη ή τον δημιουργεί στην πρώτη σύνδεση. Η δεύτερη κλήση με το
   * ίδιο προφίλ επιστρέφει τον ίδιο χρήστη.
   *
   * Η αναγνώριση γίνεται με το μόνιμο id του παρόχου, όχι με το email. Αν το email
   * ανήκει ήδη σε τοπικό λογαριασμό, δεν τους ενώνουμε αυτόματα: τα email της τοπικής
   * εγγραφής δεν επιβεβαιώνονται, άρα κάποιος θα μπορούσε να έχει γραφτεί πρώτος με
   * ξένο email και να αποκτήσει πρόσβαση στον λογαριασμό.
   */
  async signIn(providerName, profile) {
    const provider = this.#providers.get(providerName);
    if (!provider) throw new NotFoundError(`άγνωστος πάροχος: ${providerName}`);

    const {
      provider: name,
      subject,
      email,
      name: displayName,
    } = provider.identify(profile);
    const known = await this.#users.findByIdentity(name, subject);
    if (known) return known;
    if (await this.#users.findByEmail(email)) {
      throw new ConflictError("υπάρχει ήδη λογαριασμός με αυτό το email");
    }
    return this.#users.add(
      new User({
        id: randomUUID(),
        name: displayName.slice(0, 100),
        email,
        identity: { provider: name, subject },
      })
    );
  }
}
