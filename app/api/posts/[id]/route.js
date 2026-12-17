import { NextResponse } from 'next/server';
import { handle } from '@/server/http/handle.js';
import { presentPosts } from '@/server/http/presenters.js';

export const GET = handle(async ({ params, container }) => {
  const post = await container.posts.get(params.id);
  const [body] = await presentPosts([post], container.directory);
  return NextResponse.json(body);
});
