"use client";

import { useEffect, useRef, useState } from "react";
import type { PublicUserDto } from "@/components/application-api/dto";
import { Avatar } from "./avatar";
import {
  AlertIcon,
  CheckIcon,
  RefreshIcon,
  SearchIcon,
  UserPlusIcon,
  UsersIcon,
} from "./icons";
import { ui } from "../styles";

async function request(path: string, method = "GET", friendId?: string) {
  const response = await fetch(path, {
    method,
    credentials: "same-origin",
    cache: "no-store",
    ...(friendId
      ? {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ friendId }),
        }
      : {}),
  });
  if (response.status === 401) {
    window.location.replace("/login");
    throw new Error("Your session has ended. Please log in again.");
  }
  if (!response.ok)
    throw new Error(
      "We could not complete that request. Please refresh and try again.",
    );
  if (response.status === 204) return [] as readonly PublicUserDto[];
  const result = (await response.json()) as { data: readonly PublicUserDto[] };
  return result.data;
}

function Person({ user, children }: { user: PublicUserDto; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 [overflow-wrap:anywhere]">
      <Avatar displayName={user.displayName} username={user.username} />
      <div className="min-w-0 flex-1">
        <p className="leading-tight font-bold">{user.displayName}</p>
        <p className="text-sm text-muted">@{user.username}</p>
      </div>
      <div className="flex shrink-0 items-center gap-2">{children}</div>
    </div>
  );
}

export function FriendsPanel() {
  const [friends, setFriends] = useState<readonly PublicUserDto[]>([]);
  const [results, setResults] = useState<readonly PublicUserDto[]>([]);
  const [query, setQuery] = useState("");
  const [searched, setSearched] = useState(false);
  const [busy, setBusy] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [confirming, setConfirming] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const alert = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    let active = true;
    request("/api/friends")
      .then((users) => {
        if (active) {
          setFriends(users);
          setLoaded(true);
        }
      })
      .catch(() => {
        if (active)
          setError(
            "We could not load your friends. Please refresh and try again.",
          );
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (error) alert.current?.focus();
  }, [error]);

  async function perform(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await action();
    } catch {
      setError(
        "We could not complete that request. Please refresh and try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function refresh() {
    setFriends(await request("/api/friends"));
    setLoaded(true);
  }
  function change(user: PublicUserDto, add: boolean) {
    void perform(async () => {
      await request("/api/friends", add ? "POST" : "DELETE", user.id);
      await refresh();
      setConfirming(null);
      setMessage(
        add
          ? `You and @${user.username} are now friends.`
          : `Friendship with @${user.username} removed.`,
      );
    });
  }

  return (
    <div className="mt-6 space-y-8">
      <noscript>
        <p>Enable JavaScript to search and manage friends.</p>
      </noscript>
      {error && (
        <p
          id="friends-error"
          ref={alert}
          role="alert"
          tabIndex={-1}
          className={ui.alert}
        >
          <AlertIcon className="mt-0.5 size-4" />
          {error}
        </p>
      )}

      <section
        aria-labelledby="find-friends-heading"
        className={`${ui.card} p-5 sm:p-6`}
      >
        <h2 id="find-friends-heading" className="text-lg font-bold">
          Find people
        </h2>
        <form
          className="mt-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (busy) return;
            void perform(async () => {
              setResults(
                await request(
                  `/api/users/search?q=${encodeURIComponent(query.trim())}`,
                ),
              );
              setSearched(true);
            });
          }}
        >
          <label htmlFor="friend-query" className="sr-only">
            Name or username
          </label>
          <div className="flex flex-wrap gap-2">
            <div className="relative min-w-0 flex-1 basis-48">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-subtle" />
              <input
                id="friend-query"
                name="q"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                maxLength={80}
                required
                placeholder="Name or username"
                aria-describedby="friend-query-help"
                className={`${ui.field} pl-10`}
              />
            </div>
            <button
              type="submit"
              disabled={busy || !query.trim()}
              className={ui.primary}
            >
              Search
            </button>
          </div>
          <p id="friend-query-help" className={ui.help}>
            Up to 20 matches. Refine your search to find someone specific.
          </p>
        </form>
        {searched && (
          <div aria-label="Search results" className="mt-4">
            {results.length ? (
              <ul className="divide-y divide-line">
                {results.map((user) => {
                  const connected = friends.some(
                    (friend) => friend.id === user.id,
                  );
                  return (
                    <li key={user.id} className="py-3">
                      <Person user={user}>
                        {connected ? (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-success-soft px-3 py-1.5 text-xs font-semibold text-success">
                            <CheckIcon className="size-3.5" />
                            Friends
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={busy}
                            className={ui.primary}
                            aria-label={`Add @${user.username} as a friend`}
                            onClick={() => change(user, true)}
                          >
                            <UserPlusIcon className="size-4" />
                            Add
                          </button>
                        )}
                      </Person>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="rounded-xl bg-canvas p-4 text-sm text-muted">
                No people found. Try another name or username.
              </p>
            )}
          </div>
        )}
      </section>

      <section aria-labelledby="your-friends-heading" aria-busy={busy}>
        <div className="flex items-center justify-between gap-3">
          <h2 id="your-friends-heading" className="text-lg font-bold">
            Your friends
            {loaded && (
              <span className="ml-2 rounded-full bg-accent-soft px-2.5 py-0.5 text-sm font-semibold text-accent tabular-nums">
                {friends.length}
              </span>
            )}
          </h2>
          <button
            type="button"
            disabled={busy}
            className={ui.ghost}
            onClick={() =>
              void perform(async () => {
                await refresh();
                setMessage("Your friends are up to date.");
              })
            }
          >
            <RefreshIcon className={`size-4 ${busy ? "motion-safe:animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
        <p role="status" className={`${ui.status} mb-2`}>
          {busy ? "Loading…" : message}
        </p>
        {!loaded && busy ? (
          <div aria-hidden="true" className="grid gap-3 sm:grid-cols-2">
            {[0, 1].map((key) => (
              <div key={key} className={`${ui.card} flex items-center gap-3 p-4`}>
                <div className={`size-11 rounded-full ${ui.skeleton}`} />
                <div className="space-y-2">
                  <div className={`h-3 w-28 ${ui.skeleton}`} />
                  <div className={`h-3 w-20 ${ui.skeleton}`} />
                </div>
              </div>
            ))}
          </div>
        ) : loaded && !friends.length ? (
          <div className={`${ui.card} px-6 py-10 text-center`}>
            <span className="mx-auto inline-flex size-14 items-center justify-center rounded-2xl bg-accent-soft text-accent">
              <UsersIcon className="size-7" />
            </span>
            <p className="mt-4 font-bold">No friends yet</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-muted">
              Search for someone above to make your first connection.
            </p>
          </div>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {friends.map((user) => (
              <li key={user.id} className={`${ui.card} p-4`}>
                <Person user={user}>
                  {confirming === user.id ? (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        className={ui.ghost}
                        onClick={() => setConfirming(null)}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        className={ui.danger}
                        aria-label={`Confirm removing @${user.username}`}
                        onClick={() => change(user, false)}
                      >
                        Remove
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      className={ui.secondary}
                      aria-label={`Remove @${user.username}`}
                      onClick={() => setConfirming(user.id)}
                    >
                      Remove
                    </button>
                  )}
                </Person>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
