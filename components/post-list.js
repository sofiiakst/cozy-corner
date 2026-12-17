"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { branchInfo, branchOf, categoryLabel } from "@/lib/branches.js";
import { formatDate } from "@/lib/format.js";
import { primaryButton, secondaryButton } from "@/lib/styles.js";

export default function PostList({ posts }) {
  const [selected, setSelected] = useState(null);
  return (
    <>
      <ul className="divide-y divide-line">
        {posts.map((post) => (
          <li key={post.id}>
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => setSelected(post)}
              className="group block w-full cursor-pointer px-5 py-4 text-left hover:bg-paper focus-visible:-outline-offset-2"
            >
              <span className="line-clamp-2 text-lg leading-snug font-semibold break-words group-hover:underline">
                {post.title}
              </span>
              <span className="mt-1 line-clamp-2 break-words text-muted">
                {post.content}
              </span>
              <span className="mt-2 flex flex-wrap gap-x-4 text-sm">
                <span
                  className={`font-semibold ${branchInfo(branchOf(post.category)).text}`}
                >
                  {categoryLabel(post.category)}
                </span>
                <span className="text-muted">{post.author.name}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {selected && (
        <PostDialog post={selected} onClose={() => setSelected(null)} />
      )}
    </>
  );
}

function PostDialog({ post, onClose }) {
  const dialog = useRef(null);

  useEffect(() => {
    const element = dialog.current;
    element.showModal(); // κρατά την εστίαση μέσα και κλείνει με Esc
    return () => element.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="post-dialog-title"
      onClose={onClose}
      onClick={(event) =>
        event.target === dialog.current && dialog.current.close()
      }
      className="m-auto w-[min(42rem,calc(100vw-2rem))] rounded-lg bg-white p-0 text-ink backdrop:bg-ink/60"
    >
      <div className={`h-2 ${branchInfo(branchOf(post.category)).solid}`} />
      <div className="p-6 sm:p-8">
        <h2
          id="post-dialog-title"
          className="text-2xl leading-tight font-bold break-words"
        >
          {post.title}
        </h2>
        <p className="mt-2 text-muted">
          {post.author.name}, {formatDate(post.createdAt)}
        </p>
        <p className="mt-5 leading-relaxed break-words whitespace-pre-wrap">
          {post.content}
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href={`/posts/${post.id}`} className={primaryButton}>
            Με ενδιαφέρει
          </Link>
          <button
            type="button"
            onClick={() => dialog.current.close()}
            className={`${secondaryButton} cursor-pointer`}
          >
            Κλείσιμο
          </button>
        </div>
      </div>
    </dialog>
  );
}
