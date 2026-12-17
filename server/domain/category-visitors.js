/** VISITOR: λειτουργίες πάνω στο δέντρο, έξω από τις κλάσεις του. */

/** Πλήθος posts ανά κόμβο· κάθε ομάδα αθροίζει τα παιδιά της. */
export class PostCountVisitor {
  #perLeaf;
  totals = {};

  /** @param {Map<string, number>} perLeaf */
  constructor(perLeaf) {
    this.#perLeaf = perLeaf;
  }

  visitCategory(category) {
    const count = this.#perLeaf.get(category.path) ?? 0;
    this.totals[category.path] = count;
    return count;
  }

  visitGroup(group) {
    const count = group.children.reduce((sum, child) => sum + child.accept(this), 0);
    this.totals[group.path || 'all'] = count;
    return count;
  }
}

/** Το δέντρο ως απλά αντικείμενα, έτοιμο για JSON. */
export class JsonTreeVisitor {
  visitCategory(category) {
    return { name: category.name, path: category.path };
  }

  visitGroup(group) {
    return {
      name: group.name,
      path: group.path,
      children: group.children.map((child) => child.accept(this)),
    };
  }
}
