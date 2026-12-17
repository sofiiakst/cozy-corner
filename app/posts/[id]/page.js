import Link from "next/link";
import { notFound } from "next/navigation";
import AppShell from "@/components/app-shell.js";
import { branchInfo, branchOf, categoryLabel } from "@/lib/branches.js";
import { formatDate } from "@/lib/format.js";
import { getContainer } from "@/server/container.js";
import { statusOf } from "@/server/http/handle.js";
import { presentPosts } from "@/server/http/presenters.js";

async function loadPost(id) {
  const { posts, directory } = getContainer();
  try {
    const [post] = await presentPosts([await posts.get(decodeURIComponent(id))], directory);
    return post;
  } catch (error) {
    if (statusOf(error) === 404) notFound();
    throw error;
  }
}

export async function generateMetadata({ params }) {
  return { title: (await loadPost((await params).id)).title };
}

export default async function PostPage({ params }) {
  const post = await loadPost((await params).id);
  const branch = branchOf(post.category);
  const { label, solid } = branchInfo(branch);
  return (
    <AppShell>
      <article className="max-w-3xl overflow-hidden rounded-lg bg-white">
        <div className={`flex flex-wrap gap-x-6 px-6 py-3 font-semibold text-white sm:px-10 ${solid}`}>
          <Link href={`/branches/${branch}`} className="underline focus-visible:outline-white">
            {label}
          </Link>
          <Link
            href={`/branches/${branch}?category=${encodeURIComponent(post.category)}`}
            className="underline focus-visible:outline-white"
          >
            {categoryLabel(post.category)}
          </Link>
        </div>
        <div className="px-6 py-8 sm:px-10">
          <h1 className="text-3xl leading-tight font-extrabold tracking-tight break-words sm:text-4xl">
            {post.title}
          </h1>
          <p className="mt-3 text-muted">
            {post.author.name}, {formatDate(post.createdAt)}
          </p>
          <p className="mt-8 max-w-[65ch] text-lg leading-relaxed break-words whitespace-pre-wrap">
            {post.content}
          </p>
        </div>
      </article>
    </AppShell>
  );
}
