"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import Avatar from "./avatar.js";

const DELAY_MS = 200;

export default function UserSearch() {
  const router = useRouter();
  const listId = useId();
  const box = useRef(null);
  const [text, setText] = useState("");
  const [results, setResults] = useState([]);
  const [status, setStatus] = useState("idle");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);

  useEffect(() => {
    const query = text.trim();
    if (!query) {
      setResults([]);
      setStatus("idle");
      return undefined;
    }
    setStatus("loading");
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(
          `/api/users/search?q=${encodeURIComponent(query)}`,
          {
            signal: controller.signal,
          }
        );
        if (!response.ok) throw new Error(String(response.status));
        setResults(await response.json());
        setActive(-1);
        setStatus("done");
      } catch (error) {
        if (error.name !== "AbortError") setStatus("error");
      }
    }, DELAY_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [text]);

  useEffect(() => {
    const closeOutside = (event) =>
      !box.current?.contains(event.target) && setOpen(false);
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, []);

  const go = (user) => {
    setOpen(false);
    setText("");
    router.push(`/users/${user.id}`);
  };

  const onKeyDown = (event) => {
    if (event.key === "Escape") {
      setOpen(false);
    } else if (event.key === "ArrowDown" && results.length > 0) {
      event.preventDefault();
      setOpen(true);
      setActive((index) => (index + 1) % results.length);
    } else if (event.key === "ArrowUp" && results.length > 0) {
      event.preventDefault();
      setActive((index) => (index <= 0 ? results.length - 1 : index - 1));
    } else if (event.key === "Enter" && results.length > 0) {
      event.preventDefault();
      go(results[Math.max(active, 0)]);
    }
  };

  const showPanel = open && status !== "idle";
  const optionId = (index) => `${listId}-${index}`;

  return (
    <div ref={box} className="relative w-full max-w-sm">
      <label htmlFor={`${listId}-input`} className="sr-only">
        Αναζήτηση χρηστών
      </label>
      <input
        id={`${listId}-input`}
        type="search"
        role="combobox"
        autoComplete="off"
        aria-autocomplete="list"
        aria-expanded={showPanel}
        aria-controls={listId}
        aria-activedescendant={active >= 0 ? optionId(active) : undefined}
        placeholder="Αναζήτηση χρηστών"
        value={text}
        onChange={(event) => {
          setText(event.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        className="min-h-11 w-full rounded-md border border-white/30 bg-white/10 px-3 text-base text-white placeholder:text-white/70 focus-visible:bg-white focus-visible:text-ink focus-visible:outline-white focus-visible:placeholder:text-muted"
      />
      {showPanel && (
        <div className="absolute top-full right-0 left-0 z-30 mt-2 overflow-hidden rounded-lg bg-white text-ink shadow-lg ring-1 ring-line sm:min-w-80">
          <ul id={listId} role="listbox" aria-label="Χρήστες">
            {results.map((user, index) => (
              <li
                key={user.id}
                id={optionId(index)}
                role="option"
                aria-selected={index === active}
                onPointerDown={(event) => event.preventDefault()} // να μη χαθεί η εστίαση πριν το κλικ
                onClick={() => go(user)}
                onPointerMove={() => setActive(index)}
                className={`flex cursor-pointer items-center gap-3 px-4 py-2.5 ${index === active ? "bg-paper" : ""}`}
              >
                <Avatar id={user.id} name={user.name} />
                <span className="truncate font-semibold">{user.name}</span>
              </li>
            ))}
          </ul>
          <p
            role="status"
            className={
              results.length > 0 || status === "done"
                ? "sr-only"
                : "px-4 py-3 text-muted"
            }
          >
            {status === "loading" && "Αναζήτηση…"}
            {status === "error" && "Η αναζήτηση απέτυχε. Δοκίμασε ξανά."}
            {status === "done" && `${results.length} αποτελέσματα`}
          </p>
          {status === "done" && results.length === 0 && (
            <p className="px-4 py-3 text-muted">
              Κανένας χρήστης με αυτό το όνομα.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
