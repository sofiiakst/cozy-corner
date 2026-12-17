import { NextResponse } from 'next/server';
import { handleSignedIn, readText, toId } from '@/server/http/handle.js';
import { presentConversations } from '@/server/http/presenters.js';

/** Προσθήκη επαφής. Το id της απάντησης είναι νέο όταν η αρχική συνομιλία ήταν ιδιωτική. */
export const POST = handleSignedIn(async ({ request, params, userId, container }) => {
  const { contactId } = await readText(request, 'contactId');
  const result = await container.conversations.addMember(userId, toId(params.id), contactId);
  const [body] = await presentConversations([result], userId, container.directory);
  return NextResponse.json(body, { status: 201 });
});
