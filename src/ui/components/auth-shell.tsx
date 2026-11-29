import Link from "next/link";

export function AuthShell({
  children,
  wide = false,
}: {
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="mx-auto min-h-screen max-w-6xl px-6 sm:px-10">
      <header className="border-b border-line py-7">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-3 text-xl font-bold tracking-tight"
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
      </header>
      <main
        id="main-content"
        tabIndex={-1}
        className={`mx-auto py-12 sm:py-20 ${wide ? "max-w-3xl" : "max-w-md"}`}
      >
        {children}
      </main>
    </div>
  );
}
