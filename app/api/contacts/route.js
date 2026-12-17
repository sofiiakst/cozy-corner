import { NextResponse } from 'next/server';
import { handleSignedIn, readText } from '@/server/http/handle.js';
import { presentContacts } from '@/server/http/presenters.js';

export const GET = handleSignedIn(async ({ userId, container }) => {
  const contacts = await container.contacts.listFor(userId);
  return NextResponse.json(await presentContacts(contacts, userId, container.directory));
});

export const POST = handleSignedIn(async ({ request, userId, container }) => {
  const { userId: recipientId } = await readText(request, 'userId');
  const contact = await container.contacts.request(userId, recipientId);
  const [body] = await presentContacts([contact], userId, container.directory);
  return NextResponse.json(body, { status: 201 });
});
