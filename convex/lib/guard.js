import { ConvexError } from "convex/values";

/**
 * Σφάλματα με κωδικό. Είναι οι ίδιοι κωδικοί που ήδη χρησιμοποιεί ο κώδικας του
 * Next.js: invalid, unauthenticated, forbidden, not_found, conflict.
 */
export function fail(code, message) {
  throw new ConvexError({ code, message });
}

/**
 * Το Auth.js (όχι το Convex) ξέρει ποιος είναι συνδεδεμένος. Γι' αυτό μόνο ο
 * server του Next.js επιτρέπεται να καλεί τις συναρτήσεις: στέλνει το μυστικό
 * CONVEX_SERVER_KEY, που υπάρχει μόνο στο Convex dashboard και στο .env.local.
 * Ο browser δεν το γνωρίζει και δεν μιλά ποτέ απευθείας στο Convex.
 */
export function assertServer(serverKey) {
  const expected = process.env.CONVEX_SERVER_KEY;
  // Δικός του κωδικός: είναι λάθος ρύθμισης του server, όχι του χρήστη.
  if (!expected || serverKey !== expected) fail("server_key", "λάθος ή κενό CONVEX_SERVER_KEY");
}

export async function requireUser(ctx, userId) {
  const user = await ctx.db.get(userId);
  if (!user) fail("unauthenticated", "άγνωστος χρήστης");
  return user;
}

/** Ό,τι επιτρέπεται να βγει προς τα έξω για έναν χρήστη (ποτέ το hash). */
export const publicUser = (user) => ({ id: user._id, name: user.name, email: user.email });
