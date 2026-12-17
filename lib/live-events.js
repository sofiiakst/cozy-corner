/**
 * Μία μόνο σύνδεση SSE ανά καρτέλα (στο LiveNotifications της γραμμής πλοήγησης).
 * Ό,τι φτάνει το μεταδίδει στη σελίδα ως γεγονός του window, και όποιο component
 * ενδιαφέρεται το ακούει. Το ίδιο Observer, μέσα στον browser.
 */
export const NOTIFICATION_EVENT = "collab:notification"; // detail: { kind, fromId, fromName, ... }
export const COUNTERS_EVENT = "collab:counters"; // κάτι άλλαξε: ξαναδιάβασε τους μετρητές
export const CONTACT_EVENT = "collab:contact"; // detail: { userId, status }

export function emit(name, detail) {
  window.dispatchEvent(new CustomEvent(name, { detail }));
}

/** Για useEffect: ακούει ένα γεγονός και επιστρέφει τη συνάρτηση καθαρισμού. */
export function listen(name, handler) {
  const listener = (event) => handler(event.detail);
  window.addEventListener(name, listener);
  return () => window.removeEventListener(name, listener);
}
