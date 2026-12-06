"use client";

import { MoonIcon, SunIcon } from "./icons";

/**
 * Light/dark switch. The icon is chosen by CSS (`dark:` variant), so server
 * and client render identical markup; the choice is kept in localStorage.
 */
export function ThemeToggle({ className = "" }: { className?: string }) {
  function toggle() {
    const dark = document.documentElement.classList.toggle("dark");
    try {
      localStorage.setItem("mininet-theme", dark ? "dark" : "light");
    } catch {
      // Storage unavailable: the switch still applies to this page.
    }
  }
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Toggle dark mode"
      title="Toggle dark mode"
      className={`inline-flex size-11 cursor-pointer items-center justify-center rounded-xl text-muted transition-colors duration-200 hover:bg-accent-soft hover:text-ink ${className}`}
    >
      <MoonIcon className="size-5 dark:hidden" />
      <SunIcon className="hidden size-5 dark:block" />
    </button>
  );
}
