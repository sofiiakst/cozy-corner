import Link from "next/link";
import { primaryButton } from "@/lib/styles.js";

export default function NewPostAction({ signedIn, branch }) {
  if (signedIn) {
    return (
      <Link
        href={branch ? `/posts/new?branch=${branch}` : "/posts/new"}
        className={primaryButton}
      >
        Νέο post
      </Link>
    );
  }
  return (
    <p>
      <Link href="/login" className="font-semibold text-study underline">
        Συνδέσου
      </Link>{" "}
      για να δημοσιεύσεις post.
    </p>
  );
}
