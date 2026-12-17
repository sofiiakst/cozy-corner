import { redirect } from "next/navigation";
import AppShell from "@/components/app-shell.js";
import PostForm from "@/components/post-form.js";
import { leaves } from "@/lib/branches.js";
import { getContainer } from "@/server/container.js";
import { getCurrentUser } from "@/server/http/current-user.js";

export const metadata = { title: "Νέο post" };

export default async function NewPostPage({ searchParams }) {
  if (!(await getCurrentUser())) redirect("/");
  const { branch: name } = await searchParams;
  const branches = getContainer().posts.categories();
  const branch = branches.find((candidate) => candidate.name === name);
  return (
    <AppShell>
      <h1 className="mb-8 text-4xl font-extrabold tracking-tight">Νέο post</h1>
      <PostForm
        branches={branches}
        initialCategory={branch ? leaves(branch)[0].path : ""}
      />
    </AppShell>
  );
}
