import { NextResponse } from 'next/server';
import { handleSignedIn } from '@/server/http/handle.js';

/** Οι δύο μετρητές της γραμμής πλοήγησης. */
export const GET = handleSignedIn(async ({ userId, container }) =>
  NextResponse.json({
    unreadConversations: await container.conversations.unreadCount(userId),
    pendingRequests: await container.contacts.pendingCount(userId),
  }),
);
