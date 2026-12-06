import Link from "next/link";
import { Avatar } from "./avatar";
import {
  HomeIcon,
  LogoMark,
  MessageIcon,
  UserPlusIcon,
  UsersIcon,
} from "./icons";
import { LogoutButton } from "./logout-button";
import { ThemeToggle } from "./theme-toggle";

export interface ShellUser {
  readonly displayName: string;
  readonly username: string;
}

type Section = "feed" | "friends" | "messages";

const sections = [
  { id: "feed", href: "/account", label: "Home", Icon: HomeIcon },
  { id: "friends", href: "/friends", label: "Friends", Icon: UsersIcon },
  { id: "messages", href: "/messages", label: "Messages", Icon: MessageIcon },
] as const;

export function Brand({ href = "/" }: { href?: string }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-11 items-center gap-2.5 text-lg font-extrabold tracking-tight text-ink"
      aria-label="MiniNet home"
    >
      <LogoMark />
      MiniNet
    </Link>
  );
}

/**
 * Signed-in layout. Desktop: sticky top bar, left navigation, optional right
 * rail (xl). Mobile: compact top bar plus a bottom tab bar.
 */
export function AppShell({
  user,
  active,
  children,
}: {
  user: ShellUser;
  active: Section;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-40 border-b border-line bg-surface/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <Brand href="/account" />
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <Link
              href="/account"
              className="flex min-h-11 items-center gap-2.5 rounded-xl px-2 transition-colors duration-200 hover:bg-accent-soft"
            >
              <Avatar
                displayName={user.displayName}
                username={user.username}
                size="sm"
              />
              <span className="hidden text-sm leading-tight sm:block">
                <span className="block font-semibold text-ink">
                  {user.displayName}
                </span>
                <span className="block text-xs text-muted">
                  @{user.username}
                </span>
              </span>
            </Link>
            <div className="lg:hidden">
              <LogoutButton variant="icon" />
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-[15rem_minmax(0,1fr)] xl:grid-cols-[15rem_minmax(0,1fr)_18rem]">
        <aside className="hidden lg:block">
          <nav
            aria-label="Main"
            className="sticky top-16 flex flex-col gap-1 py-8"
          >
            {sections.map(({ id, href, label, Icon }) => {
              const current = id === active;
              return (
                <Link
                  key={id}
                  href={href}
                  aria-current={current ? "page" : undefined}
                  className={`flex min-h-12 items-center gap-3 rounded-xl px-4 text-[15px] font-semibold transition-colors duration-200 ${
                    current
                      ? "bg-accent-soft text-accent"
                      : "text-muted hover:bg-surface hover:text-ink"
                  }`}
                >
                  <Icon className="size-[22px]" />
                  {label}
                </Link>
              );
            })}
            <div className="my-4 border-t border-line" />
            <LogoutButton />
          </nav>
        </aside>

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-2xl pt-6 pb-28 lg:py-8"
        >
          {children}
        </main>

        <aside className="hidden xl:block" aria-label="Tips">
          <div className="sticky top-16 space-y-4 py-8">
            <section className="rounded-2xl border border-line bg-surface p-5 shadow-[var(--shadow-card)]">
              <span className="inline-flex size-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
                <UserPlusIcon />
              </span>
              <h2 className="mt-3 font-bold">Grow your circle</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                Your feed shows posts from friends. Add a few people to see more.
              </p>
              <Link
                href="/friends"
                className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-accent px-4 text-sm font-semibold text-on-accent transition-colors duration-200 hover:bg-accent-strong"
              >
                Find friends
              </Link>
            </section>
            <p className="px-1 text-xs text-subtle">
              MiniNet · ASA 2026 prototype
            </p>
          </div>
        </aside>
      </div>

      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
      >
        <ul className="mx-auto grid max-w-md grid-cols-3">
          {sections.map(({ id, href, label, Icon }) => {
            const current = id === active;
            return (
              <li key={id}>
                <Link
                  href={href}
                  aria-current={current ? "page" : undefined}
                  className={`flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-semibold transition-colors duration-200 ${
                    current ? "text-accent" : "text-muted hover:text-ink"
                  }`}
                >
                  <span
                    className={`inline-flex h-8 w-14 items-center justify-center rounded-full transition-colors duration-200 ${
                      current ? "bg-accent-soft" : ""
                    }`}
                  >
                    <Icon className="size-[22px]" />
                  </span>
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}

/** Consistent page title block for signed-in pages. */
export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
          {title}
        </h1>
        {description && (
          <p className="mt-1.5 max-w-xl text-[15px] leading-relaxed text-muted">
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}
