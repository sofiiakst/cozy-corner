import { NextResponse } from 'next/server';
import { handleSignedIn, toId } from '@/server/http/handle.js';
import { presentConversations } from '@/server/http/presenters.js';

export const GET = handleSignedIn(async ({ params, userId, container }) => {
  const conversation = await container.conversations.get(userId, toId(params.id));
  const [body] = await presentConversations([conversation], userId, container.directory);
  return NextResponse.json(body);
});
