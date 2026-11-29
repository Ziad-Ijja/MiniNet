import Link from "next/link";

const features = [
  {
    title: "Share a moment",
    description: "A few words, a photo, or something worth passing on.",
  },
  {
    title: "Keep your circle close",
    description: "Catch up on what your friends have been sharing.",
  },
  {
    title: "Make it a conversation",
    description: "Send a private message and pick up where you left off.",
  },
];

export default function Home() {
  return (
    <div className="mx-auto flex min-h-screen max-w-6xl flex-col px-6 sm:px-10">
      <header className="flex items-center justify-between border-b border-line py-7">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-3 text-xl font-bold tracking-tight"
          aria-label="MiniNet home"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 32 32"
            className="size-8 fill-accent"
          >
            <circle cx="9" cy="9" r="6" />
            <circle cx="23" cy="9" r="6" />
            <circle cx="16" cy="23" r="6" />
          </svg>
          MiniNet
        </Link>
        <Link
          href="/login"
          className="inline-flex min-h-11 items-center text-sm font-medium text-muted underline-offset-4 hover:text-ink hover:underline"
        >
          Log in
        </Link>
      </header>

      <main id="main-content" tabIndex={-1} className="flex-1">
        <section
          aria-labelledby="welcome-title"
          className="grid items-center gap-12 py-16 sm:py-24 lg:grid-cols-[1.15fr_1fr] lg:gap-16"
        >
          <div>
            <h1
              id="welcome-title"
              className="max-w-xl text-5xl leading-[1.07] font-bold tracking-[-0.045em] sm:text-7xl"
            >
              Your people.
              <br />A little closer.
            </h1>
            <p className="mt-7 max-w-md text-lg leading-relaxed text-muted">
              A small space for everyday moments, familiar faces, and
              conversations that matter.
            </p>
            <p className="mt-10 inline-flex items-center gap-2 text-sm font-medium text-accent">
              <span
                className="size-2 rounded-full bg-accent"
                aria-hidden="true"
              />
              <Link href="/register" className="underline underline-offset-4">
                Create your account
              </Link>
            </p>
          </div>

          <div
            className="relative mx-auto aspect-square w-full max-w-sm"
            aria-hidden="true"
          >
            <svg viewBox="0 0 400 400" className="absolute inset-0 size-full">
              <circle
                cx="200"
                cy="200"
                r="165"
                fill="none"
                stroke="#ecd9df"
                strokeDasharray="4 8"
              />
              <path
                d="M95 110 L295 160 L155 300 Z"
                fill="none"
                stroke="#d9a7b7"
                strokeWidth="2"
              />
              <circle cx="95" cy="110" r="37" fill="#f5dce5" />
              <circle cx="295" cy="160" r="37" fill="#dce6f5" />
              <circle cx="155" cy="300" r="37" fill="#e4ead9" />
              <circle cx="95" cy="102" r="10" fill="#a93659" />
              <path d="M76 126 Q95 104 114 126" fill="#a93659" />
              <circle cx="295" cy="152" r="10" fill="#486b9c" />
              <path d="M276 176 Q295 154 314 176" fill="#486b9c" />
              <circle cx="155" cy="292" r="10" fill="#657d43" />
              <path d="M136 316 Q155 294 174 316" fill="#657d43" />
            </svg>
            <span className="absolute top-[7%] right-[3%] rounded-2xl rounded-bl-sm border border-line bg-white px-4 py-3 text-sm">
              A quick hello.
            </span>
            <span className="absolute top-[50%] left-0 rounded-2xl rounded-tr-sm border border-line bg-white px-4 py-3 text-sm">
              A shared moment.
            </span>
            <span className="absolute right-0 bottom-[12%] rounded-2xl rounded-bl-sm border border-line bg-white px-4 py-3 text-sm">
              A good conversation.
            </span>
          </div>
        </section>

        <section
          id="about"
          aria-labelledby="about-title"
          className="border-t border-line py-10 sm:py-12"
        >
          <h2 id="about-title" className="text-2xl font-bold tracking-tight">
            A simpler way to stay in touch.
          </h2>
          <ul className="mt-8 grid gap-8 sm:grid-cols-3">
            {features.map((feature) => (
              <li key={feature.title}>
                <h3 className="font-semibold">{feature.title}</h3>
                <p className="mt-2 max-w-xs text-sm leading-relaxed text-muted">
                  {feature.description}
                </p>
              </li>
            ))}
          </ul>
          <p className="mt-10 max-w-2xl text-sm leading-relaxed text-muted">
            Accounts, friendships and sharing are ready. Catch up in your
            friends’ feed; private messaging is coming in a future update.
          </p>
        </section>
      </main>

      <footer className="border-t border-line py-6 text-sm text-muted">
        MiniNet. A small network, built around people.
      </footer>
    </div>
  );
}
