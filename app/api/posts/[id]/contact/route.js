import { NextResponse } from 'next/server';
import { handleSignedIn, readText } from '@/server/http/handle.js';
import { presentConversations } from '@/server/http/presenters.js';

/** Πρώτο μήνυμα προς τον συντάκτη του post. */
export const POST = handleSignedIn(async ({ request, params, userId, container }) => {
  const { text } = await readText(request, 'text');
  const conversation = await container.conversations.contactAuthor(userId, params.id, text);
  const [body] = await presentConversations([conversation], userId, container.directory);
  return NextResponse.json(body, { status: 201 });
});
