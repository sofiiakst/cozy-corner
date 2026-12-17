import { NextResponse } from 'next/server';
import { handle } from '@/server/http/handle.js';
import { presentPosts } from '@/server/http/presenters.js';

export const GET = handle(async ({ container }) => {
  const sections = await container.posts.home();
  return NextResponse.json(
    await Promise.all(
      sections.map(async ({ branch, posts }) => ({
        branch,
        posts: await presentPosts(posts, container.directory),
      })),
    ),
  );
});
