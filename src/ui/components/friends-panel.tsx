"use client";

import { useEffect, useRef, useState } from "react";
import type { PublicUserDto } from "@/components/application-api/dto";

const button =
  "min-h-11 cursor-pointer rounded-lg border border-line px-4 py-2 font-semibold hover:border-accent focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-accent disabled:cursor-wait disabled:opacity-60";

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

export function FriendsPanel() {
  const [friends, setFriends] = useState<readonly PublicUserDto[]>([]);
  const [results, setResults] = useState<readonly PublicUserDto[]>([]);
  const [query, setQuery] = useState("");
  const [searched, setSearched] = useState(false);
  const [busy, setBusy] = useState(true);
  const [loaded, setLoaded] = useState(false);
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
  function list(users: readonly PublicUserDto[], search: boolean) {
    return (
      <ul className="mt-4 divide-y divide-line">
        {users.map((user) => {
          const connected = friends.some((friend) => friend.id === user.id);
          return (
            <li
              key={user.id}
              className="flex flex-wrap items-center justify-between gap-4 py-4"
            >
              <div className="min-w-0 flex-1 basis-36 [overflow-wrap:anywhere]">
                <p className="font-bold">{user.displayName}</p>
                <p className="text-sm text-muted">@{user.username}</p>
              </div>
              {search && connected ? (
                <span className="text-sm font-semibold text-muted">
                  Already friends
                </span>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  className={button}
                  aria-label={`${search ? "Add" : "Remove"} @${user.username}`}
                  onClick={() =>
                    void perform(async () => {
                      await request(
                        "/api/friends",
                        search ? "POST" : "DELETE",
                        user.id,
                      );
                      await refresh();
                      setMessage(
                        search
                          ? `You and @${user.username} are now friends.`
                          : `Friendship with @${user.username} removed.`,
                      );
                    })
                  }
                >
                  {search ? "Add friend" : "Remove"}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    );
  }
  return (
    <div className="mt-10">
      <noscript>
        <p>Enable JavaScript to search and manage friends.</p>
      </noscript>
      {error && (
        <p
          id="friends-error"
          ref={alert}
          role="alert"
          tabIndex={-1}
          className="mb-6 rounded-lg border border-accent p-4 text-accent"
        >
          {error}
        </p>
      )}
      <p role="status" className="mb-4 min-h-6 text-sm text-muted">
        {busy ? "Working…" : message}
      </p>
      <section
        aria-labelledby="find-friends-heading"
        className="rounded-2xl border border-line bg-white p-5 sm:p-7"
      >
        <h2 id="find-friends-heading" className="text-xl font-bold">
          Find people
        </h2>
        <form
          className="mt-5"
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
          <label htmlFor="friend-query" className="block text-sm font-semibold">
            Name or username
          </label>
          <div className="mt-2 flex flex-wrap gap-3">
            <input
              id="friend-query"
              name="q"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              maxLength={80}
              required
              className="min-h-11 min-w-0 flex-1 basis-40 rounded-lg border border-line px-3 focus-visible:outline-3 focus-visible:outline-accent"
            />
            <button
              type="submit"
              disabled={busy || !query.trim()}
              className={`${button} bg-accent text-white`}
            >
              Search
            </button>
          </div>
          <p className="mt-2 text-sm text-muted">
            Up to 20 matches. Refine your search to find someone specific.
          </p>
        </form>
        {searched && (
          <div aria-label="Search results">
            {results.length ? (
              list(results, true)
            ) : (
              <p className="mt-5 text-muted">
                No people found. Try another name or username.
              </p>
            )}
          </div>
        )}
      </section>
      <section
        aria-labelledby="your-friends-heading"
        className="mt-10"
        aria-busy={busy}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="your-friends-heading" className="text-2xl font-bold">
            Your friends{loaded ? ` (${friends.length})` : ""}
          </h2>
          <button
            type="button"
            disabled={busy}
            className={button}
            onClick={() =>
              void perform(async () => {
                await refresh();
                setMessage("Your friends are up to date.");
              })
            }
          >
            Refresh friends
          </button>
        </div>
        {loaded && !friends.length ? (
          <p className="mt-5 text-muted">
            No friends yet. Search for someone above to make your first
            connection.
          </p>
        ) : (
          list(friends, false)
        )}
      </section>
    </div>
  );
}
