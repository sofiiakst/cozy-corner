"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { deleteJson, getJson, postJson, putJson } from "@/lib/api.js";
import { formatDate, formatTime } from "@/lib/format.js";
import {
  CONTACT_EVENT,
  COUNTERS_EVENT,
  NOTIFICATION_EVENT,
  emit,
  listen,
} from "@/lib/live-events.js";
import { primaryButton, secondaryButton } from "@/lib/styles.js";

const smallButton =
  "min-h-10 cursor-pointer rounded-md px-4 font-semibold disabled:opacity-60";

const STATUS_AFTER = {
  contact_request: "received",
  contact_accepted: "accepted",
  contact_declined: "none",
};

export default function ProfileChat({
  person,
  viewerId,
  initialConversationId,
  initialStatus,
}) {
  const [conversationId, setConversationId] = useState(initialConversationId);
  const [messages, setMessages] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [loaded, setLoaded] = useState(initialConversationId === null);
  const [status, setStatus] = useState(initialStatus);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const list = useRef(null);
  const keepBottom = useRef(true); // false όταν φορτώνουμε παλαιότερα από πάνω

  const markSeen = useCallback(async (id) => {
    try {
      await postJson(`/api/conversations/${id}/seen`);
      emit(COUNTERS_EVENT);
    } catch {
      // θα σημειωθούν την επόμενη φορά
    }
  }, []);

  const add = useCallback((message) => {
    keepBottom.current = true;
    setMessages((all) =>
      all.some((m) => m.id === message.id) ? all : [...all, message]
    );
  }, []);

  useEffect(() => {
    if (conversationId === null) return;
    let active = true;
    (async () => {
      try {
        const page = await getJson(
          `/api/conversations/${conversationId}/messages`
        );
        if (!active) return;
        keepBottom.current = true;
        setMessages((all) => [
          ...page.messages,
          ...all.filter((m) => !page.messages.some((p) => p.id === m.id)),
        ]);
        setHasMore(page.hasMore);
        setLoaded(true);
        markSeen(conversationId);
      } catch (failure) {
        if (active) setError(failure.message);
      }
    })();
    return () => {
      active = false;
    };
  }, [conversationId, markSeen]);

  useEffect(
    () =>
      listen(NOTIFICATION_EVENT, (notification) => {
        if (notification.fromId !== person.id) return;
        if (notification.kind in STATUS_AFTER) {
          setStatus(STATUS_AFTER[notification.kind]);
          return;
        }
        if (
          notification.kind !== "message" ||
          notification.conversationKind !== "private"
        )
          return;
        if (conversationId === null) {
          setConversationId(notification.conversationId); // το πρώτο του μήνυμα: φορτώνεται όλο
        } else if (notification.conversationId === conversationId) {
          add({
            id: notification.messageId,
            authorId: notification.fromId,
            text: notification.text,
            createdAt: notification.createdAt,
          });
          markSeen(conversationId);
        }
      }),
    [person.id, conversationId, add, markSeen]
  );

  useEffect(
    () =>
      listen(
        CONTACT_EVENT,
        (change) => change.userId === person.id && setStatus(change.status)
      ),
    [person.id]
  );

  useLayoutEffect(() => {
    if (keepBottom.current && list.current)
      list.current.scrollTop = list.current.scrollHeight;
  }, [messages]);

  const loadOlder = async () => {
    try {
      const page = await getJson(
        `/api/conversations/${conversationId}/messages?before=${messages[0].id}`
      );
      const element = list.current;
      const fromBottom = element.scrollHeight - element.scrollTop;
      keepBottom.current = false;
      setMessages((all) => [...page.messages, ...all]);
      setHasMore(page.hasMore);
      requestAnimationFrame(() => {
        element.scrollTop = element.scrollHeight - fromBottom; // μένει στο ίδιο σημείο
      });
    } catch (failure) {
      setError(failure.message);
    }
  };

  const queue = useRef(Promise.resolve());
  const conversationRef = useRef(conversationId);
  conversationRef.current = conversationId;

  const deliver = async (clean) => {
    setSending(true);
    setError(null);
    try {
      if (conversationRef.current === null) {
        const created = await postJson(`/api/users/${person.id}/messages`, {
          text: clean,
        });
        conversationRef.current = created.conversationId;
        add(created.message);
        setConversationId(created.conversationId);
      } else {
        add(
          await postJson(
            `/api/conversations/${conversationRef.current}/messages`,
            { text: clean }
          )
        );
      }
    } catch (failure) {
      setError(failure.message);
      setText((current) => current || clean);
    } finally {
      setSending(false);
    }
  };

  const send = (event) => {
    event?.preventDefault();
    const clean = text.trim();
    if (!clean) return;
    setText("");
    queue.current = queue.current.then(() => deliver(clean));
  };

  const contactAction = async (action, nextStatus) => {
    setBusy(true);
    setError(null);
    try {
      await action();
      setStatus(nextStatus);
      emit(COUNTERS_EVENT);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  };

  const contactUrl = `/api/contacts/${person.id}`;

  return (
    <section
      aria-labelledby="chat-title"
      className="overflow-hidden rounded-lg bg-white"
    >
      <h2
        id="chat-title"
        className="border-b border-line px-5 py-4 text-xl font-bold"
      >
        Συνομιλία
      </h2>

      <div
        ref={list}
        className="h-80 overflow-y-auto px-4 py-4"
        aria-live="polite"
      >
        {hasMore && (
          <div className="mb-3 text-center">
            <button
              type="button"
              onClick={loadOlder}
              className="cursor-pointer text-sm font-semibold text-study underline"
            >
              Παλαιότερα μηνύματα
            </button>
          </div>
        )}
        {!loaded && <p className="text-muted">Φόρτωση…</p>}
        {loaded && messages.length === 0 && (
          <p className="text-muted">
            Δεν έχετε μιλήσει ακόμη. Γράψε το πρώτο μήνυμα.
          </p>
        )}
        <ol className="grid gap-2">
          {messages.map((message, index) => {
            const mine = message.authorId === viewerId;
            const day = formatDate(message.createdAt);
            const newDay =
              index === 0 || formatDate(messages[index - 1].createdAt) !== day;
            return (
              <li key={message.id} className="grid">
                {newDay && (
                  <span className="my-2 text-center text-sm text-muted">
                    {day}
                  </span>
                )}
                <span
                  className={`max-w-[85%] rounded-lg px-3 py-2 break-words whitespace-pre-wrap ${
                    mine
                      ? "justify-self-end bg-ink text-white"
                      : "justify-self-start bg-paper"
                  }`}
                >
                  {message.text}
                  <span
                    className={`mt-0.5 block text-right text-xs ${mine ? "text-white/70" : "text-muted"}`}
                  >
                    {formatTime(message.createdAt)}
                  </span>
                </span>
              </li>
            );
          })}
        </ol>
      </div>

      <form onSubmit={send} className="flex gap-2 border-t border-line p-3">
        <label htmlFor="chat-text" className="sr-only">
          Μήνυμα προς {person.name}
        </label>
        <textarea
          id="chat-text"
          rows={1}
          maxLength={2000}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) send(event); // Shift+Enter: νέα γραμμή
          }}
          placeholder={`Μήνυμα προς ${person.name}`}
          className="min-h-11 min-w-0 flex-1 resize-none rounded-md border border-muted px-3 py-2"
        />
        <button
          type="submit"
          disabled={!text.trim()}
          aria-busy={sending}
          className={`${primaryButton} cursor-pointer`}
        >
          Αποστολή
        </button>
      </form>

      {error && (
        <p role="alert" className="px-5 pb-3 text-danger">
          {error}
        </p>
      )}

      <div className="border-t border-line px-5 py-4" aria-live="polite">
        {status === "none" && (
          <>
            <button
              type="button"
              disabled={busy || conversationId === null}
              onClick={() =>
                contactAction(
                  () => postJson("/api/contacts", { userId: person.id }),
                  "sent"
                )
              }
              className={`${secondaryButton} cursor-pointer disabled:cursor-not-allowed disabled:opacity-50`}
            >
              Αίτημα επαφής
            </button>
            {conversationId === null && (
              <p className="mt-2 text-sm text-muted">
                Το αίτημα επαφής στέλνεται μέσα από συνομιλία: στείλε πρώτα
                μήνυμα.
              </p>
            )}
          </>
        )}
        {status === "sent" && (
          <div className="flex flex-wrap items-center gap-3">
            <span>Το αίτημα επαφής περιμένει απάντηση.</span>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                contactAction(() => deleteJson(contactUrl), "none")
              }
              className={`${smallButton} border border-ink hover:bg-paper`}
            >
              Ακύρωση
            </button>
          </div>
        )}
        {status === "received" && (
          <div className="grid gap-3">
            <span>{person.name} σού έστειλε αίτημα επαφής.</span>
            <span className="flex gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  contactAction(() => putJson(contactUrl), "accepted")
                }
                className={`${smallButton} bg-ink text-white hover:bg-study`}
              >
                Αποδοχή
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  contactAction(() => deleteJson(contactUrl), "none")
                }
                className={`${smallButton} border border-ink hover:bg-paper`}
              >
                Απόρριψη
              </button>
            </span>
          </div>
        )}
        {status === "accepted" && (
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-semibold text-team">Είστε επαφές.</span>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                contactAction(() => deleteJson(contactUrl), "none")
              }
              className={`${smallButton} border border-ink hover:bg-paper`}
            >
              Αφαίρεση επαφής
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
