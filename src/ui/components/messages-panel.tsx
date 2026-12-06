"use client";

import { useEffect, useRef, useState } from "react";
import type {
  ApiResult,
  ConversationDto,
  ConversationSummaryDto,
  MessageDto,
  PageDto,
  PublicUserDto,
} from "@/components/application-api/dto";
import { AutoTextarea } from "./auto-textarea";
import { Avatar } from "./avatar";
import { AlertIcon } from "./icons";
import { relativeTime, ui } from "../styles";

const button = ui.secondary;
const primary = ui.primary;
const field = ui.field;
const iconProps = {
  "aria-hidden": true,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

async function request<T>(path: string, body?: unknown): Promise<T | null> {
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
  if (response.status === 401) window.location.replace("/login");
  const result = (await response.json()) as ApiResult<T>;
  if (!response.ok) throw new Error("Request failed");
  return result.data;
}

function mergeById<T extends { id: string }>(
  previous: readonly T[],
  next: readonly T[],
) {
  return [...previous, ...next.filter((item) => !previous.some((old) => old.id === item.id))];
}

export function MessagesPanel({ ownId }: { ownId: string }) {
  // Inbox (the caller's own conversations, most recent first).
  const [inbox, setInbox] = useState<readonly ConversationSummaryDto[]>([]);
  const [inboxCursor, setInboxCursor] = useState<string | null>(null);
  const [inboxLoaded, setInboxLoaded] = useState(false);
  const [composing, setComposing] = useState(false);
  // New-message search.
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<readonly PublicUserDto[]>([]);
  const [searched, setSearched] = useState(false);
  // Open conversation.
  const [recipient, setRecipient] = useState<PublicUserDto | null>(null);
  const [conversation, setConversation] = useState<ConversationDto | null>(
    null,
  );
  const [messages, setMessages] = useState<readonly MessageDto[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [content, setContent] = useState("");
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const alert = useRef<HTMLParagraphElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (error) alert.current?.focus();
  }, [error]);

  async function loadInbox(more = false) {
    const page = (await request<PageDto<ConversationSummaryDto>>(
      `/api/conversations${more && inboxCursor ? `?cursor=${encodeURIComponent(inboxCursor)}` : ""}`,
    ))!;
    setInbox((previous) => (more ? mergeById(previous, page.items) : page.items));
    setInboxCursor(page.nextCursor);
    setInboxLoaded(true);
  }

  useEffect(() => {
    let active = true;
    request<PageDto<ConversationSummaryDto>>("/api/conversations")
      .then((page) => {
        if (!active || !page) return;
        setInbox(page.items);
        setInboxCursor(page.nextCursor);
        setInboxLoaded(true);
      })
      .catch(() => {
        if (active)
          setError(
            "Your conversations could not be loaded. Choose Refresh to try again.",
          );
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function perform(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    setStatus("");
    try {
      await action();
    } catch {
      setError(
        "Messages could not be updated. Check your connection and try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function open(user: PublicUserDto) {
    setRecipient(user);
    setConversation(null);
    setMessages([]);
    setCursor(null);
    setContent("");
    const resolved = await request<ConversationDto>(
      `/api/conversations?recipientId=${encodeURIComponent(user.id)}`,
    );
    setConversation(resolved);
    if (resolved) {
      const page = (await request<PageDto<MessageDto>>(
        `/api/conversations/${resolved.id}/messages`,
      ))!;
      setMessages(page.items);
      setCursor(page.nextCursor);
    }
    requestAnimationFrame(() => heading.current?.focus());
  }

  function backToInbox() {
    setRecipient(null);
    setComposing(false);
    setSearched(false);
    setQuery("");
    void perform(() => loadInbox());
  }

  const showSearch = composing || (inboxLoaded && inbox.length === 0);

  return (
    <div className="mt-6">
      <noscript>
        <p>Enable JavaScript to see your conversations and exchange messages.</p>
      </noscript>
      {error && (
        <p
          ref={alert}
          id="messages-error"
          role="alert"
          tabIndex={-1}
          className={`${ui.alert} mb-6`}
        >
          <AlertIcon className="mt-0.5 size-4" />
          {error}
        </p>
      )}

      {!recipient ? (
        <>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold">Conversations</h2>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={busy}
                className={`${button} inline-flex items-center gap-2 text-sm`}
                onClick={() =>
                  void perform(async () => {
                    await loadInbox();
                    setStatus("Conversations are up to date.");
                  })
                }
              >
                <svg {...iconProps} className="size-4">
                  <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                  <path d="M3 3v5h5" />
                  <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
                  <path d="M16 16h5v5" />
                </svg>
                <span className="sr-only sm:not-sr-only">Refresh</span>
              </button>
              {inbox.length > 0 && (
                <button
                  type="button"
                  aria-expanded={composing}
                  aria-controls="new-message"
                  className={`${primary} inline-flex items-center gap-2 text-sm`}
                  onClick={() => setComposing((value) => !value)}
                >
                  <svg {...iconProps} className="size-4">
                    <path d="M12 5v14" />
                    <path d="M5 12h14" />
                  </svg>
                  New<span className="hidden sm:inline"> message</span>
                </button>
              )}
            </div>
          </div>
          <p
            role="status"
            className="mt-2 min-h-6 text-sm text-muted [overflow-wrap:anywhere]"
          >
            {busy ? "Working…" : status}
          </p>

          {showSearch && (
            <section
              id="new-message"
              aria-labelledby="recipient-heading"
              className="mt-2 mb-6 rounded-2xl border border-line bg-surface shadow-[var(--shadow-card)] p-5 sm:p-6"
            >
              <h3 id="recipient-heading" className="text-lg font-bold">
                {inbox.length ? "New message" : "Start your first conversation"}
              </h3>
              <form
                className="mt-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (busy) return;
                  void perform(async () => {
                    setResults(
                      (await request<readonly PublicUserDto[]>(
                        `/api/users/search?q=${encodeURIComponent(query.trim())}`,
                      ))!,
                    );
                    setSearched(true);
                  });
                }}
              >
                <label
                  htmlFor="message-recipient"
                  className="text-sm font-semibold"
                >
                  Name or username
                </label>
                <div className="mt-2 flex flex-wrap gap-3">
                  <input
                    id="message-recipient"
                    name="q"
                    maxLength={80}
                    required
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    className={`${field} min-w-0 flex-1 basis-40`}
                  />
                  <button disabled={busy || !query.trim()} className={primary}>
                    Search people
                  </button>
                </div>
              </form>
              {searched &&
                (results.length ? (
                  <ul className="mt-4 divide-y divide-line">
                    {results.map((user) => (
                      <li
                        key={user.id}
                        className="flex items-center justify-between gap-4 py-3"
                      >
                        <div className="flex min-w-0 items-center gap-3 [overflow-wrap:anywhere]">
                          <Avatar
                            displayName={user.displayName}
                            username={user.username}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="font-bold">{user.displayName}</p>
                            <p className="text-sm text-muted">
                              @{user.username}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={busy}
                          className={button}
                          aria-label={`Message @${user.username}`}
                          onClick={() => void perform(() => open(user))}
                        >
                          Message
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-4 text-muted">
                    No people found. Try another name or username.
                  </p>
                ))}
              <p className="mt-4 text-sm text-muted">
                You can message anyone, not only friends.
              </p>
            </section>
          )}

          <section aria-label="Your conversations" aria-busy={busy}>
            {!inboxLoaded && busy && (
              <div aria-hidden="true" className="space-y-2">
                {[0, 1, 2].map((key) => (
                  <div
                    key={key}
                    className="flex items-center gap-3 rounded-2xl border border-line bg-surface shadow-[var(--shadow-card)] p-4 motion-safe:animate-pulse"
                  >
                    <div className={`size-11 rounded-full ${ui.skeleton}`} />
                    <div className="flex-1 space-y-2">
                      <div className={`h-3 w-32 ${ui.skeleton}`} />
                      <div className={`h-3 w-3/4 ${ui.skeleton}`} />
                    </div>
                  </div>
                ))}
              </div>
            )}
            {inboxLoaded && inbox.length === 0 && (
              <p className="text-center text-sm text-muted">
                No conversations yet. Search for someone above to say hello.
              </p>
            )}
            {inbox.length > 0 && (
              <ul className="space-y-2">
                {inbox.map((item) => {
                  const other = item.otherParticipant;
                  const last = item.lastMessage;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void perform(() => open(other))}
                        aria-label={`Open conversation with ${other.displayName} (@${other.username})${
                          last
                            ? `. Last message${last.senderId === ownId ? " from you" : ""}: ${last.content}`
                            : ""
                        }`}
                        className="flex w-full min-w-0 cursor-pointer items-center gap-3 rounded-2xl border border-line bg-surface shadow-[var(--shadow-card)] p-4 text-left transition-colors duration-200 hover:border-accent focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-wait"
                      >
                        <Avatar
                          displayName={other.displayName}
                          username={other.username}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-baseline justify-between gap-3">
                            <span className="truncate font-bold">
                              {other.displayName}
                              <span className="ml-2 text-sm font-normal text-muted">
                                @{other.username}
                              </span>
                            </span>
                            <time
                              dateTime={last?.createdAt ?? item.updatedAt}
                              className="shrink-0 text-xs text-muted tabular-nums"
                            >
                              {relativeTime(last?.createdAt ?? item.updatedAt)}
                            </time>
                          </span>
                          <span className="mt-1 block truncate text-sm text-muted">
                            {last
                              ? `${last.senderId === ownId ? "You: " : ""}${last.content}`
                              : "No messages yet"}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            {inboxCursor && (
              <button
                type="button"
                disabled={busy}
                className={`${button} mt-4 w-full`}
                onClick={() => void perform(() => loadInbox(true))}
              >
                Load more conversations
              </button>
            )}
          </section>
        </>
      ) : (
        <section
          aria-labelledby="conversation-heading"
          aria-busy={busy}
          className="[overflow-wrap:anywhere]"
        >
          <button
            type="button"
            onClick={backToInbox}
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-2 font-semibold text-accent hover:bg-surface focus-visible:outline-3 focus-visible:outline-accent"
          >
            <svg {...iconProps} className="size-5">
              <path d="m15 18-6-6 6-6" />
            </svg>
            Back to conversations
          </button>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface shadow-[var(--shadow-card)] p-4">
            <div className="flex min-w-0 items-center gap-3">
              <Avatar
                displayName={recipient.displayName}
                username={recipient.username}
              />
              <div className="min-w-0">
                <h2
                  id="conversation-heading"
                  ref={heading}
                  tabIndex={-1}
                  className="font-bold focus:outline-none"
                >
                  {recipient.displayName}
                </h2>
                <p className="text-sm text-muted">@{recipient.username}</p>
              </div>
            </div>
            <button
              type="button"
              disabled={busy}
              className={`${button} text-sm`}
              onClick={() =>
                void perform(async () => {
                  await open(recipient);
                  setStatus("Conversation refreshed.");
                })
              }
            >
              Refresh
            </button>
          </div>
          <p
            role="status"
            className="mt-2 min-h-6 text-sm text-muted [overflow-wrap:anywhere]"
          >
            {busy ? "Working…" : status || "Only you and this person can read these messages."}
          </p>

          {messages.length ? (
            <ol aria-label="Message history" className="mt-2 space-y-3">
              {messages.map((message) => {
                const mine = message.senderId === ownId;
                return (
                  <li
                    key={message.id}
                    className={`flex ${mine ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                        mine
                          ? "rounded-br-md bg-accent text-on-accent"
                          : "rounded-bl-md border border-line bg-surface shadow-[var(--shadow-card)]"
                      }`}
                    >
                      <span className="sr-only">
                        {mine ? "You" : `@${recipient.username}`}:{" "}
                      </span>
                      <p className="whitespace-pre-wrap leading-relaxed">
                        {message.content}
                      </p>
                      <time
                        dateTime={message.createdAt}
                        className={`mt-1 block text-xs ${mine ? "text-on-accent/80" : "text-muted"}`}
                      >
                        {new Date(message.createdAt).toLocaleString(undefined, {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </time>
                    </div>
                  </li>
                );
              })}
            </ol>
          ) : (
            !busy && (
              <p className="mt-6 rounded-2xl border border-dashed border-line bg-surface p-6 text-center text-muted">
                No messages yet. Write the first one below.
              </p>
            )
          )}
          {cursor && conversation && (
            <button
              type="button"
              disabled={busy}
              className={`${button} mt-5 w-full`}
              onClick={() =>
                void perform(async () => {
                  const page = (await request<PageDto<MessageDto>>(
                    `/api/conversations/${conversation.id}/messages?cursor=${encodeURIComponent(cursor)}`,
                  ))!;
                  setMessages((previous) => mergeById(previous, page.items));
                  setCursor(page.nextCursor);
                  setStatus("More messages loaded.");
                })
              }
            >
              Load more messages
            </button>
          )}

          <form
            method="post"
            action="/api/messages"
            className="mt-6 rounded-2xl border border-line bg-surface shadow-[var(--shadow-card)] p-4"
            onSubmit={(event) => {
              event.preventDefault();
              if (busy) return;
              void perform(async () => {
                const sent = (await request<MessageDto>("/api/messages", {
                  recipientId: recipient.id,
                  content,
                }))!;
                if (!conversation)
                  setConversation(
                    (await request<ConversationDto>(
                      `/api/conversations?recipientId=${encodeURIComponent(recipient.id)}`,
                    ))!,
                  );
                if (!cursor) setMessages((previous) => [...previous, sent]);
                setContent("");
                setStatus(
                  cursor
                    ? "Message sent. Load more messages to reach the latest replies."
                    : "Message sent.",
                );
              });
            }}
          >
            <label htmlFor="message-content" className="text-sm font-semibold">
              Your message
            </label>
            <AutoTextarea
              id="message-content"
              name="content"
              value={content}
              onChange={(event) => setContent(event.target.value)}
              maxLength={2000}
              rows={1}
              maxHeight={200}
              required
              disabled={busy}
              placeholder="Write a message…"
              className={`${field} mt-2`}
              aria-describedby="message-help"
            />
            <div className="mt-3 flex items-center justify-between gap-3">
              <p id="message-help" className="text-sm text-muted tabular-nums">
                {content.length}/2000
              </p>
              <button disabled={busy || !content.trim()} className={primary}>
                Send
              </button>
            </div>
          </form>
        </section>
      )}
    </div>
  );
}
