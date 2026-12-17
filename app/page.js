import AppShell from "@/components/app-shell.js";
import BranchSection from "@/components/branch-section.js";
import NewPostAction from "@/components/new-post-action.js";
import { getContainer } from "@/server/container.js";
import { getCurrentUser } from "@/server/http/current-user.js";
import { presentPosts } from "@/server/http/presenters.js";

/** Γιατί δεν ολοκληρώθηκε η σύνδεση με Google (δες app/api/auth/[provider]/callback). */
const AUTH_ERRORS = {
  unauthenticated: "Η σύνδεση ακυρώθηκε ή έληξε. Δοκίμασε ξανά.",
  forbidden: "Το email του λογαριασμού Google δεν είναι επιβεβαιωμένο.",
  conflict:
    "Υπάρχει ήδη λογαριασμός με αυτό το email. Συνδέσου με τον κωδικό σου.",
};

export default async function Home({ searchParams }) {
  const { auth_error: authError } = await searchParams;
  const { posts, directory } = getContainer();
  const user = await getCurrentUser();
  const sections = await Promise.all(
    (
      await posts.home()
    ).map(async ({ branch, posts: recent }) => ({
      branch,
      posts: await presentPosts(recent, directory),
    }))
  );

  return (
    <AppShell>
      {authError && (
        <p
          role="alert"
          className="mb-6 rounded-md bg-white p-4 font-semibold text-danger"
        >
          {AUTH_ERRORS[authError] ?? "Η σύνδεση απέτυχε. Δοκίμασε ξανά."}
        </p>
      )}
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <h1 className="max-w-xl text-4xl leading-tight font-extrabold tracking-tight text-balance">
          Βρες με ποιους θα το κάνεις
        </h1>
        <NewPostAction signedIn={Boolean(user)} />
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-3">
        {sections.map((section) => (
          <BranchSection key={section.branch} {...section} />
        ))}
      </div>
    </AppShell>
  );
}
