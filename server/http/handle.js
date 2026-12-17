import { connection, NextResponse } from "next/server";
import { getContainer } from "@/server/container.js";
import {
  AuthError,
  NotFoundError,
  ValidationError,
} from "@/server/domain/errors.js";
import { getCurrentUser } from "./current-user.js";

const STATUS = {
  invalid: 422,
  unauthenticated: 401,
  forbidden: 403,
  not_found: 404,
  conflict: 409,
};

/**
 * Κωδικός HTTP για σφάλμα του πεδίου, αλλιώς undefined. Κοιτάμε το code και όχι
 * instanceof, γιατί το Next.js μπορεί να φορτώσει το errors.js πολλές φορές, και
 * τότε η ίδια κλάση υπάρχει σε περισσότερα από ένα αντίγραφα.
 */
export const statusOf = (error) => STATUS[error?.code];

/**
 * Τυλίγει κάθε route: δίνει το container και τις παραμέτρους, και μεταφράζει τα
 * σφάλματα του πεδίου σε κωδικούς HTTP, σε ένα μόνο σημείο.
 */
export function handle(action) {
  return async (request, context) => {
    // Με cacheComponents το Next.js θα κρατούσε έτοιμη απάντηση από το build. Εδώ θέλουμε
    // πάντα τα τωρινά δεδομένα.
    await connection();
    try {
      const container = getContainer();
      const params = (await context?.params) ?? {};
      return await action({ request, params, container });
    } catch (error) {
      const status = statusOf(error);
      if (status)
        return NextResponse.json({ error: error.message }, { status });
      console.error(error);
      return NextResponse.json({ error: "εσωτερικό σφάλμα" }, { status: 500 });
    }
  };
}

/** Όπως η handle(), αλλά μόνο για συνδεδεμένους χρήστες. */
export function handleSignedIn(action) {
  return handle(async (context) => {
    const user = await getCurrentUser();
    if (!user) throw new AuthError("απαιτείται σύνδεση");
    return action({ ...context, userId: user.id });
  });
}

/** Διαβάζει υποχρεωτικά πεδία κειμένου από σώμα JSON. */
export async function readText(request, ...names) {
  // Απαιτούμε JSON: μια φόρμα από ξένο site δεν μπορεί να στείλει αυτό το Content-Type.
  const isJson = request.headers
    .get("content-type")
    ?.startsWith("application/json");
  const body = isJson ? await request.json().catch(() => null) : null;
  for (const name of names) {
    if (typeof body?.[name] !== "string") {
      throw new ValidationError(`λείπει ή είναι λάθος το πεδίο: ${name}`);
    }
  }
  return body;
}

/** Αριθμητικό id από τη διεύθυνση. */
export function toId(value) {
  if (!/^[1-9]\d{0,14}$/.test(value)) throw new NotFoundError("δεν βρέθηκε");
  return Number(value);
}

/** Προαιρετική παράμετρος ?before=<id> για τη σταδιακή φόρτωση. */
export function beforeParam(request) {
  const value = request.nextUrl.searchParams.get("before");
  return value === null ? undefined : toId(value);
}
