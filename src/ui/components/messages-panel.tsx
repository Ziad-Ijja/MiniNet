"use client";

import { useEffect, useRef, useState } from "react";
import type {
  ApiResult,
  ConversationDto,
  MessageDto,
  PageDto,
  PublicUserDto,
} from "@/components/application-api/dto";

const button =
  "min-h-11 cursor-pointer rounded-lg border border-line px-4 py-2 font-semibold hover:border-accent focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-accent disabled:cursor-wait disabled:opacity-60";
const field =
  "mt-2 block min-h-11 w-full rounded-lg border border-line bg-white px-3 py-2 focus-visible:outline-3 focus-visible:outline-accent";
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

export function MessagesPanel({ ownId }: { ownId: string }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<readonly PublicUserDto[]>([]);
  const [searched, setSearched] = useState(false);
  const [recipient, setRecipient] = useState<PublicUserDto | null>(null);
  const [conversation, setConversation] = useState<ConversationDto | null>(
    null,
  );
  const [messages, setMessages] = useState<readonly MessageDto[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [content, setContent] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const alert = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (error) alert.current?.focus();
  }, [error]);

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
  }
  return (
    <div className="mt-10">
      <noscript>
        <p>Enable JavaScript to find recipients and exchange messages.</p>
      </noscript>
      {error && (
        <p
          ref={alert}
          id="messages-error"
          role="alert"
          tabIndex={-1}
          className="mb-6 rounded-lg border border-accent p-4 text-accent"
        >
          {error}
        </p>
      )}
      <p role="status" className="mb-4 min-h-6 text-sm text-muted">
        {busy ? "Working…" : status}
      </p>
      <section
        aria-labelledby="recipient-heading"
        className="rounded-2xl border border-line bg-white p-5 sm:p-7"
      >
        <h2 id="recipient-heading" className="text-xl font-bold">
          Find someone to message
        </h2>
        <form
          className="mt-5"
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
          <label htmlFor="message-recipient" className="text-sm font-semibold">
            Name or username
          </label>
          <div className="flex flex-wrap items-end gap-3">
            <input
              id="message-recipient"
              name="q"
              maxLength={80}
              required
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className={`${field} min-w-0 flex-1 basis-40`}
            />
            <button
              disabled={busy || !query.trim()}
              className={`${button} bg-accent text-white`}
            >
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
                  className="flex flex-wrap items-center justify-between gap-4 py-4"
                >
                  <div className="min-w-0 flex-1 basis-36 [overflow-wrap:anywhere]">
                    <p className="font-bold">{user.displayName}</p>
                    <p className="text-sm text-muted">@{user.username}</p>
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
            <p className="mt-5 text-muted">
              No people found. Try another name or username.
            </p>
          ))}
        <p className="mt-4 text-sm text-muted">
          Up to 20 matches. You can message someone without adding them as a
          friend.
        </p>
      </section>
      {recipient ? (
        <section
          aria-labelledby="conversation-heading"
          aria-busy={busy}
          className="mt-10 [overflow-wrap:anywhere]"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2
              id="conversation-heading"
              className="min-w-0 text-2xl font-bold"
            >
              Conversation with @{recipient.username}
            </h2>
            <button
              type="button"
              disabled={busy}
              className={button}
              onClick={() =>
                void perform(async () => {
                  await open(recipient);
                  setStatus("Conversation refreshed.");
                })
              }
            >
              Refresh conversation
            </button>
          </div>
          <p className="mt-3 text-sm text-muted">
            Only you and this person can read these messages. History starts
            with the oldest messages; refresh to check for replies.
          </p>
          {messages.length ? (
            <ol aria-label="Message history" className="mt-6 space-y-4">
              {messages.map((message) => (
                <li
                  key={message.id}
                  className={`rounded-xl border border-line p-4 ${message.senderId === ownId ? "bg-accent/5" : "bg-white"}`}
                >
                  <div className="flex flex-wrap justify-between gap-2 text-sm">
                    <span className="font-bold">
                      {message.senderId === ownId
                        ? "You"
                        : `@${recipient.username}`}
                    </span>
                    <time dateTime={message.createdAt} className="text-muted">
                      {new Date(message.createdAt).toLocaleString()}
                    </time>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap leading-relaxed">
                    {message.content}
                  </p>
                </li>
              ))}
            </ol>
          ) : (
            !busy && (
              <p className="mt-6 text-muted">
                No messages yet. Write the first one below.
              </p>
            )
          )}
          {cursor && conversation && (
            <button
              type="button"
              disabled={busy}
              className={`${button} mt-5`}
              onClick={() =>
                void perform(async () => {
                  const page = (await request<PageDto<MessageDto>>(
                    `/api/conversations/${conversation.id}/messages?cursor=${encodeURIComponent(cursor)}`,
                  ))!;
                  setMessages((previous) => [
                    ...previous,
                    ...page.items.filter(
                      (message) =>
                        !previous.some((old) => old.id === message.id),
                    ),
                  ]);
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
            className="mt-8"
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
            <textarea
              id="message-content"
              name="content"
              value={content}
              onChange={(event) => setContent(event.target.value)}
              maxLength={2000}
              rows={4}
              required
              disabled={busy}
              className={`${field} resize-y`}
              aria-describedby="message-help"
            />
            <p id="message-help" className="mt-2 text-sm text-muted">
              Up to 2,000 characters.
            </p>
            <button
              disabled={busy || !content.trim()}
              className={`${button} mt-4 bg-accent text-white`}
            >
              Send message
            </button>
          </form>
        </section>
      ) : (
        <p className="mt-8 text-muted">
          Choose someone above to open your private conversation.
        </p>
      )}
    </div>
  );
}
