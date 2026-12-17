import { notFound } from "next/navigation";
import AppShell from "@/components/app-shell.js";
import CategoryFilter from "@/components/category-filter.js";
import NewPostAction from "@/components/new-post-action.js";
import PostFeed from "@/components/post-feed.js";
import SearchForm from "@/components/search-form.js";
import { branchInfo, descendants } from "@/lib/branches.js";
import { getContainer } from "@/server/container.js";
import { getCurrentUser } from "@/server/http/current-user.js";
import { presentPosts } from "@/server/http/presenters.js";

export async function generateMetadata({ params }) {
  return { title: branchInfo((await params).branch).label };
}

export default async function BranchPage({ params, searchParams }) {
  const { branch: name } = await params;
  const query = await searchParams;
  const { posts, directory } = getContainer();

  const branch = posts
    .categories()
    .find((candidate) => candidate.name === name);
  if (!branch) notFound();

  const category =
    descendants(branch).find(({ path }) => path === query.category)?.path ??
    name;
  const text = typeof query.q === "string" ? query.q.trim() : "";

  const user = await getCurrentUser();
  const page = await posts.search({ category, text });
  const { label, description } = branchInfo(name);

  return (
    <AppShell>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight">{label}</h1>
          <p className="mt-2 text-lg text-muted">{description}</p>
        </div>
        <NewPostAction signedIn={Boolean(user)} branch={name} />
      </div>
      <div className="mb-6 grid gap-4 text-black">
        <SearchForm key={text} branch={name} category={category} text={text} />
        <CategoryFilter branch={branch} category={category} text={text} />
      </div>
      {page.posts.length > 0 ? (
        <PostFeed
          key={`${category}?${text}`} // νέο φίλτρο = νέα λίστα από την αρχή
          initialPosts={await presentPosts(page.posts, directory)}
          initialNextBefore={page.nextBefore}
          category={category}
          text={text}
        />
      ) : (
        <p className="rounded-lg bg-white px-5 py-10 text-lg text-gray-500">
          {text
            ? `Κανένα post δεν ταιριάζει με «${text}». Δοκίμασε άλλη λέξη ή άλλη κατηγορία.`
            : "Δεν υπάρχουν posts ακόμη σε αυτή την κατηγορία."}
        </p>
      )}
    </AppShell>
  );
}
