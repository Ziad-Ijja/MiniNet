import { redirect } from "next/navigation";
import Link from "next/link";
import { DomainError } from "@/architecture/errors/domain-error";
import { readSessionContext } from "@/components/application-api/auth-http";
import { getAuthenticationRuntime } from "@/infrastructure/composition/auth-runtime";
import { AuthShell } from "@/ui/components/auth-shell";
import { LogoutButton } from "@/ui/components/logout-button";

export const dynamic = "force-dynamic";
export default async function AccountPage() {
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
    <AuthShell>
      <p className="text-sm font-semibold text-accent">Your account</p>
      <h1 className="mt-3 text-4xl font-bold tracking-tight [overflow-wrap:anywhere]">
        Hello, {actor.user.displayName}.
      </h1>
      <p className="mt-4 text-muted">
        You are logged in as{" "}
        <span className="font-semibold text-ink [overflow-wrap:anywhere]">
          @{actor.user.username}
        </span>
        .
      </p>
      <p className="mt-6 mb-8 leading-relaxed text-muted">
        Your MiniNet account is ready. Share updates, catch up with friends and
        manage your connections and exchange private messages.
      </p>
      <Link
        href="/friends"
        className="mb-6 inline-flex min-h-11 items-center rounded-lg bg-accent px-5 py-2 font-semibold text-white"
      >
        Manage friends
      </Link>
      <Link
        href="/feed"
        className="mb-6 ml-4 inline-flex min-h-11 items-center font-semibold text-accent"
      >
        Open your feed
      </Link>
      <Link
        href="/messages"
        className="mb-6 ml-4 inline-flex min-h-11 items-center font-semibold text-accent"
      >
        Messages
      </Link>
      <LogoutButton />
    </AuthShell>
  );
}
