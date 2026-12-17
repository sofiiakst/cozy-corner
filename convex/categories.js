import { v } from "convex/values";
import { internalMutation, query } from "./_generated/server";
import { LEAF_PATHS } from "./lib/branches.js";
import { assertServer } from "./lib/guard.js";

/** Όλες οι κατηγορίες (φύλλα), ταξινομημένες ανά διαδρομή. */
export const list = query({
  args: { serverKey: v.string() },
  handler: async (ctx, { serverKey }) => {
    assertServer(serverKey);
    const rows = await ctx.db.query("categories").collect();
    return rows
      .map((row) => ({ id: row._id, name: row.name, branch: row.branch, path: row.path }))
      .sort((a, b) => a.path.localeCompare(b.path));
  },
});

/**
 * Αρχικά δεδομένα. Τρέχει μία φορά από τερματικό και δεν διπλογράφει:
 *   npx convex run categories:seed
 */
export const seed = internalMutation({
  args: {},
  handler: async (ctx) => {
    let added = 0;
    for (const path of LEAF_PATHS) {
      const known = await ctx.db
        .query("categories")
        .withIndex("by_path", (q) => q.eq("path", path))
        .first();
      if (known) continue;
      const parts = path.split("/");
      await ctx.db.insert("categories", { name: parts.at(-1), branch: parts[0], path });
      added++;
    }
    return { added };
  },
});
