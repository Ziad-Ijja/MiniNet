import { redirect } from "next/navigation";
import { DomainError } from "@/architecture/errors/domain-error";
import { readSessionContext } from "@/components/application-api/auth-http";
import { getAuthenticationRuntime } from "@/infrastructure/composition/auth-runtime";
import { AppShell, PageHeader } from "@/ui/components/app-shell";
import Link from "next/link";
import { Avatar } from "@/ui/components/avatar";
import { FeedPanel } from "@/ui/components/feed-panel";
import { CalendarIcon, MessageIcon, UsersIcon } from "@/ui/components/icons";
import { ui } from "@/ui/styles";

export const dynamic = "force-dynamic";
async function requireActor() {
  try {
    return await getAuthenticationRuntime().api.requireIdentity(
      await readSessionContext(),
    );
  } catch (error) {
    if (error instanceof DomainError && error.code === "AUTHENTICATION_ERROR")
      redirect("/login");
    throw error;
  }
}

export default async function AccountPage() {
  const { user } = await requireActor();
  const viewer = { displayName: user.displayName, username: user.username };
  const joined = user.createdAt.toLocaleDateString("en", {
    month: "long",
    year: "numeric",
  });
  return (
    <AppShell user={viewer} active="feed">
      <h1 className="sr-only">Home</h1>
      <section
        aria-label="Your profile"
        className={`${ui.card} mb-6 overflow-hidden`}
      >
        <div aria-hidden="true" className="h-24 border-b border-line bg-accent-soft sm:h-28" />
        <div className="px-5 pb-5 sm:px-6">
          <div className="flex items-start justify-between gap-4">
            {/* Opaque backing: dark-mode avatar tints are translucent and
                would otherwise show the banner's border through them. */}
            <span className="relative -mt-12 rounded-full bg-surface ring-4 ring-surface">
              <Avatar
                displayName={user.displayName}
                username={user.username}
                size="xl"
              />
            </span>
            <div className="flex flex-wrap justify-end gap-2 pt-4">
              <Link href="/friends" className={ui.secondary}>
                <UsersIcon className="size-4" />
                Friends
              </Link>
              <Link href="/messages" className={ui.secondary}>
                <MessageIcon className="size-4" />
                Messages
              </Link>
            </div>
          </div>
          <p className="mt-3 text-xl font-extrabold tracking-tight [overflow-wrap:anywhere] sm:text-2xl">
            {user.displayName}
          </p>
          <p className="text-muted">@{user.username}</p>
          <p className="mt-3 flex items-center gap-1.5 text-sm text-muted">
            <CalendarIcon className="size-4" />
            Joined {joined}
          </p>
        </div>
      </section>
      <FeedPanel viewer={viewer} />
    </AppShell>
  );
}
