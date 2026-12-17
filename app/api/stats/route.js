import { NextResponse } from 'next/server';
import { handle } from '@/server/http/handle.js';

export const GET = handle(async ({ container }) =>
  NextResponse.json(await container.posts.stats()),
);
