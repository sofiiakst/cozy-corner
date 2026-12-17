import { getContainer } from "@/server/container.js";
import { getCurrentUser } from "@/server/http/current-user.js";
import Header from "./header.js";
import Sidebar from "./sidebar.js";

export default async function AppShell({ children }) {
  const user = await getCurrentUser();
  const branches = getContainer()
    .posts.categories()
    .map((branch) => branch.name);
  return (
    <div className="flex min-h-screen flex-col">
      <Header user={user && { id: user.id, name: user.name }} />
      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col md:flex-row">
        <Sidebar branches={branches} signedIn={Boolean(user)} />
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-8 sm:py-10">
          {children}
        </main>
      </div>
    </div>
  );
}
