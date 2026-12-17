/** Πώς φαίνεται κάθε οντότητα σε JSON. Ευθύνη του HTTP, όχι του πεδίου. */

/** Ο ίδιος ο χρήστης. Ποτέ το hash του κωδικού. */
export const presentMe = (user) => ({ id: user.id, name: user.name, email: user.email });

export async function presentPosts(posts, directory) {
  const nameOf = await directory.namesOf(posts.map((post) => post.authorId));
  return posts.map((post) => ({
    id: post.id,
    author: { id: post.authorId, name: nameOf(post.authorId) },
    category: post.category,
    title: post.title,
    content: post.content,
    createdAt: post.createdAt.toISOString(),
  }));
}

export async function presentContacts(contacts, viewerId, directory) {
  const nameOf = await directory.namesOf(contacts.map((contact) => contact.other(viewerId)));
  return contacts.map((contact) => ({
    user: { id: contact.other(viewerId), name: nameOf(contact.other(viewerId)) },
    accepted: contact.accepted,
    requestedByMe: contact.requesterId === viewerId,
  }));
}

export async function presentConversations(conversations, viewerId, directory) {
  const nameOf = await directory.namesOf(conversations.flatMap((c) => c.memberIds));
  return conversations.map((conversation) => ({
    id: conversation.id,
    kind: conversation.kind,
    title: conversation.titleFor(viewerId, nameOf),
    members: conversation.memberIds.map((id) => ({ id, name: nameOf(id) })),
    unseen: conversation.unseenCount(viewerId),
  }));
}

export const presentMessage = (message, viewerId) => ({
  id: message.id,
  authorId: message.authorId,
  text: message.text,
  createdAt: message.createdAt.toISOString(),
  seen: message.isSeenBy(viewerId),
});
