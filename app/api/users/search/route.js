import { NextResponse } from "next/server";
import { handleSignedIn } from "@/server/http/handle.js";

export const GET = handleSignedIn(async ({ request, userId, container }) => {
  const text = request.nextUrl.searchParams.get("q") ?? "";
  const users = await container.directory.search(text, userId);
  return NextResponse.json(users.map(({ id, name }) => ({ id, name })));
});
