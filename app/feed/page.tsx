import Link from "next/link";
import { redirect } from "next/navigation";
import { DomainError } from "@/architecture/errors/domain-error";
import { readSessionContext } from "@/components/application-api/auth-http";
import { getAuthenticationRuntime } from "@/infrastructure/composition/auth-runtime";
import { AuthShell } from "@/ui/components/auth-shell";
import { FeedPanel } from "@/ui/components/feed-panel";
import { LogoutButton } from "@/ui/components/logout-button";

export const dynamic = "force-dynamic";
export default async function FeedPage() {
  try {
    await getAuthenticationRuntime().api.requireIdentity(
      await readSessionContext(),
    );
  } catch (error) {
    if (error instanceof DomainError && error.code === "AUTHENTICATION_ERROR")
      redirect("/login");
    throw error;
  }
  return (
    <AuthShell wide>
      <nav
        aria-label="Your MiniNet"
        className="flex flex-wrap items-center gap-5 text-sm font-semibold text-accent"
      >
        <Link href="/account">Your account</Link>
        <Link href="/friends">Manage friends</Link>
        <Link href="/messages">Messages</Link>
        <LogoutButton />
      </nav>
      <h1 className="mt-8 text-4xl font-bold tracking-tight">
        From your friends.
      </h1>
      <p className="mt-4 max-w-xl leading-relaxed text-muted">
        Small updates, familiar faces. Share something and catch up with the
        people you have added.
      </p>
      <FeedPanel />
    </AuthShell>
  );
}
