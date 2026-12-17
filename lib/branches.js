/** Πώς εμφανίζονται οι ενότητες και οι κατηγορίες. Η δομή τους έρχεται από το backend. */

// Ολόκληρα ονόματα κλάσεων: το Tailwind δεν βρίσκει όσα συντίθενται με `bg-${...}`.
const BRANCHES = {
  hobby: {
    label: "Hobby",
    description: "Άτομα με τα ίδια ενδιαφέροντα",
    solid: "bg-hobby",
    text: "text-hobby",
  },
  study: {
    label: "Μαθήματα",
    description: "Παρέα για διάβασμα και εργασίες",
    solid: "bg-study",
    text: "text-study",
  },
  team: {
    label: "Ομάδες",
    description: "Μέλη για το επόμενο project",
    solid: "bg-team",
    text: "text-team",
  },
};

const CATEGORIES = {
  arts: "Τέχνες",
  sports: "Αθλητισμός",
  reading: "Διάβασμα",
  mathematics: "Μαθηματικά",
  computing: "Πληροφορική",
  programming: "Προγραμματισμός",
  databases: "Βάσεις δεδομένων",
  startup: "Startup",
  "study-group": "Ομάδα μελέτης",
  "open-source": "Open source",
};

/** Νέα ενότητα στο backend εμφανίζεται κανονικά και χωρίς εγγραφή εδώ. */
export const branchInfo = (name) =>
  BRANCHES[name] ?? { label: name, description: "", solid: "bg-ink", text: "text-ink" };

export const branchOf = (path) => path.split("/")[0];

export const categoryLabel = (path) => {
  const name = path.split("/").at(-1);
  return CATEGORIES[name] ?? name;
};

/** Όλοι οι κόμβοι κάτω από έναν κόμβο του δέντρου, ομάδες και φύλλα. */
export const descendants = (node) =>
  (node.children ?? []).flatMap((child) => [child, ...descendants(child)]);

/** Μόνο τα φύλλα: εκεί μπαίνουν τα posts. */
export const leaves = (node) => (node.children ? node.children.flatMap(leaves) : [node]);
