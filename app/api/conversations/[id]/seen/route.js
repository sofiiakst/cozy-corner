import { NextResponse } from 'next/server';
import { handleSignedIn, toId } from '@/server/http/handle.js';

/** Ο χρήστης άνοιξε τη συνομιλία. */
export const POST = handleSignedIn(async ({ params, userId, container }) => {
  await container.conversations.markSeen(userId, toId(params.id));
  return new NextResponse(null, { status: 204 });
});
