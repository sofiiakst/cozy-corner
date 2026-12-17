import { signOutAction } from "@/lib/actions";

export default function SignOutButton() {
  return (
    <form action={signOutAction} className="shrink-0">
      <button
        type="submit"
        className="min-h-11 cursor-pointer px-2 font-semibold hover:underline focus-visible:outline-white"
      >
        Αποσύνδεση
      </button>
    </form>
  );
}
