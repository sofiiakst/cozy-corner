import { NextResponse } from 'next/server';
import { handle } from '@/server/http/handle.js';

export const GET = handle(({ container }) => NextResponse.json(container.posts.categories()));
