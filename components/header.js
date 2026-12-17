import Link from "next/link";
import LiveNotifications from "./live-notifications.js";
import SignOutButton from "./signout-button.js";
import UserSearch from "./user-search.js";

export default function Header({ user }) {
  return (
    <header className="bg-ink text-white">
      <div className="mx-auto flex min-h-16 w-full max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2 sm:flex-nowrap sm:px-6">
        <Link
          href="/"
          className="text-2xl font-extrabold tracking-tight focus-visible:outline-white"
        >
          Cozy Corner
        </Link>
        {user ? (
          <>
            <div className="order-last w-full sm:order-none sm:flex sm:flex-1 sm:justify-center">
              <UserSearch />
            </div>
            <div className="ml-auto flex min-w-0 items-center gap-2 sm:ml-0">
              <LiveNotifications userId={user.id} />
              <Link
                href={`/users/${user.id}`}
                className="hidden max-w-40 truncate px-2 font-semibold hover:underline focus-visible:outline-white md:block"
              >
                {user.name}
              </Link>
              <SignOutButton />
            </div>
          </>
        ) : (
          <nav
            aria-label="Λογαριασμός"
            className="ml-auto flex items-center gap-1 font-semibold sm:gap-3"
          >
            <Link
              href="/login"
              className="flex min-h-11 items-center px-3 hover:underline focus-visible:outline-white"
            >
              Σύνδεση
            </Link>
            <Link
              href="/signup"
              className="flex min-h-11 items-center rounded-md bg-white px-4 text-ink hover:bg-paper focus-visible:outline-white"
            >
              Εγγραφή
            </Link>
          </nav>
        )}
      </div>
    </header>
  );
}
