import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { LEAF_PATHS } from "./lib/branches.js";
import { assertServer, fail } from "./lib/guard.js";
import { fold, lengthOf } from "./lib/text.js";

/**
 * Πίνακας posts, φτιαγμένος για το ConvexPostRepository του server. Μιλά με
 * διαδρομές κατηγοριών ("hobby/arts"), όπως ο κώδικας του Next.js. Τη μετάφραση
 * διαδρομής σε id κατηγορίας την κάνει εδώ. Καλείται μόνο από τον server.
 */
const MAX_LIMIT = 100;

/** Ένα post όπως το περιμένει ο server: συντάκτης ως id, κατηγορία ως διαδρομή. */
async function present(ctx, posts) {
  const paths = new Map();
  const out = [];
  for (const post of posts) {
    if (!paths.has(post.categoryId)) paths.set(post.categoryId, (await ctx.db.get(post.categoryId))?.path ?? "");
    out.push({
      id: post._id,
      authorId: post.userId,
      category: paths.get(post.categoryId),
      title: post.title,
      content: post.content,
      createdAt: post._creationTime,
    });
  }
  return out;
}

/** Η κατηγορία με αυτή τη διαδρομή. Τα γνωστά φύλλα του δέντρου δημιουργούνται αν λείπουν. */
async function categoryAt(ctx, path) {
  const known = await ctx.db
    .query("categories")
    .withIndex("by_path", (q) => q.eq("path", path))
    .first();
  if (known) return known;
  if (!LEAF_PATHS.includes(path)) return null;
  const parts = path.split("/");
  const id = await ctx.db.insert("categories", { name: parts.at(-1), branch: parts[0], path });
  return ctx.db.get(id);
}

export const create = mutation({
  args: {
    serverKey: v.string(),
    authorId: v.string(),
    category: v.string(),
    title: v.string(),
    content: v.string(),
  },
  handler: async (ctx, args) => {
    assertServer(args.serverKey);
    const authorId = ctx.db.normalizeId("users", args.authorId);
    if (!authorId || !(await ctx.db.get(authorId))) fail("unauthenticated", "άγνωστος χρήστης");
    const category = await categoryAt(ctx, args.category);
    if (!category) fail("invalid", "διάλεξε συγκεκριμένη κατηγορία, όχι ολόκληρη ενότητα");

    const title = args.title.trim();
    const content = args.content.trim();
    if (lengthOf(title) < 5 || lengthOf(title) > 255) fail("invalid", "ο τίτλος πρέπει να έχει 5 έως 255 χαρακτήρες");
    if (lengthOf(content) < 20 || lengthOf(content) > 1000) fail("invalid", "το περιεχόμενο πρέπει να έχει 20 έως 1000 χαρακτήρες");

    const id = await ctx.db.insert("posts", {
      title,
      content,
      userId: authorId,
      categoryId: category._id,
      branch: category.branch,
      searchText: fold(`${title} ${content}`),
    });
    return (await present(ctx, [await ctx.db.get(id)]))[0];
  },
});

/** null όταν δεν υπάρχει ή το id δεν είναι σωστό id (π.χ. κάποιος έγραψε μόνος του το URL). */
export const get = query({
  args: { serverKey: v.string(), postId: v.string() },
  handler: async (ctx, { serverKey, postId }) => {
    assertServer(serverKey);
    const id = ctx.db.normalizeId("posts", postId);
    const post = id && (await ctx.db.get(id));
    return post ? (await present(ctx, [post]))[0] : null;
  },
});

/**
 * Posts των κατηγοριών (διαδρομές φύλλων), νεότερα πρώτα, με προαιρετικά κείμενο
 * (σε τίτλο ή περιεχόμενο, χωρίς κεφαλαία και τόνους), συντάκτη και δείκτη σελίδας
 * (beforeId: μόνο παλαιότερα από αυτό το post).
 */
export const search = query({
  args: {
    serverKey: v.string(),
    categories: v.array(v.string()),
    text: v.optional(v.string()),
    authorId: v.optional(v.string()),
    beforeId: v.optional(v.string()),
    limit: v.number(),
  },
  handler: async (ctx, args) => {
    assertServer(args.serverKey);
    const limit = Math.min(Math.max(Math.floor(args.limit), 1), MAX_LIMIT);

    const allowed = new Map(); // id κατηγορίας -> διαδρομή
    for (const path of new Set(args.categories)) {
      const category = await ctx.db
        .query("categories")
        .withIndex("by_path", (q) => q.eq("path", path))
        .first();
      if (category) allowed.set(category._id, category.path);
    }
    if (allowed.size === 0) return [];

    let before;
    if (args.beforeId !== undefined) {
      const id = ctx.db.normalizeId("posts", args.beforeId);
      const reference = id && (await ctx.db.get(id));
      if (!reference) fail("invalid", "άκυρος δείκτης σελίδας");
      before = reference._creationTime;
    }
    const older = (q) => (before === undefined ? q : q.lt("_creationTime", before));

    // Το πιο στενό ευρετήριο: ο συντάκτης, αλλιώς η ενότητα, αλλιώς όλα τα posts.
    const branches = new Set([...allowed.values()].map((path) => path.split("/")[0]));
    let rows;
    if (args.authorId !== undefined) {
      const authorId = ctx.db.normalizeId("users", args.authorId);
      if (!authorId) return [];
      rows = ctx.db.query("posts").withIndex("by_user", (q) => older(q.eq("userId", authorId)));
    } else if (branches.size === 1) {
      const [branch] = branches;
      rows = ctx.db.query("posts").withIndex("by_branch", (q) => older(q.eq("branch", branch)));
    } else {
      rows = ctx.db.query("posts").withIndex("by_creation_time", older);
    }

    const needle = fold((args.text ?? "").trim());
    const found = [];
    for await (const post of rows.order("desc")) {
      if (!allowed.has(post.categoryId)) continue;
      if (needle && !post.searchText.includes(needle)) continue;
      found.push(post);
      if (found.length >= limit) break;
    }
    return present(ctx, found);
  },
});

/** Πλήθος posts ανά κατηγορία, για τα στατιστικά. */
export const countByCategory = query({
  args: { serverKey: v.string() },
  handler: async (ctx, { serverKey }) => {
    assertServer(serverKey);
    const result = [];
    for (const category of await ctx.db.query("categories").collect()) {
      const posts = await ctx.db
        .query("posts")
        .withIndex("by_category", (q) => q.eq("categoryId", category._id))
        .collect();
      result.push({ path: category.path, count: posts.length });
    }
    return result;
  },
});
