"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { deleteJson, getJson, putJson } from "@/lib/api.js";
import {
  CONTACT_EVENT,
  COUNTERS_EVENT,
  NOTIFICATION_EVENT,
  emit,
  listen,
} from "@/lib/live-events.js";
import Avatar from "./avatar.js";

const KINDS = [
  "message",
  "contact_request",
  "contact_accepted",
  "contact_declined",
];
const TOAST_MS = 7000;

function describe({ kind, fromId, fromName, text, count = 1 }) {
  const href = `/users/${fromId}`;
  switch (kind) {
    case "message":
      return count > 1
        ? { title: `${count} νέα μηνύματα`, body: `από ${fromName}`, href }
        : { title: `Νέο μήνυμα από ${fromName}`, body: text, href };
    case "contact_request":
      return { title: "Νέο αίτημα επαφής", body: `από ${fromName}`, href };
    case "contact_accepted":
      return {
        title: "Το αίτημά σου έγινε δεκτό",
        body: `${fromName} είναι πλέον στις επαφές σου.`,
        href,
      };
    default:
      return {
        title: "Το αίτημά σου απορρίφθηκε",
        body: `από ${fromName}`,
        href,
      };
  }
}

/** Όσα χάθηκαν όσο ο χρήστης έλειπε: τα μηνύματα του ίδιου αποστολέα γίνονται ένα. */
function summarize(missed) {
  const out = [];
  const messagesFrom = new Map();
  for (const item of missed) {
    if (item.kind !== "message") {
      out.push(item);
    } else if (messagesFrom.has(item.fromId)) {
      messagesFrom.get(item.fromId).count++;
    } else {
      const summary = { ...item, count: 1 };
      messagesFrom.set(item.fromId, summary);
      out.push(summary);
    }
  }
  return out;
}

export default function LiveNotifications({ userId }) {
  const [counters, setCounters] = useState({
    unreadConversations: 0,
    pendingRequests: 0,
  });
  const [toasts, setToasts] = useState([]);
  const [version, setVersion] = useState(0); // αλλάζει σε κάθε γεγονός: ανανεώνει τις ανοιχτές λίστες
  const pathname = usePathname();
  const path = useRef(pathname);
  path.current = pathname;

  const refresh = useCallback(async () => {
    try {
      setCounters(await getJson("/api/counters"));
    } catch {
      // οι μετρητές ξαναδιαβάζονται στο επόμενο γεγονός
    }
  }, []);

  const dismiss = useCallback(
    (id) => setToasts((all) => all.filter((toast) => toast.id !== id)),
    []
  );

  const show = useCallback(
    (notification) => {
      const id = `${Date.now()}-${Math.random()}`;
      setToasts((all) => [...all.slice(-2), { id, ...describe(notification) }]);
      setTimeout(() => dismiss(id), TOAST_MS);
    },
    [dismiss]
  );

  useEffect(() => {
    refresh();
    const source = new EventSource("/api/notifications/stream");

    const handlers = KINDS.map((kind) => [
      kind,
      (event) => {
        const notification = { kind, ...JSON.parse(event.data) };
        emit(NOTIFICATION_EVENT, notification);
        // Η συνομιλία με αυτόν τον χρήστη είναι ήδη ανοιχτή: το μήνυμα φαίνεται εκεί.
        const chatOpen =
          kind === "message" &&
          path.current === `/users/${notification.fromId}`;
        if (!chatOpen) show(notification);
        setVersion((value) => value + 1);
        refresh();
      },
    ]);
    for (const [kind, handler] of handlers)
      source.addEventListener(kind, handler);

    // Στην πρώτη σύνδεση και μετά από κάθε επανασύνδεση: ό,τι χάθηκε στο μεταξύ.
    source.onopen = async () => {
      refresh();
      try {
        const missed = await getJson("/api/notifications");
        for (const item of missed) emit(NOTIFICATION_EVENT, item);
        for (const item of summarize(missed)) show(item);
        if (missed.length > 0) setVersion((value) => value + 1);
      } catch {
        // θα ξαναδοκιμάσει στην επόμενη επανασύνδεση
      }
    };

    const stopCounters = listen(COUNTERS_EVENT, refresh);
    return () => {
      source.close();
      stopCounters();
    };
  }, [refresh, show]);

  return (
    <>
      <div className="flex items-center gap-1">
        <Menu
          label="Συνομιλίες"
          countLabel="αδιάβαστες"
          count={counters.unreadConversations}
          icon={<ChatIcon />}
        >
          {(close) => (
            <ConversationList
              userId={userId}
              version={version}
              onPick={close}
            />
          )}
        </Menu>
        <Menu
          label="Αιτήματα επαφής"
          countLabel="εκκρεμή"
          count={counters.pendingRequests}
          icon={<PersonIcon />}
        >
          {(close) => (
            <RequestList version={version} onPick={close} onChange={refresh} />
          )}
        </Menu>
      </div>

      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-4 left-4 z-50 grid w-[min(22rem,calc(100vw-2rem))] gap-2"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="pointer-events-auto flex rounded-lg bg-white text-ink shadow-lg ring-1 ring-line"
          >
            <Link
              href={toast.href}
              onClick={() => dismiss(toast.id)}
              className="min-w-0 flex-1 px-4 py-3"
            >
              <span className="block font-bold">{toast.title}</span>
              {toast.body && (
                <span className="line-clamp-2 break-words text-muted">
                  {toast.body}
                </span>
              )}
            </Link>
            <button
              type="button"
              onClick={() => dismiss(toast.id)}
              aria-label="Κλείσιμο ειδοποίησης"
              className="min-w-11 cursor-pointer rounded-r-lg text-xl text-muted hover:bg-paper"
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </>
  );
}

