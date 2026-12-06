import { redirect } from "next/navigation";
import { DomainError } from "@/architecture/errors/domain-error";
import { readSessionContext } from "@/components/application-api/auth-http";
import { getAuthenticationRuntime } from "@/infrastructure/composition/auth-runtime";
import { AppShell, PageHeader } from "@/ui/components/app-shell";
import { FriendsPanel } from "@/ui/components/friends-panel";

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

export default async function FriendsPage() {
  const { user } = await requireActor();
  return (
    <AppShell
      user={{ displayName: user.displayName, username: user.username }}
      active="friends"
    >
      <PageHeader
        title="Friends"
        description="Find people and grow your circle. Friendships are mutual: adding or removing someone updates both accounts."
      />
      <FriendsPanel />
    </AppShell>
  );
}
