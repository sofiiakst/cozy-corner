import { JsonTreeVisitor, PostCountVisitor } from '@/server/domain/category-visitors.js';
import { NotFoundError, ValidationError } from '@/server/domain/errors.js';
import { Post } from '@/server/domain/post.js';

/** Μία ευθύνη: δημοσίευση και αναζήτηση posts. */
export class PostService {
  #posts;
  #tree;
  #pageSize;
  #homePosts;

  /**
   * @param {object} deps
   * @param {import('../repositories/contracts.js').PostRepository} deps.posts
   * @param {import('../domain/category.js').CategoryGroup} deps.tree
   */
  constructor({ posts, tree, pageSize, homePosts }) {
    this.#posts = posts;
    this.#tree = tree;
    this.#pageSize = pageSize;
    this.#homePosts = homePosts;
  }

  async create({ authorId, category, title, content }) {
    if (!this.#leafPaths(this.#tree).includes(category)) {
      throw new ValidationError('διάλεξε συγκεκριμένη κατηγορία, όχι ολόκληρη ενότητα');
    }
    return this.#posts.add(new Post({ authorId, category, title, content }));
  }

  async get(id) {
    const post = await this.#posts.get(id);
    if (!post) throw new NotFoundError('άγνωστο post');
    return post;
  }

  /**
   * @param {{category?: string, text?: string, authorId?: string, beforeId?: string|number}} criteria
   *   category: ενότητα, ομάδα ή κατηγορία. Το Composite τα χειρίζεται όλα ίδια.
   *   Χωρίς category (η ρίζα του δέντρου): όλες οι ενότητες, π.χ. στο προφίλ χρήστη.
   * @returns {Promise<{posts: Post[], nextBefore: string|number|null}>}
   */
  async search({ category = '', text = '', authorId, beforeId }) {
    const node = this.#tree.find(category);
    if (!node) throw new NotFoundError(`άγνωστη κατηγορία: ${category}`);
    // Ζητάμε ένα παραπάνω, για να ξέρουμε αν υπάρχει επόμενη σελίδα.
    const found = await this.#posts.search({
      categories: this.#leafPaths(node),
      text: text.trim(),
      authorId,
      beforeId,
      limit: this.#pageSize + 1,
    });
    const posts = found.slice(0, this.#pageSize);
    return { posts, nextBefore: found.length > posts.length ? posts.at(-1).id : null };
  }

  /** Τα πιο πρόσφατα posts κάθε ενότητας. */
  async home() {
    return Promise.all(
      this.#tree.children.map(async (branch) => ({
        branch: branch.name,
        posts: await this.#posts.search({
          categories: this.#leafPaths(branch),
          limit: this.#homePosts,
        }),
      })),
    );
  }

  async stats() {
    const visitor = new PostCountVisitor(await this.#posts.countByCategory());
    this.#tree.accept(visitor);
    return visitor.totals;
  }

  categories() {
    return this.#tree.accept(new JsonTreeVisitor()).children;
  }

  #leafPaths(node) {
    return node.leaves().map((leaf) => leaf.path);
  }
}
