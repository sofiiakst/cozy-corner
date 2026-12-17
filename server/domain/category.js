/**
 * COMPOSITE: ενότητες, κατηγορίες και υποκατηγορίες ως δέντρο.
 *
 *   CategoryComponent  (Component)  η κοινή διεπαφή
 *   Category           (Leaf)       κατηγορία που δέχεται posts
 *   CategoryGroup      (Composite)  ενότητα ή ομάδα με παιδιά
 *
 * Όποιος χρησιμοποιεί το δέντρο καλεί leaves() ή find() χωρίς να ξέρει αν
 * κρατά φύλλο ή ομάδα.
 */
export class CategoryComponent {
  constructor(name) {
    this.name = name;
    this.parent = null;
  }

  /** Π.χ. "study/computing/databases". Η ρίζα έχει κενό όνομα και δεν φαίνεται. */
  get path() {
    return this.parent?.path ? `${this.parent.path}/${this.name}` : this.name;
  }

  /** @returns {Category[]} όλα τα φύλλα κάτω από τον κόμβο */
  leaves() {
    throw new Error('δεν υλοποιήθηκε: leaves');
  }

  /** @returns {CategoryComponent|null} */
  find(_path) {
    throw new Error('δεν υλοποιήθηκε: find');
  }

  /** Σημείο εισόδου για Visitor: νέα λειτουργία στο δέντρο χωρίς αλλαγή των κλάσεων. */
  accept(_visitor) {
    throw new Error('δεν υλοποιήθηκε: accept');
  }
}

export class Category extends CategoryComponent {
  leaves() {
    return [this];
  }

  find(path) {
    return path === this.path ? this : null;
  }

  accept(visitor) {
    return visitor.visitCategory(this);
  }
}

export class CategoryGroup extends CategoryComponent {
  #children = [];

  constructor(name, children = []) {
    super(name);
    for (const child of children) this.add(child);
  }

  get children() {
    return [...this.#children];
  }

  add(child) {
    child.parent = this;
    this.#children.push(child);
  }

  leaves() {
    return this.#children.flatMap((child) => child.leaves());
  }

  find(path) {
    if (path === this.path) return this;
    for (const child of this.#children) {
      const found = child.find(path);
      if (found) return found;
    }
    return null;
  }

  accept(visitor) {
    return visitor.visitGroup(this);
  }
}

/** Οι τρεις ενότητες της εκφώνησης. Νέα κατηγορία = μία λέξη εδώ. */
export function defaultTree() {
  return new CategoryGroup('', [
    new CategoryGroup('hobby', [
      new Category('arts'),
      new Category('sports'),
      new Category('reading'),
    ]),
    new CategoryGroup('study', [
      new Category('mathematics'),
      new CategoryGroup('computing', [new Category('programming'), new Category('databases')]),
    ]),
    new CategoryGroup('team', [
      new Category('startup'),
      new Category('study-group'),
      new Category('open-source'),
    ]),
  ]);
}
