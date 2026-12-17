import { NextResponse } from "next/server";
import { handleSignedIn } from "@/server/http/handle.js";

export const GET = handleSignedIn(async ({ userId, container }) => {
  const items = await container.inbox.take(userId);
  return NextResponse.json(
    items.map(({ kind, data, createdAt }) => ({ kind, ...data, createdAt }))
  );
});
