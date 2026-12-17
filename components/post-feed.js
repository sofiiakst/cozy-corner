"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getJson } from "@/lib/api.js";
import { secondaryButton } from "@/lib/styles.js";
import PostList from "./post-list.js";

export default function PostFeed({
  initialPosts,
  initialNextBefore,
  category = "",
  text = "",
  author,
}) {
  const [posts, setPosts] = useState(initialPosts);
  const [nextBefore, setNextBefore] = useState(initialNextBefore);
  const [error, setError] = useState(null);
  const loading = useRef(false);
  const end = useRef(null);

  const loadOlder = useCallback(async () => {
    if (loading.current || nextBefore === null) return;
    loading.current = true;
    setError(null);
    try {
      const query = new URLSearchParams({
        category,
        q: text,
        before: nextBefore,
      });
      if (author) query.set("author", author);
      const page = await getJson(`/api/posts?${query}`);
      setPosts((current) => [...current, ...page.posts]);
      setNextBefore(page.nextBefore);
    } catch (failure) {
      setError(failure.message);
    } finally {
      loading.current = false;
    }
  }, [category, text, author, nextBefore]);

  useEffect(() => {
    if (nextBefore === null || error) return undefined; // μετά από σφάλμα, μόνο με το κουμπί
    const observer = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && loadOlder(),
      {
        rootMargin: "300px",
      }
    );
    observer.observe(end.current);
    return () => observer.disconnect();
  }, [nextBefore, error, loadOlder]);

  return (
    <>
      <div className="overflow-hidden rounded-lg bg-white">
        <PostList posts={posts} />
      </div>
      <div ref={end} role="status" className="py-6 text-center text-muted">
        {error && (
          <>
            <p className="mb-3 text-danger">{error}</p>
            <button
              type="button"
              onClick={loadOlder}
              className={`${secondaryButton} cursor-pointer`}
            >
              Φόρτωση παλαιότερων
            </button>
          </>
        )}
        {!error && nextBefore !== null && "Φόρτωση παλαιότερων posts…"}
        {!error &&
          nextBefore === null &&
          posts.length > initialPosts.length &&
          "Έφτασες στο τέλος."}
      </div>
    </>
  );
}
