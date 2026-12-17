import { NextResponse } from 'next/server';
import { handleSignedIn } from '@/server/http/handle.js';
import { presentContacts } from '@/server/http/presenters.js';

/** Αποδοχή αιτήματος. */
export const PUT = handleSignedIn(async ({ params, userId, container }) => {
  const contact = await container.contacts.accept(userId, params.userId);
  const [body] = await presentContacts([contact], userId, container.directory);
  return NextResponse.json(body);
});

/** Απόρριψη, ανάκληση ή αφαίρεση. */
export const DELETE = handleSignedIn(async ({ params, userId, container }) => {
  await container.contacts.remove(userId, params.userId);
  return new NextResponse(null, { status: 204 });
});
