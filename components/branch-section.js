import Link from "next/link";
import { branchInfo } from "@/lib/branches.js";
import PostList from "./post-list.js";

export default function BranchSection({ branch, posts }) {
  const { label, description, solid } = branchInfo(branch);
  return (
    <section
      aria-labelledby={`branch-${branch}`}
      className="overflow-hidden rounded-lg bg-white"
    >
      <Link
        href={`/branches/${branch}`}
        className={`block px-5 pt-10 pb-4 text-white focus-visible:-outline-offset-4 focus-visible:outline-white ${solid}`}
      >
        <h2
          id={`branch-${branch}`}
          className="text-3xl leading-none font-extrabold tracking-tight "
        >
          {label}
        </h2>
        <p className="mt-2">{description}</p>
      </Link>
      {posts.length > 0 ? (
        <>
          <PostList posts={posts} />
          <Link
            href={`/branches/${branch}`}
            className="block border-t border-line px-5 py-4 font-semibold hover:underline focus-visible:-outline-offset- text-black"
          >
            Όλα τα posts της ενότητας
          </Link>
        </>
      ) : (
        <p className="px-5 py-8 text-muted text-gray-500">
          Δεν υπάρχουν posts ακόμη σε αυτή την ενότητα.
        </p>
      )}
    </section>
  );
}
