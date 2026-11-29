"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type {
  ApiResult,
  PageDto,
  PostDto,
} from "@/components/application-api/dto";

const button =
  "min-h-11 cursor-pointer rounded-lg border border-line px-4 py-2 font-semibold hover:border-accent focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-accent disabled:cursor-wait disabled:opacity-60";
const field =
  "mt-2 block min-h-11 w-full rounded-lg border border-line bg-white px-3 py-2 focus-visible:outline-3 focus-visible:outline-accent";

class FeedError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}
async function request<T>(path: string, body?: unknown): Promise<T> {
  const response = await fetch(path, {
    method: body === undefined ? "GET" : "POST",
    credentials: "same-origin",
    cache: "no-store",
    ...(body === undefined
      ? {}
      : {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }),
  });
  if (response.status === 401) {
    window.location.replace("/login");
    throw new FeedError("AUTHENTICATION_ERROR");
  }
  const result = (await response.json()) as ApiResult<T>;
  if (!response.ok || !result.data)
    throw new FeedError(result.error?.code ?? "UNKNOWN");
  return result.data;
}

function Publication({ post }: { post: PostDto }) {
  const [imageFailed, setImageFailed] = useState(false);
  return (
    <article
      className="border-b border-line py-7 [overflow-wrap:anywhere]"
      aria-label={`Post by @${post.author.username}`}
    >
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <div className="min-w-0">
          <p className="font-bold">{post.author.displayName}</p>
          <p className="text-sm text-muted">@{post.author.username}</p>
        </div>
        <time dateTime={post.createdAt} className="text-sm text-muted">
          {new Date(post.createdAt).toLocaleString(undefined, {
            dateStyle: "medium",
            timeStyle: "short",
          })}
        </time>
      </header>
      {post.text && (
        <p className="mt-4 whitespace-pre-wrap leading-relaxed">{post.text}</p>
      )}
      {post.kind === "IMAGE" && post.url && (
        <div className="mt-4">
          {!imageFailed ? (
            // Browser loads the reference directly; no server proxy or upload service.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={post.url}
              alt={post.text || "Image shared by a friend"}
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImageFailed(true)}
              className="max-h-96 max-w-full rounded-lg object-contain"
            />
          ) : (
            <p className="text-sm text-muted">
              This image could not be loaded.
            </p>
          )}
          <a
            href={post.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-flex min-h-11 items-center font-semibold text-accent"
          >
            Open image
          </a>
        </div>
      )}
      {post.kind === "LINK" && post.url && (
        <a
          href={post.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex min-h-11 items-center font-semibold text-accent underline underline-offset-4"
        >
          {post.url}
        </a>
      )}
    </article>
  );
}

export function FeedPanel() {
  const [posts, setPosts] = useState<readonly PostDto[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(true);
  const [kind, setKind] = useState<"TEXT" | "IMAGE" | "LINK">("TEXT");
  const [text, setText] = useState("");
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const alert = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (error) alert.current?.focus();
  }, [error]);
  useEffect(() => {
    let active = true;
    request<PageDto<PostDto>>("/api/feed")
      .then((page) => {
        if (active) {
          setPosts(page.items);
          setCursor(page.nextCursor);
          setLoaded(true);
        }
      })
      .catch(() => {
        if (active)
          setError(
            "Your feed could not be loaded. Choose Refresh feed to try again.",
          );
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function load(more = false) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const page = await request<PageDto<PostDto>>(
        `/api/feed${more && cursor ? `?cursor=${encodeURIComponent(cursor)}` : ""}`,
      );
      setPosts((previous) =>
        more
          ? [
              ...previous,
              ...page.items.filter(
                (post) => !previous.some((old) => old.id === post.id),
              ),
            ]
          : page.items,
      );
      setCursor(page.nextCursor);
      setLoaded(true);
      setMessage(more ? "More updates loaded." : "Your feed is up to date.");
    } catch (cause) {
      if (cause instanceof FeedError && cause.code === "VALIDATION_ERROR") {
        setPosts([]);
        setCursor(null);
        setLoaded(false);
        setError(
          "Your connections or feed have changed. Choose Refresh feed to start again.",
        );
      } else
        setError(
          "Your feed could not be loaded. Choose Refresh feed to try again.",
        );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-10">
      <noscript>
        <p>Enable JavaScript to publish and load your friends’ updates.</p>
      </noscript>
      {error && (
        <p
          id="feed-error"
          ref={alert}
          role="alert"
          tabIndex={-1}
          className="mb-6 rounded-lg border border-accent p-4 text-accent"
        >
          {error}
        </p>
      )}
      <p
        role="status"
        className="mb-4 min-h-6 text-sm text-muted [overflow-wrap:anywhere]"
      >
        {busy ? "Working…" : message}
      </p>
      <section
        aria-labelledby="composer-heading"
        className="rounded-2xl border border-line bg-white p-5 sm:p-7"
      >
        <h2 id="composer-heading" className="text-xl font-bold">
          Share an update
        </h2>
        <p id="post-help" className="mt-2 text-sm leading-relaxed text-muted">
          Up to 500 characters. Your friends see your posts in their feeds.
          Images and links use a web address.
        </p>
        <form
          method="post"
          action="/api/posts"
          className="mt-5 space-y-5"
          aria-busy={busy}
          onSubmit={(event) => {
            event.preventDefault();
            if (busy) return;
            setBusy(true);
            setError("");
            setMessage("");
            void request<PostDto>("/api/posts", {
              kind,
              text: kind === "TEXT" ? text : text || null,
              url: kind === "TEXT" ? null : url,
            })
              .then(() => {
                setText("");
                setUrl("");
                setMessage("Published. Your friends can now see your update.");
              })
              .catch((cause: unknown) =>
                setError(
                  cause instanceof FeedError &&
                    cause.code === "VALIDATION_ERROR"
                    ? "Check your update: text needs 1–500 characters; images and links need an HTTP(S) address without spaces or credentials (up to 2048 characters)."
                    : "Your update could not be published. Please try again.",
                ),
              )
              .finally(() => setBusy(false));
          }}
        >
          <label className="block text-sm font-semibold">
            Post type
            <select
              className={field}
              value={kind}
              disabled={busy}
              onChange={(event) => setKind(event.target.value as typeof kind)}
            >
              <option value="TEXT">Text</option>
              <option value="IMAGE">Image reference</option>
              <option value="LINK">Link</option>
            </select>
          </label>
          <label className="block text-sm font-semibold">
            {kind === "TEXT" ? "Your update" : "Caption (optional)"}
            <textarea
              name="text"
              value={text}
              onChange={(event) => setText(event.target.value)}
              required={kind === "TEXT"}
              maxLength={500}
              rows={4}
              disabled={busy}
              className={`${field} resize-y`}
              aria-describedby="post-help"
            />
          </label>
          {kind !== "TEXT" && (
            <label className="block text-sm font-semibold">
              {kind === "IMAGE" ? "Image URL" : "Link URL"}
              <input
                type="url"
                name="url"
                value={url}
                onChange={(event) => setUrl(event.target.value)}
                required
                maxLength={2048}
                disabled={busy}
                className={field}
                placeholder="https://example.com/"
              />
            </label>
          )}
          <button
            type="submit"
            disabled={busy}
            className={`${button} bg-accent text-white`}
          >
            Publish
          </button>
        </form>
      </section>
      <section
        aria-labelledby="feed-heading"
        className="mt-12"
        aria-busy={busy}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="feed-heading" className="text-2xl font-bold">
            Friends’ updates
          </h2>
          <button
            type="button"
            className={button}
            disabled={busy}
            onClick={() => void load()}
          >
            Refresh feed
          </button>
        </div>
        {loaded && posts.length === 0 && (
          <p className="mt-6 leading-relaxed text-muted">
            No updates from friends yet.{" "}
            <Link
              href="/friends"
              className="font-semibold text-accent underline"
            >
              Find people to add
            </Link>
            , then refresh to catch up.
          </p>
        )}
        <div>
          {posts.map((post) => (
            <Publication key={post.id} post={post} />
          ))}
        </div>
        {cursor && (
          <button
            type="button"
            className={`${button} mt-6`}
            disabled={busy}
            onClick={() => void load(true)}
          >
            Load more
          </button>
        )}
      </section>
    </div>
  );
}
