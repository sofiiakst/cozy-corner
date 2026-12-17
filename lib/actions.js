"use server";

import { AuthError } from "next-auth";
import { toSentence } from "@/lib/api.js";
import { getContainer } from "@/server/container.js";
import { signIn, signOut } from "./auth";

const EXTERNAL_PROVIDERS = ["google", "github"];

export async function signInAction(provider) {
  if (!EXTERNAL_PROVIDERS.includes(provider))
    throw new Error(`άγνωστος πάροχος: ${provider}`);
  await signIn(provider, { redirectTo: "/" });
}

export async function signOutAction() {
  await signOut({ redirectTo: "/" });
}

const read = (formData, name) => String(formData.get(name) ?? "");

/** Σύνδεση με email και κωδικό. Επιστρέφει κάτι μόνο όταν αποτύχει. */
export async function passwordSignInAction(_previous, formData) {
  const email = read(formData, "email");
  try {
    await signIn("credentials", {
      email,
      password: read(formData, "password"),
      redirectTo: "/",
    });
  } catch (error) {
    // Η επιτυχία είναι κι αυτή «σφάλμα»: έτσι κάνει το Next.js την ανακατεύθυνση.
    if (!(error instanceof AuthError)) throw error;
    const wrong = error.type === "CredentialsSignin";
    return {
      error: wrong
        ? "Λάθος email ή κωδικός."
        : "Η σύνδεση απέτυχε. Δοκίμασε ξανά.",
      values: { email },
    };
  }
}

/** Εγγραφή και αμέσως μετά σύνδεση. */
export async function signUpAction(previous, formData) {
  const name = read(formData, "name");
  const email = read(formData, "email");
  try {
    await getContainer().auth.signup({
      name,
      email,
      password: read(formData, "password"),
    });
  } catch (error) {
    if (error.code !== "invalid" && error.code !== "conflict") throw error;
    return { error: toSentence(error.message), values: { name, email } };
  }
  return passwordSignInAction(previous, formData);
}
