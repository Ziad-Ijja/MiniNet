import Link from "next/link";
import { redirect } from "next/navigation";
import { DomainError } from "@/architecture/errors/domain-error";
import { readSessionContext } from "@/components/application-api/auth-http";
import { getAuthenticationRuntime } from "@/infrastructure/composition/auth-runtime";
import { AuthShell } from "@/ui/components/auth-shell";
import { MessagesPanel } from "@/ui/components/messages-panel";

export const dynamic = "force-dynamic";
export default async function MessagesPage() {
  let actor;
  try {
    actor = await getAuthenticationRuntime().api.requireIdentity(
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
        <Link href="/feed">Open your feed</Link>
        <Link href="/friends">Manage friends</Link>
      </nav>
      <h1 className="mt-8 text-4xl font-bold tracking-tight">
        A private word.
      </h1>
      <p className="mt-4 max-w-xl leading-relaxed text-muted">
        Start a conversation, send a reply and pick up where you left off.
      </p>
      <MessagesPanel ownId={actor.user.id} />
    </AuthShell>
  );
}
