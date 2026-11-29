"use client";

import { useState } from "react";

export function LogoutButton() {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  async function logout() {
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      if (!response.ok) throw new Error();
      window.location.replace("/login");
    } catch {
      setError("We could not log you out. Please try again.");
      setPending(false);
    }
  }
  return (
    <div>
      <button
        type="button"
        onClick={logout}
        disabled={pending}
        className="min-h-11 cursor-pointer rounded-lg border border-line bg-white px-5 py-2 font-semibold hover:border-accent focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-accent disabled:opacity-60"
      >
        {pending ? "Logging out…" : "Log out"}
      </button>
      {error && (
        <p role="alert" className="mt-3 text-sm text-accent">
          {error}
        </p>
      )}
    </div>
  );
}
