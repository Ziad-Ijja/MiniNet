"use client";

import { useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import type {
  ApiResult,
  LoginRequestDto,
  RegisterRequestDto,
} from "@/components/application-api/dto";
import { AlertIcon, EyeIcon, EyeOffIcon } from "./icons";
import { ui } from "../styles";

const subscribe = () => () => {};
const readySnapshot = () => true;
const serverSnapshot = () => false;

export function AuthForm({ mode }: { mode: "register" | "login" }) {
  const ready = useSyncExternalStore(subscribe, readySnapshot, serverSnapshot);
  const [pending, setPending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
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
        mode === "register" ? "/login?registered=1" : "/feed",
      );
    } catch {
      fail("We could not connect. Please try again.");
    }
  }

  const inputClass = `${ui.field} mt-1.5`;
  return (
    <form
      method="post"
      action={`/api/auth/${mode}`}
      onSubmit={submit}
      aria-busy={pending}
      className="space-y-4"
    >
      {error && (
        <p
          ref={errorRef}
          id="auth-form-error"
          role="alert"
          tabIndex={-1}
          className={ui.alert}
        >
          <AlertIcon className="mt-0.5 size-4" />
          {error}
        </p>
      )}
      {mode === "register" && (
        <>
          <label className={ui.label}>
            Display name
            <input
              className={inputClass}
              name="displayName"
              autoComplete="nickname"
              required
              maxLength={80}
            />
          </label>
          <label className={ui.label}>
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
              className={ui.help}
            >
              3–40 letters, numbers, or underscores.
            </span>
          </label>
        </>
      )}
      <label className={ui.label}>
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
      <label className={ui.label}>
        Password
        <span className="relative mt-1.5 block">
        <input
          className={`${ui.field} pr-12`}
          name="password"
          type={showPassword ? "text" : "password"}
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          required
          minLength={12}
          maxLength={128}
          aria-describedby="password-help"
        />
          <button
            type="button"
            onClick={() => setShowPassword((value) => !value)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            className="absolute top-1/2 right-1 inline-flex size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-subtle transition-colors duration-200 hover:bg-accent-soft hover:text-accent"
          >
            {showPassword ? <EyeOffIcon className="size-[18px]" /> : <EyeIcon className="size-[18px]" />}
          </button>
        </span>
        <span
          id="password-help"
          className={ui.help}
        >
          12–128 characters. Password managers and paste are welcome.
        </span>
      </label>
      <button
        disabled={!ready || pending}
        className={`${ui.primary} min-h-12 w-full text-base`}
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
