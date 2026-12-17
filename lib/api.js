/** «ο τίτλος είναι μικρός» -> «Ο τίτλος είναι μικρός.» */
export const toSentence = (message) =>
  `${message[0].toLocaleUpperCase("el")}${message.slice(1)}.`;

/** Κλήσεις από τον browser προς το /api. Επιστρέφει τα δεδομένα ή ρίχνει Error με μήνυμα. */
async function request(url, options) {
  let response;
  try {
    response = await fetch(url, options);
  } catch {
    throw new Error("Δεν υπάρχει σύνδεση με τον server. Δοκίμασε ξανά.");
  }
  const data = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(toSentence(data?.error ?? "κάτι πήγε στραβά, δοκίμασε ξανά"));
  }
  return data;
}

export const getJson = (url) => request(url);

export const postJson = (url, body = {}) =>
  request(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

export const putJson = (url) => request(url, { method: "PUT" });

export const deleteJson = (url) => request(url, { method: "DELETE" });
