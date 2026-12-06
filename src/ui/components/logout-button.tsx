"use client";

import { useState } from "react";
import { LogOutIcon } from "./icons";

export function LogoutButton({
  variant = "full",
}: {
  variant?: "full" | "icon";
}) {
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
    <div className="relative">
      <button
        type="button"
        onClick={logout}
        disabled={pending}
        aria-label={variant === "icon" ? "Log out" : undefined}
        className={
          variant === "icon"
            ? "inline-flex size-11 cursor-pointer items-center justify-center rounded-xl text-muted transition-colors duration-200 hover:bg-danger-soft hover:text-danger disabled:opacity-50"
            : "inline-flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-xl px-4 text-sm font-semibold text-muted transition-colors duration-200 hover:bg-danger-soft hover:text-danger disabled:opacity-50"
        }
      >
        <LogOutIcon />
        {variant === "full" && (pending ? "Logging out…" : "Log out")}
      </button>
      {error && (
        <p
          role="alert"
          className="absolute top-full right-0 z-30 mt-2 w-56 rounded-xl border border-danger/25 bg-danger-soft p-3 text-xs font-medium text-danger"
        >
          {error}
        </p>
      )}
    </div>
  );
}
