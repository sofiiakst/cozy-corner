import { NextResponse } from "next/server";
import { handleSignedIn, readText } from "@/server/http/handle.js";
import { presentMessage } from "@/server/http/presenters.js";

export const POST = handleSignedIn(
  async ({ request, params, userId, container }) => {
    const { text } = await readText(request, "text");
    const conversation = await container.conversations.startWith(
      userId,
      params.id,
      text
    );
    const message = conversation.messages.at(-1);
    return NextResponse.json(
      {
        conversationId: conversation.id,
        message: presentMessage(message, userId),
      },
      { status: 201 }
    );
  }
);
