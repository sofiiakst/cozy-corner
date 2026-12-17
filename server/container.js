import { ConvexHttpClient } from 'convex/browser';
import { defaultTree } from './domain/category.js';
import { GitHubAdapter } from './identity/github-adapter.js';
import { GoogleAdapter } from './identity/google-adapter.js';
import { ConvexInbox } from './notifications/convex-inbox.js';
import { Inbox } from './notifications/inbox.js';
import { LiveStreams } from './notifications/live-streams.js';
import { NotificationCenter } from './notifications/notification-center.js';
import {
  MemoryContactRepository,
  MemoryConversationRepository,
  MemoryPostRepository,
  MemoryUserRepository,
} from './repositories/memory.js';
import { ConvexPostRepository, ConvexUserRepository } from './repositories/convex.js';
import { PasswordHasher } from './security/password-hasher.js';
import { AuthService } from './services/auth-service.js';
import { ContactService } from './services/contact-service.js';
import { ConversationService } from './services/conversation-service.js';
import { ExternalAuthService } from './services/external-auth-service.js';
import { PostService } from './services/post-service.js';
import { UserDirectory } from './services/user-directory.js';
import { defaultSettings } from './settings.js';

/**
 * Πού αποθηκεύονται τα δεδομένα. Με NEXT_PUBLIC_CONVEX_URL και CONVEX_SERVER_KEY οι
 * χρήστες, posts και ειδοποιήσεις πάνε στο Convex· χωρίς αυτά (π.χ. στους ελέγχους) όλα
 * μένουν στη μνήμη. Οι υπηρεσίες δεν καταλαβαίνουν τη διαφορά: ίδιες διεπαφές.
 * Οι επαφές και οι συνομιλίες είναι ακόμη στη μνήμη.
 */
function buildStorage(env, isOnline, makeClient) {
  const memory = {
    users: new MemoryUserRepository(),
    posts: new MemoryPostRepository(),
    contacts: new MemoryContactRepository(),
    conversations: new MemoryConversationRepository(),
  };
  const url = env.NEXT_PUBLIC_CONVEX_URL;
  const serverKey = env.CONVEX_SERVER_KEY;
  if (!url || !serverKey) return { ...memory, inbox: new Inbox({ isOnline }) };

  const client = makeClient(url);
  return {
    ...memory,
    users: new ConvexUserRepository({ client, serverKey }),
    posts: new ConvexPostRepository({ client, serverKey }),
    inbox: new ConvexInbox({ client, serverKey, isOnline }),
  };
}

/** Το κλειδί είναι το όνομα του παρόχου στο Auth.js. Νέος πάροχος = μία γραμμή εδώ. */
const buildProviders = () =>
  new Map([
    ['google', new GoogleAdapter()],
    ['github', new GitHubAdapter()],
  ]);

/**
 * Composition root: το μόνο σημείο που γνωρίζει συγκεκριμένες κλάσεις και τις
 * συνδέει μεταξύ τους (Dependency Injection).
 */
/** makeClient: μόνο για ελέγχους, δίνει άλλον client αντί για τον ConvexHttpClient. */
export function buildContainer(settings, env = process.env, makeClient = (url) => new ConvexHttpClient(url)) {
  const streams = new LiveStreams();
  const { users, posts, contacts, conversations, inbox } = buildStorage(
    env,
    (userId) => streams.isOnline(userId),
    makeClient,
  );

  const center = new NotificationCenter();
  center.attach(inbox); // νέος παρατηρητής = μία γραμμή εδώ
  center.attach(streams);

  const directory = new UserDirectory({ users });
  const postService = new PostService({
    posts,
    tree: defaultTree(),
    pageSize: settings.postsPerPage,
    homePosts: settings.homePosts,
  });
  const contactService = new ContactService({ contacts, conversations, directory, center });

  return Object.freeze({
    settings,
    directory,
    auth: new AuthService({ users, hasher: new PasswordHasher() }),
    externalAuth: new ExternalAuthService({ users, providers: buildProviders() }),
    posts: postService,
    contacts: contactService,
    conversations: new ConversationService({
      conversations,
      posts: postService,
      contacts: contactService,
      directory,
      center,
    }),
    inbox,
    streams,
  });
}

/**
 * Το Next.js μπορεί να φορτώσει το ίδιο αρχείο πολλές φορές (ένα αντίγραφο ανά
 * route, ή σε κάθε αλλαγή στο dev). Κρατάμε το container στο globalThis, αλλιώς
 * η ροή SSE και η αποστολή μηνύματος θα είχαν διαφορετικό NotificationCenter.
 */
const KEY = Symbol.for('collab.container');

export function getContainer() {
  globalThis[KEY] ??= buildContainer(defaultSettings);
  return globalThis[KEY];
}

/** Μόνο για ελέγχους. */
export function setContainer(container) {
  globalThis[KEY] = container;
}
