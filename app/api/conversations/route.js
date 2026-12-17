import { NextResponse } from 'next/server';
import { handleSignedIn } from '@/server/http/handle.js';
import { presentConversations } from '@/server/http/presenters.js';

export const GET = handleSignedIn(async ({ userId, container }) => {
  const conversations = await container.conversations.listFor(userId);
  return NextResponse.json(await presentConversations(conversations, userId, container.directory));
});
