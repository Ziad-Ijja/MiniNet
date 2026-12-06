import Link from "next/link";
import { redirect } from "next/navigation";
import { DomainError } from "@/architecture/errors/domain-error";
import { readSessionContext } from "@/components/application-api/auth-http";
import { getAuthenticationRuntime } from "@/infrastructure/composition/auth-runtime";
import { Brand } from "@/ui/components/app-shell";
import { Avatar } from "@/ui/components/avatar";
import {
  LinkIcon,
  LockIcon,
  MessageIcon,
  SparklesIcon,
  UsersIcon,
} from "@/ui/components/icons";
import { ui } from "@/ui/styles";
import { ThemeToggle } from "@/ui/components/theme-toggle";

export const dynamic = "force-dynamic";

// Static, fictional preview content. It is decorative only: guests never receive
// real users' posts (feeds are friends-only and require a validated session).
const samples = [
  {
    name: "Léa Martin",
    username: "lea_m",
    time: "2h",
    text: "First sunny Sunday in weeks. Picnic by the river, who’s in?",
    kind: "photo" as const,
  },
  {
    name: "Yanis Benali",
    username: "yanis",
    time: "4h",
    text: "Finally finished the group project. Celebrating tonight!",
    kind: "text" as const,
  },
  {
    name: "Chloé Durand",
    username: "chloe.d",
    time: "6h",
    text: "This article on small, friend-only networks is a great read.",
    kind: "link" as const,
  },
  {
    name: "Hugo Petit",
    username: "hugo_p",
    time: "1d",
    text: "Board games at mine on Friday. Bring snacks.",
    kind: "text" as const,
  },
];

const features = [
  { Icon: SparklesIcon, title: "Share moments", text: "Text, photos and links." },
  { Icon: UsersIcon, title: "Friends only", text: "A feed of people you chose." },
  { Icon: MessageIcon, title: "Private chats", text: "Just the two of you." },
];

function SamplePost({ post }: { post: (typeof samples)[number] }) {
  return (
    <div className={`${ui.card} p-5`}>
      <div className="flex items-center gap-3">
        <Avatar displayName={post.name} username={post.username} />
        <div>
          <p className="leading-tight font-bold">{post.name}</p>
          <p className="text-sm text-muted">
            @{post.username} · {post.time}
          </p>
        </div>
      </div>
      <p className="mt-4 text-[15px] leading-relaxed">{post.text}</p>
      {post.kind === "photo" && (
        <div className="mt-4 h-48 overflow-hidden rounded-xl bg-sky-200 dark:bg-sky-900/50">
          <svg viewBox="0 0 400 190" preserveAspectRatio="none" className="size-full">
            <circle cx="320" cy="50" r="26" fill="#fde68a" />
            <path d="M0 190 L110 80 L200 150 L280 95 L400 190 Z" fill="#4338ca" opacity="0.55" />
            <path d="M0 190 L70 130 L160 190 Z" fill="#312e81" opacity="0.5" />
          </svg>
        </div>
      )}
      {post.kind === "link" && (
        <div className="mt-4 flex items-center gap-3 rounded-xl border border-line bg-canvas p-3">
          <span className="inline-flex size-11 items-center justify-center rounded-lg bg-surface text-accent">
            <LinkIcon />
          </span>
          <div>
            <p className="font-semibold">example.com</p>
            <p className="text-sm text-muted">Why smaller networks feel better</p>
          </div>
        </div>
      )}
    </div>
  );
}

export default async function Home() {
  // Signed-in users land on their home feed; guests see the locked preview.
  let signedIn = false;
  try {
    await getAuthenticationRuntime().api.requireIdentity(
      await readSessionContext(),
    );
    signedIn = true;
  } catch (error) {
    if (!(error instanceof DomainError && error.code === "AUTHENTICATION_ERROR"))
      throw error;
  }
  if (signedIn) redirect("/account");

  return (
    <div className="flex min-h-dvh flex-col lg:h-dvh lg:overflow-hidden">
      <header className="sticky top-0 z-40 border-b border-line bg-surface/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Brand />
          <div className="flex items-center gap-2">
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto grid w-full max-w-6xl flex-1 gap-10 px-4 py-8 sm:px-6 lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_minmax(0,36rem)] lg:items-center lg:py-0"
      >
        <section aria-labelledby="welcome-title">
          <h1
            id="welcome-title"
            className="text-4xl leading-[1.08] font-extrabold tracking-tight sm:text-5xl"
          >
            Your people.
            <br />
            <span className="text-accent">A little closer.</span>
          </h1>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-muted">
            Share everyday moments, follow what your friends are up to and keep
            the conversation going, all in one quiet place.
          </p>
          <ul className="mt-8 grid max-w-md gap-3 sm:grid-cols-3 lg:grid-cols-1">
            {features.map(({ Icon, title, text }) => (
              <li key={title} className="flex items-center gap-3">
                <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                  <Icon className="size-[18px]" />
                </span>
                <span className="text-sm">
                  <span className="block font-semibold">{title}</span>
                  <span className="text-muted">{text}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="preview-title" className="relative lg:h-full lg:overflow-hidden lg:py-8">
          <h2 id="preview-title" className="sr-only">
            Feed preview
          </h2>
          {/* Decorative, blurred sample posts. Hidden from assistive technology. */}
          <div
            aria-hidden="true"
            className="pointer-events-none space-y-4 blur-[5px] select-none"
          >
            {samples.map((post) => (
              <SamplePost key={post.username} post={post} />
            ))}
          </div>
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-canvas/20 to-canvas" />

          <div className="absolute inset-x-0 top-0 bottom-0 px-1 sm:px-6 lg:flex lg:items-center lg:justify-center">
            <div
              className={`${ui.card} sticky top-24 mx-auto mt-24 max-w-sm p-7 text-center shadow-[var(--shadow-lift)] lg:top-auto lg:mt-0`}
            >
              <span className="mx-auto inline-flex size-14 items-center justify-center rounded-2xl bg-accent-soft text-accent">
                <LockIcon className="size-7" />
              </span>
              <h2 className="mt-4 text-xl font-extrabold tracking-tight">
                Your feed is locked
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">
                Posts are shared with friends only. Log in or create an account
                to see what your people are sharing.
              </p>
              <div className="mt-6 grid gap-2.5">
                <Link href="/login" className={`${ui.primary} w-full`}>
                  Log in
                </Link>
                <Link href="/register" className={`${ui.secondary} w-full`}>
                  Create an account
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

    </div>
  );
}
