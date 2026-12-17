/** Μήκος σε χαρακτήρες, όχι σε μονάδες UTF-16 (ένα emoji μετράει για 1). */
export const lengthOf = (text) => [...text].length;

/** Μορφή κειμένου για αναζήτηση: χωρίς κεφαλαία, χωρίς τόνους, ς = σ. */
export function fold(text) {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replaceAll("ς", "σ");
}

/** Ίδιο κλειδί για το ζεύγος (α, β) και το (β, α). */
export const pairKey = (a, b) => [a, b].sort().join(":");

export const normalizeEmail = (email) => email.trim().toLowerCase();

/** Αφαιρεί τα πεδία με τιμή undefined, ώστε το insert να μην τα δει. */
export function compact(object) {
  return Object.fromEntries(Object.entries(object).filter(([, value]) => value !== undefined));
}
