import { NextResponse } from 'next/server';
import { handle, handleSignedIn, readText } from '@/server/http/handle.js';
import { presentPosts } from '@/server/http/presenters.js';

/** GET /api/posts?category=study&q=άλγεβρα&before=42   ή   ?author=<id χρήστη> (προφίλ) */
export const GET = handle(async ({ request, container }) => {
  const query = request.nextUrl.searchParams;
  const { posts, nextBefore } = await container.posts.search({
    category: query.get('category') ?? '',
    text: query.get('q') ?? '',
    authorId: query.get('author') || undefined,
    beforeId: query.get('before') ?? undefined, // αδιαφανές id του τελευταίου post της σελίδας
  });
  return NextResponse.json({ posts: await presentPosts(posts, container.directory), nextBefore });
});

export const POST = handleSignedIn(async ({ request, userId, container }) => {
  const { category, title, content } = await readText(request, 'category', 'title', 'content');
  const post = await container.posts.create({ authorId: userId, category, title, content });
  const [body] = await presentPosts([post], container.directory);
  return NextResponse.json(body, {
    status: 201,
    headers: { Location: `/api/posts/${post.id}` },
  });
});