function Menu({ label, countLabel, count, icon, children }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const closeOutside = (event) =>
      !box.current?.contains(event.target) && setOpen(false);
    const closeOnEscape = (event) => event.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-label={count > 0 ? `${label}, ${count} ${countLabel}` : label}
        title={label}
        onClick={() => setOpen((value) => !value)}
        className="relative flex size-11 cursor-pointer items-center justify-center rounded-md hover:bg-white/10 focus-visible:outline-white"
      >
        {icon}
        {count > 0 && (
          <span className="absolute top-0.5 right-0.5 flex min-w-5 items-center justify-center rounded-full bg-hobby px-1 text-xs leading-5 font-bold text-white ring-2 ring-ink">
            {count > 99 ? "99+" : count}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute top-full right-0 z-40 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-lg bg-white text-ink shadow-lg ring-1 ring-line">
          <h2 className="border-b border-line px-4 py-3 font-bold">{label}</h2>
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

/** Φορτώνει τα δεδομένα μιας λίστας όταν ανοίγει και σε κάθε νέο γεγονός. */
function useList(url, version) {
  const [state, setState] = useState({ items: null, error: null });
  const reload = useCallback(async () => {
    try {
      setState({ items: await getJson(url), error: null });
    } catch (error) {
      setState((current) => ({ ...current, error: error.message }));
    }
  }, [url]);
  useEffect(() => {
    reload();
  }, [reload, version]);
  return [state, reload];
}

function ConversationList({ userId, version, onPick }) {
  const [{ items, error }] = useList("/api/conversations", version);
  if (error) return <p className="px-4 py-4 text-danger">{error}</p>;
  if (!items) return <p className="px-4 py-4 text-muted">Φόρτωση…</p>;
  if (items.length === 0) {
    return (
      <p className="px-4 py-4 text-muted">
        Καμία συνομιλία ακόμη. Βρες άτομα με την αναζήτηση.
      </p>
    );
  }
  return (
    <ul className="max-h-96 divide-y divide-line overflow-y-auto">
      {items.map((conversation) => {
        const other = conversation.members.find(
          (member) => member.id !== userId
        );
        const content = (
          <>
            <Avatar
              id={conversation.kind === "group" ? conversation.id : other?.id}
              name={conversation.title}
              size="sm"
            />
            <span className="min-w-0 flex-1">
              <span
                className={`block truncate ${conversation.unseen > 0 ? "font-bold" : ""}`}
              >
                {conversation.title}
              </span>
              {conversation.kind === "group" && (
                <span className="text-sm text-muted">Ομαδική συνομιλία</span>
              )}
            </span>
            {conversation.unseen > 0 && (
              <span className="rounded-full bg-hobby px-2 text-sm font-bold text-white">
                {conversation.unseen}
              </span>
            )}
          </>
        );
        return (
          <li key={conversation.id}>
            {conversation.kind === "private" && other ? (
              <Link
                href={`/users/${other.id}`}
                onClick={onPick}
                className="flex items-center gap-3 px-4 py-3 hover:bg-paper"
              >
                {content}
              </Link>
            ) : (
              <div className="flex items-center gap-3 px-4 py-3">{content}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function RequestList({ version, onPick, onChange }) {
  const [{ items, error }, reload] = useList("/api/contacts", version);
  const [busy, setBusy] = useState(null);
  const [actionError, setActionError] = useState(null);

  const answer = async (otherId, accept) => {
    setBusy(otherId);
    setActionError(null);
    try {
      await (accept ? putJson : deleteJson)(`/api/contacts/${otherId}`);
      emit(CONTACT_EVENT, {
        userId: otherId,
        status: accept ? "accepted" : "none",
      });
      await reload();
      onChange();
    } catch (failure) {
      setActionError(failure.message);
    } finally {
      setBusy(null);
    }
  };

  if (error) return <p className="px-4 py-4 text-danger">{error}</p>;
  if (!items) return <p className="px-4 py-4 text-muted">Φόρτωση…</p>;
  const pending = items.filter(
    (contact) => !contact.accepted && !contact.requestedByMe
  );
  if (pending.length === 0)
    return <p className="px-4 py-4 text-muted">Κανένα αίτημα σε αναμονή.</p>;
  return (
    <>
      {actionError && (
        <p role="alert" className="px-4 pt-3 text-danger">
          {actionError}
        </p>
      )}
      <ul className="max-h-96 divide-y divide-line overflow-y-auto">
        {pending.map(({ user }) => (
          <li
            key={user.id}
            className="flex flex-wrap items-center gap-3 px-4 py-3"
          >
            <Link
              href={`/users/${user.id}`}
              onClick={onPick}
              className="flex min-w-0 flex-1 items-center gap-3 hover:underline"
            >
              <Avatar id={user.id} name={user.name} size="sm" />
              <span className="truncate font-semibold">{user.name}</span>
            </Link>
            <span className="flex gap-2">
              <button
                type="button"
                disabled={busy === user.id}
                onClick={() => answer(user.id, true)}
                className="min-h-9 cursor-pointer rounded-md bg-ink px-3 text-sm font-semibold text-white hover:bg-study disabled:opacity-60"
              >
                Αποδοχή
              </button>
              <button
                type="button"
                disabled={busy === user.id}
                onClick={() => answer(user.id, false)}
                className="min-h-9 cursor-pointer rounded-md border border-ink px-3 text-sm font-semibold hover:bg-paper disabled:opacity-60"
              >
                Απόρριψη
              </button>
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

function ChatIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-6"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
    >
      <path d="M4 5h16v11H9l-5 4z" />
    </svg>
  );
}

function PersonIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-6"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    >
      <circle cx="10" cy="8" r="4" />
      <path d="M3 20c0-3.5 3-6 7-6s7 2.5 7 6M19 8v6M16 11h6" />
    </svg>
  );
}
