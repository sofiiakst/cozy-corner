import Link from "next/link";
import { notFound } from "next/navigation";
import AppShell from "@/components/app-shell.js";
import Avatar from "@/components/avatar.js";
import PostFeed from "@/components/post-feed.js";
import ProfileChat from "@/components/profile-chat.js";
import { primaryButton } from "@/lib/styles.js";
import { getContainer } from "@/server/container.js";
import { getCurrentUser } from "@/server/http/current-user.js";
import { presentPosts } from "@/server/http/presenters.js";

async function loadUser(id) {
  const user = await getContainer().directory.find(decodeURIComponent(id));
  if (!user) notFound();
  return user;
}

export async function generateMetadata({ params }) {
  return { title: (await loadUser((await params).id)).name };
}

/** Το προφίλ ενός χρήστη: τα posts του και, για τους άλλους, συνομιλία και αίτημα επαφής. */
export default async function UserPage({ params }) {
  const person = await loadUser((await params).id);
  const { posts, conversations, contacts, directory } = getContainer();
  const viewer = await getCurrentUser();
  const isMe = viewer?.id === person.id;

  const page = await posts.search({ authorId: person.id });
  const conversation = viewer && !isMe ? await conversations.findWith(viewer.id, person.id) : null;
  const status = viewer && !isMe ? await contacts.statusWith(viewer.id, person.id) : "none";

  return (
    <AppShell>
      <div className="mb-8 flex items-center gap-5">
        <Avatar id={person.id} name={person.name} size="lg" />
        <div className="min-w-0">
          <h1 className="text-4xl font-extrabold tracking-tight break-words">{person.name}</h1>
          {isMe && <p className="mt-1 text-muted">Έτσι βλέπουν οι άλλοι το προφίλ σου.</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <section aria-labelledby="posts-title" className="min-w-0">
          <h2 id="posts-title" className="mb-4 text-2xl font-bold">
            Posts
          </h2>
          {page.posts.length > 0 ? (
            <PostFeed
              initialPosts={await presentPosts(page.posts, directory)}
              initialNextBefore={page.nextBefore}
              author={person.id}
            />
          ) : (
            <p className="rounded-lg bg-white px-5 py-10 text-lg">
              {isMe ? "Δεν έχεις δημοσιεύσει ακόμη." : "Δεν έχει δημοσιεύσει ακόμη."}
            </p>
          )}
        </section>

        {!isMe && (
          <aside className="lg:sticky lg:top-6">
            {viewer ? (
              <ProfileChat
                person={{ id: person.id, name: person.name }}
                viewerId={viewer.id}
                initialConversationId={conversation?.id ?? null}
                initialStatus={status}
              />
            ) : (
              <div className="rounded-lg bg-white p-6">
                <p className="mb-4 text-lg">Συνδέσου για να στείλεις μήνυμα στον χρήστη.</p>
                <Link href="/login" className={primaryButton}>
                  Σύνδεση
                </Link>
              </div>
            )}
          </aside>
        )}
      </div>
    </AppShell>
  );
}
