import { connection } from "next/server";
import { cache } from "react";
import { auth } from "@/lib/auth.js";
import { getContainer } from "@/server/container.js";

export const getCurrentUser = cache(async () => {
  await connection(); // η σελίδα φτιάχνεται ανά αίτημα, όχι στο build
  const session = await auth();
  if (!session?.user?.id) return null;
  // null και όταν η συνεδρία ισχύει αλλά ο χρήστης δεν υπάρχει πια στη βάση
  return getContainer().directory.find(session.user.id);
});
