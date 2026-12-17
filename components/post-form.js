"use client";

import { useState } from "react";
import { postJson } from "@/lib/api.js";
import { branchInfo, categoryLabel, leaves } from "@/lib/branches.js";
import { field, primaryButton } from "@/lib/styles.js";

const lengthOf = (text) => [...text.trim()].length;

export default function PostForm({ branches, initialCategory }) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState(initialCategory);
  const [error, setError] = useState(null);
  const [sending, setSending] = useState(false);

  async function publish(event) {
    event.preventDefault();
    setSending(true);
    setError(null);
    try {
      const post = await postJson("/api/posts", { title, content, category });
      window.location.assign(`/posts/${post.id}`);
    } catch (failure) {
      setError(failure.message);
      setSending(false);
    }
  }

  return (
    <form onSubmit={publish} className="grid max-w-2xl gap-6">
      <div>
        <label htmlFor="category" className="mb-2 block font-semibold">
          Κατηγορία
        </label>
        <select
          id="category"
          required
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          className={field}
        >
          <option value="">Διάλεξε κατηγορία</option>
          {branches.map((branch) => (
            <optgroup key={branch.path} label={branchInfo(branch.name).label}>
              {leaves(branch).map(({ path }) => (
                <option key={path} value={path}>
                  {categoryLabel(path)}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="title" className="mb-2 block font-semibold">
          Τίτλος
        </label>
        <input
          id="title"
          required
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          aria-describedby="title-hint"
          className={field}
        />
        <Hint id="title-hint" length={lengthOf(title)} min={5} max={255} />
      </div>
      <div>
        <label htmlFor="content" className="mb-2 block font-semibold">
          Περιεχόμενο
        </label>
        <textarea
          id="content"
          required
          rows={8}
          value={content}
          onChange={(event) => setContent(event.target.value)}
          aria-describedby="content-hint"
          className={field}
        />
        <Hint
          id="content-hint"
          length={lengthOf(content)}
          min={20}
          max={1000}
        />
      </div>
      {error && (
        <p role="alert" className="font-semibold text-danger">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={sending}
        className={`${primaryButton} cursor-pointer justify-self-start`}
      >
        {sending ? "Δημοσίευση…" : "Δημοσίευση"}
      </button>
    </form>
  );
}

function Hint({ id, length, min, max }) {
  const wrong = length > max || (length > 0 && length < min);
  return (
    <p
      id={id}
      className={`mt-2 text-sm ${wrong ? "font-semibold text-danger" : "text-muted"}`}
    >
      {min} έως {max} χαρακτήρες. Έχεις γράψει {length}.
    </p>
  );
}
