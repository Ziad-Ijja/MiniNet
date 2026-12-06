"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AutoTextarea } from "./auto-textarea";
import { Avatar } from "./avatar";
import {
  AlertIcon,
  ImageIcon,
  LinkIcon,
  RefreshIcon,
  TextIcon,
  UserPlusIcon,
} from "./icons";
import { fullDate, relativeTime, ui } from "../styles";
import type {
  ApiResult,
  PageDto,
  PostDto,
} from "@/components/application-api/dto";

interface Viewer {
  readonly displayName: string;
  readonly username: string;
}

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

function hostname(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function Publication({ post, own }: { post: PostDto; own: boolean }) {
  const [imageFailed, setImageFailed] = useState(false);
  return (
    <article
      className={`${ui.card} p-5 [overflow-wrap:anywhere] transition-shadow duration-200 hover:shadow-md sm:p-6`}
      aria-label={`Post by @${post.author.username}`}
    >
      <header className="flex items-center gap-3">
        <Avatar
          displayName={post.author.displayName}
          username={post.author.username}
        />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-2 leading-tight">
            <span className="font-bold text-ink">
              {post.author.displayName}
            </span>
            {own && (
              <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-semibold text-accent">
                You
              </span>
            )}
          </p>
          <p className="mt-0.5 text-sm text-muted">
            @{post.author.username}
            <span aria-hidden="true"> · </span>
            <time dateTime={post.createdAt} title={fullDate(post.createdAt)}>
              {relativeTime(post.createdAt)}
            </time>
          </p>
        </div>
      </header>
      {post.text && (
        <p className="mt-4 text-[15px] leading-relaxed whitespace-pre-wrap text-ink">
          {post.text}
        </p>
      )}
      {post.kind === "IMAGE" && post.url && (
        <div className="mt-4">
          {!imageFailed ? (
            // Browser loads the reference directly; no server proxy or upload service.
            <a
              href={post.url}
              target="_blank"
              rel="noopener noreferrer"
              className="block overflow-hidden rounded-xl border border-line bg-canvas"
            >
              <img
                src={post.url}
                alt={post.text || "Image shared by a friend"}
                loading="lazy"
                referrerPolicy="no-referrer"
                onError={() => setImageFailed(true)}
                className="max-h-80 w-full object-contain transition-transform duration-300 hover:scale-[1.01] sm:max-h-[30rem]"
              />
              <span className="sr-only">Open image in a new tab</span>
            </a>
          ) : (
            <p className="flex items-center gap-2 rounded-xl border border-dashed border-line p-4 text-sm text-muted">
              <ImageIcon className="size-4" />
              This image could not be loaded.
              <a
                href={post.url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-accent underline underline-offset-4"
              >
                Open image
              </a>
            </p>
          )}
        </div>
      )}
      {post.kind === "LINK" && post.url && (
        <a
          href={post.url}
          target="_blank"
          rel="noopener noreferrer"
          className="group mt-4 flex min-h-11 items-center gap-3 rounded-xl border border-line bg-canvas p-3 transition-colors duration-200 hover:border-accent/40 hover:bg-accent-soft"
        >
          <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg bg-surface text-accent shadow-sm">
            <LinkIcon />
          </span>
          <span className="min-w-0">
            <span className="block font-semibold text-ink group-hover:text-accent">
              {hostname(post.url)}
            </span>
            <span className="block truncate text-sm text-muted">
              {post.url}
            </span>
          </span>
        </a>
      )}
    </article>
  );
}

function PostSkeleton() {
  return (
    <div aria-hidden="true" className={`${ui.card} p-6`}>
      <div className="flex items-center gap-3">
        <div className={`size-11 rounded-full ${ui.skeleton}`} />
        <div className="space-y-2">
          <div className={`h-3 w-32 ${ui.skeleton}`} />
          <div className={`h-3 w-20 ${ui.skeleton}`} />
        </div>
      </div>
      <div className="mt-5 space-y-2">
        <div className={`h-3 w-full ${ui.skeleton}`} />
        <div className={`h-3 w-4/5 ${ui.skeleton}`} />
      </div>
    </div>
  );
}

const kinds = [
  { value: "TEXT", label: "Text", Icon: TextIcon },
  { value: "IMAGE", label: "Image", Icon: ImageIcon },
  { value: "LINK", label: "Link", Icon: LinkIcon },
] as const;

export function FeedPanel({ viewer }: { viewer?: Viewer }) {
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
            "Your feed could not be loaded. Choose Refresh to try again.",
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
      setMessage(more ? "More posts loaded." : "Your feed is up to date.");
    } catch (cause) {
      if (cause instanceof FeedError && cause.code === "VALIDATION_ERROR") {
        setPosts([]);
        setCursor(null);
        setLoaded(false);
        setError(
          "Your connections or feed have changed. Choose Refresh to start again.",
        );
      } else
        setError("Your feed could not be loaded. Choose Refresh to try again.");
    } finally {
      setBusy(false);
    }
  }

  const firstName = viewer?.displayName.trim().split(/\s+/)[0];
  const remaining = 500 - text.length;

  return (
    <div className="space-y-6">
      <noscript>
        <p>Enable JavaScript to publish and load your friends’ updates.</p>
      </noscript>
      {error && (
        <p
          id="feed-error"
          ref={alert}
          role="alert"
          tabIndex={-1}
          className={ui.alert}
        >
          <AlertIcon className="mt-0.5 size-4" />
          {error}
        </p>
      )}

      <section aria-labelledby="composer-heading" className={`${ui.card} p-4 sm:p-5`}>
        <h2 id="composer-heading" className="sr-only">
          Create a post
        </h2>
        <form
          method="post"
          action="/api/posts"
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
              .then((created) => {
                // Own posts are part of the feed: show the new post first.
                setPosts((previous) => [
                  created,
                  ...previous.filter((post) => post.id !== created.id),
                ]);
                setLoaded(true);
                setText("");
                setUrl("");
                setMessage("Published. Your friends can now see your update.");
              })
              .catch((cause: unknown) =>
                setError(
                  cause instanceof FeedError &&
                    cause.code === "VALIDATION_ERROR"
                    ? "Check your post: text needs 1–500 characters; images and links need an HTTP(S) address without spaces or credentials (up to 2048 characters)."
                    : "Your post could not be published. Please try again.",
                ),
              )
              .finally(() => setBusy(false));
          }}
        >
          <div className="flex gap-3">
            {viewer && (
              <Avatar
                displayName={viewer.displayName}
                username={viewer.username}
                className="hidden sm:inline-flex"
              />
            )}
            <div className="min-w-0 flex-1 space-y-3">
              <label htmlFor="post-text" className="sr-only">
                {kind === "TEXT" ? "Your post" : "Caption (optional)"}
              </label>
              <AutoTextarea
                id="post-text"
                name="text"
                value={text}
                onChange={(event) => setText(event.target.value)}
                required={kind === "TEXT"}
                maxLength={500}
                rows={kind === "TEXT" ? 2 : 1}
                maxHeight={320}
                disabled={busy}
                aria-describedby="post-help"
                placeholder={
                  kind === "TEXT"
                    ? `What’s on your mind${firstName ? `, ${firstName}` : ""}?`
                    : "Add a caption (optional)"
                }
                className="block w-full resize-none rounded-xl border-0 bg-canvas px-4 py-3 text-[15px] text-ink placeholder:text-subtle focus:ring-4 focus:ring-accent/15 focus:outline-none disabled:opacity-60"
              />
              {kind !== "TEXT" && (
                <div>
                  <label htmlFor="post-url" className={ui.label}>
                    {kind === "IMAGE" ? "Image address" : "Link address"}
                  </label>
                  <input
                    id="post-url"
                    type="url"
                    name="url"
                    value={url}
                    onChange={(event) => setUrl(event.target.value)}
                    required
                    maxLength={2048}
                    disabled={busy}
                    className={`${ui.field} mt-1.5`}
                    placeholder="https://"
                  />
                </div>
              )}
            </div>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
            <fieldset className="flex items-center gap-1">
              <legend className="sr-only">Post type</legend>
              {kinds.map(({ value, label, Icon }) => (
                <label
                  key={value}
                  className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-muted transition-colors duration-200 hover:bg-canvas has-[:checked]:bg-accent-soft has-[:checked]:text-accent has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-accent"
                >
                  <input
                    type="radio"
                    name="kind"
                    value={value}
                    checked={kind === value}
                    disabled={busy}
                    onChange={() => setKind(value)}
                    className="sr-only"
                  />
                  <Icon className="size-[18px]" />
                  {label}
                </label>
              ))}
            </fieldset>
            <div className="flex items-center gap-3">
              <span
                id="post-help"
                className={`text-xs tabular-nums ${remaining < 50 ? "font-semibold text-danger" : "text-subtle"}`}
              >
                <span className="sr-only">Characters remaining: </span>
                {remaining}
              </span>
              <button type="submit" disabled={busy} className={ui.primary}>
                Post
              </button>
            </div>
          </div>
        </form>
      </section>

      <section aria-labelledby="feed-heading" aria-busy={busy}>
        <div className="flex items-center justify-between gap-3">
          <h2 id="feed-heading" className="text-lg font-bold">
            Latest posts
          </h2>
          <button
            type="button"
            className={ui.ghost}
            disabled={busy}
            onClick={() => void load()}
          >
            <RefreshIcon className={`size-4 ${busy ? "motion-safe:animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
        <p role="status" className={`${ui.status} mb-2`}>
          {busy ? "Loading…" : message}
        </p>
        <div className="space-y-4">
          {!loaded && busy && (
            <>
              <PostSkeleton />
              <PostSkeleton />
            </>
          )}
          {loaded && posts.length === 0 && (
            <div className={`${ui.card} px-6 py-12 text-center`}>
              <span className="mx-auto inline-flex size-14 items-center justify-center rounded-2xl bg-accent-soft text-accent">
                <UserPlusIcon className="size-7" />
              </span>
              <p className="mt-4 text-lg font-bold">Your feed is quiet</p>
              <p className="mx-auto mt-1 max-w-sm text-sm text-muted">
                Share your first post above, or add friends to see what they
                are up to.
              </p>
              <Link href="/friends" className={`${ui.primary} mt-6`}>
                Find people to add
              </Link>
            </div>
          )}
          {posts.map((post) => (
            <Publication
              key={post.id}
              post={post}
              own={post.author.username === viewer?.username}
            />
          ))}
        </div>
        {cursor && (
          <button
            type="button"
            className={`${ui.secondary} mt-6 w-full`}
            disabled={busy}
            onClick={() => void load(true)}
          >
            Load more posts
          </button>
        )}
        {loaded && posts.length > 0 && !cursor && (
          <p className="mt-8 text-center text-sm text-subtle">
            You’re all caught up.
          </p>
        )}
      </section>
    </div>
  );
}
