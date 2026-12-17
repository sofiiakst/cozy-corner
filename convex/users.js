import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { assertServer, fail } from "./lib/guard.js";
import { compact, fold, lengthOf, normalizeEmail } from "./lib/text.js";

/**
 * Πίνακας users: ό,τι χρειάζεται το UserRepository του server (ConvexUserRepository).
 * Επιστρέφει ολόκληρη την εγγραφή (και το hash), γιατί καλείται ΜΟΝΟ από τον server
 * με το CONVEX_SERVER_KEY. Προς τον browser βγαίνουν μόνο id και όνομα (search).
 */
const record = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  passwordHash: user.passwordHash ?? null,
  provider: user.provider ?? null,
  providerSubject: user.providerSubject ?? null,
});

/** Ένα id από τον browser ή από παλιό cookie μπορεί να μην είναι id του πίνακα. */
async function byId(ctx, id) {
  const userId = ctx.db.normalizeId("users", id);
  return userId ? ctx.db.get(userId) : null;
}

/** Τοπικός λογαριασμός (passwordHash) ή λογαριασμός Google/GitHub (provider + providerSubject). */
export const create = mutation({
  args: {
    serverKey: v.string(),
    name: v.string(),
    email: v.string(),
    passwordHash: v.optional(v.string()),
    provider: v.optional(v.string()),
    providerSubject: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    assertServer(args.serverKey);
    const name = args.name.trim();
    const email = normalizeEmail(args.email);
    if (!name || lengthOf(name) > 100) fail("invalid", "το όνομα πρέπει να έχει 1 έως 100 χαρακτήρες");
    if (!/^[^\s@]+@[^\s@]+$/.test(email) || email.length > 254) fail("invalid", "το email δεν είναι έγκυρο");

    const external = args.provider !== undefined || args.providerSubject !== undefined;
    if (external && (args.provider === undefined || args.providerSubject === undefined)) {
      fail("invalid", "ο εξωτερικός λογαριασμός θέλει provider και subject");
    }
    if (!external && !args.passwordHash) fail("invalid", "λείπει ο κωδικός");

    // Ο έλεγχος και η εγγραφή γίνονται στο ίδιο transaction: δεν περνούν δύο ίδια email.
    const sameEmail = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", email))
      .first();
    if (sameEmail) fail("conflict", "υπάρχει ήδη λογαριασμός με αυτά τα στοιχεία");
    if (external) {
      const sameIdentity = await ctx.db
        .query("users")
        .withIndex("by_identity", (q) =>
          q.eq("provider", args.provider).eq("providerSubject", args.providerSubject),
        )
        .first();
      if (sameIdentity) fail("conflict", "υπάρχει ήδη λογαριασμός με αυτά τα στοιχεία");
    }

    const id = await ctx.db.insert(
      "users",
      compact({
        name,
        email,
        passwordHash: args.passwordHash,
        provider: args.provider,
        providerSubject: args.providerSubject,
        searchName: fold(name),
      }),
    );
    return record(await ctx.db.get(id));
  },
});

export const getById = query({
  args: { serverKey: v.string(), userId: v.string() },
  handler: async (ctx, { serverKey, userId }) => {
    assertServer(serverKey);
    const user = await byId(ctx, userId);
    return user ? record(user) : null;
  },
});

/** Όσοι υπάρχουν, με τη σειρά των ids. Όσα ids δεν υπάρχουν παραλείπονται. */
export const getMany = query({
  args: { serverKey: v.string(), ids: v.array(v.string()) },
  handler: async (ctx, { serverKey, ids }) => {
    assertServer(serverKey);
    const users = await Promise.all(ids.map((id) => byId(ctx, id)));
    return users.filter(Boolean).map(record);
  },
});

export const findByEmail = query({
  args: { serverKey: v.string(), email: v.string() },
  handler: async (ctx, { serverKey, email }) => {
    assertServer(serverKey);
    const user = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", normalizeEmail(email)))
      .first();
    return user ? record(user) : null;
  },
});

/** Σύνδεση Google/GitHub: αναγνώριση με το μόνιμο subject, όχι με το email. */
export const findByIdentity = query({
  args: { serverKey: v.string(), provider: v.string(), subject: v.string() },
  handler: async (ctx, { serverKey, provider, subject }) => {
    assertServer(serverKey);
    const user = await ctx.db
      .query("users")
      .withIndex("by_identity", (q) => q.eq("provider", provider).eq("providerSubject", subject))
      .first();
    return user ? record(user) : null;
  },
});

/**
 * Αναζήτηση χρηστών καθώς ο χρήστης πληκτρολογεί: η τελευταία λέξη ταιριάζει και
 * ως αρχή λέξης («ελ» βρίσκει «Ελένη»). Χωρίς κεφαλαία και τόνους.
 */
export const search = query({
  args: { serverKey: v.string(), text: v.string(), limit: v.optional(v.number()) },
  handler: async (ctx, { serverKey, text, limit }) => {
    assertServer(serverKey);
    const needle = fold(text.trim());
    if (!needle) return [];
    const rows = await ctx.db
      .query("users")
      .withSearchIndex("search_name", (q) => q.search("searchName", needle))
      .take(Math.min(Math.max(Math.floor(limit ?? 8), 1), 20));
    return rows.map(record);
  },
});
