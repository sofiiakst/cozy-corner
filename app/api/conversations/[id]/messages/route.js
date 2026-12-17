import { NextResponse } from 'next/server';
import { beforeParam, handleSignedIn, readText, toId } from '@/server/http/handle.js';
import { presentMessage } from '@/server/http/presenters.js';

/** Ιστορικό, από το παλαιότερο στο νεότερο. Για πιο παλιά: ?before=<id πρώτου μηνύματος> */
export const GET = handleSignedIn(async ({ request, params, userId, container }) => {
  const { messages, hasMore } = await container.conversations.history(
    userId,
    toId(params.id),
    beforeParam(request),
  );
  return NextResponse.json({ messages: messages.map((m) => presentMessage(m, userId)), hasMore });
});

export const POST = handleSignedIn(async ({ request, params, userId, container }) => {
  const { text } = await readText(request, 'text');
  const message = await container.conversations.send(userId, toId(params.id), text);
  return NextResponse.json(presentMessage(message, userId), { status: 201 });
});
