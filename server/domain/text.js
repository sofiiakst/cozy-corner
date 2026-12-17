/** Μήκος σε χαρακτήρες, όχι σε μονάδες UTF-16 (ένα emoji μετράει για 1). */
export function lengthOf(text) {
  return [...text].length;
}

/**
 * Μορφή κειμένου για αναζήτηση: χωρίς κεφαλαία, χωρίς τόνους, ς = σ.
 * Έτσι το «ΟΜΑΔΑ» βρίσκει το «ομάδα».
 */
export function fold(text) {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replaceAll('ς', 'σ');
}

/** Ίδιο κλειδί για το ζεύγος (α, β) και το (β, α): μία εγγραφή ανά ζεύγος χρηστών. */
export function pairKey(a, b) {
  return [a, b].sort().join(':');
}
