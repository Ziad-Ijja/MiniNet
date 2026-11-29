"use client";

import { useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import type {
  ApiResult,
  LoginRequestDto,
  RegisterRequestDto,
} from "@/components/application-api/dto";

const subscribe = () => () => {};
const readySnapshot = () => true;
const serverSnapshot = () => false;

export function AuthForm({ mode }: { mode: "register" | "login" }) {
  const ready = useSyncExternalStore(subscribe, readySnapshot, serverSnapshot);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const errorRef = useRef<HTMLParagraphElement>(null);
  function fail(message: string) {
    setError(message);
    setPending(false);
    requestAnimationFrame(() => errorRef.current?.focus());
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const credentials: LoginRequestDto = {
      email: String(fields.get("email") ?? ""),
      password: String(fields.get("password") ?? ""),
    };
    const body: LoginRequestDto | RegisterRequestDto =
      mode === "register"
        ? {
            ...credentials,
            username: String(fields.get("username") ?? ""),
            displayName: String(fields.get("displayName") ?? ""),
          }
        : credentials;
    setPending(true);
    setError("");
    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = (await response.json()) as ApiResult<unknown>;
      if (!response.ok) {
        const code = result.error?.code;
        fail(
          code === "CONFLICT"
            ? "That email or username is already in use."
            : code === "AUTHENTICATION_ERROR"
              ? "Your email or password does not match."
              : code === "VALIDATION_ERROR"
                ? "Check your details and try again."
                : "We could not finish your request. Please try again.",
        );
        return;
      }
      // Full navigation discards any previous protected client route state.
      window.location.replace(
        mode === "register" ? "/login?registered=1" : "/account",
      );
    } catch {
      fail("We could not connect. Please try again.");
    }
  }

  const inputClass =
    "mt-2 block w-full rounded-lg border border-line bg-white px-4 py-3 text-base text-ink outline-none focus:border-accent focus:ring-2 focus:ring-accent/20";
  return (
    <form
      method="post"
      action={`/api/auth/${mode}`}
      onSubmit={submit}
      aria-busy={pending}
      className="mt-8 space-y-5"
    >
      {error && (
        <p
          ref={errorRef}
          id="auth-form-error"
          role="alert"
          tabIndex={-1}
          className="rounded-lg border border-accent/30 bg-white p-4 text-sm text-accent"
        >
          {error}
        </p>
      )}
      {mode === "register" && (
        <>
          <label className="block text-sm font-semibold">
            Display name
            <input
              className={inputClass}
              name="displayName"
              autoComplete="nickname"
              required
              maxLength={80}
            />
          </label>
          <label className="block text-sm font-semibold">
            Username
            <input
              className={inputClass}
              name="username"
              autoComplete="username"
              required
              minLength={3}
              maxLength={40}
              pattern="[A-Za-z0-9_]{3,40}"
              aria-describedby="username-help"
            />
            <span
              id="username-help"
              className="mt-2 block text-xs font-normal text-muted"
            >
              3–40 letters, numbers, or underscores.
            </span>
          </label>
        </>
      )}
      <label className="block text-sm font-semibold">
        Email
        <input
          className={inputClass}
          name="email"
          type="email"
          autoComplete={mode === "login" ? "username" : "email"}
          required
          maxLength={254}
        />
      </label>
      <label className="block text-sm font-semibold">
        Password
        <input
          className={inputClass}
          name="password"
          type="password"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          required
          minLength={12}
          maxLength={128}
          aria-describedby="password-help"
        />
        <span
          id="password-help"
          className="mt-2 block text-xs font-normal text-muted"
        >
          12–128 characters. Password managers and paste are welcome.
        </span>
      </label>
      <button
        disabled={!ready || pending}
        className="min-h-12 w-full cursor-pointer rounded-lg bg-accent px-5 py-3 font-semibold text-white hover:bg-accent/90 focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-accent disabled:cursor-wait disabled:opacity-60"
        type="submit"
      >
        {pending
          ? "Please wait…"
          : mode === "register"
            ? "Create account"
            : "Log in"}
      </button>
      <noscript>
        <p className="text-sm text-muted">
          Enable JavaScript to use this sign-in form.
        </p>
      </noscript>
    </form>
  );
}
