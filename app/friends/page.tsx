import Link from "next/link";
import { redirect } from "next/navigation";
import { DomainError } from "@/architecture/errors/domain-error";
import { readSessionContext } from "@/components/application-api/auth-http";
import { getAuthenticationRuntime } from "@/infrastructure/composition/auth-runtime";
import { AuthShell } from "@/ui/components/auth-shell";
import { FriendsPanel } from "@/ui/components/friends-panel";

export const dynamic = "force-dynamic";
export default async function FriendsPage() {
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
      <Link href="/account" className="font-semibold text-accent">
        Back to your account
      </Link>
      <Link href="/feed" className="ml-5 font-semibold text-accent">
        Your feed
      </Link>
      <h1 className="mt-5 text-4xl font-bold tracking-tight">Your people.</h1>
      <p className="mt-4 max-w-xl leading-relaxed text-muted">
        Find familiar faces and make a connection. Friendships are mutual:
        adding or removing someone updates both accounts.
      </p>
      <FriendsPanel />
    </AuthShell>
  );
}
