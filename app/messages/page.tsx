import { redirect } from "next/navigation";
import { DomainError } from "@/architecture/errors/domain-error";
import { readSessionContext } from "@/components/application-api/auth-http";
import { getAuthenticationRuntime } from "@/infrastructure/composition/auth-runtime";
import { AppShell, PageHeader } from "@/ui/components/app-shell";
import { MessagesPanel } from "@/ui/components/messages-panel";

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

export default async function MessagesPage() {
  const { user } = await requireActor();
  return (
    <AppShell
      user={{ displayName: user.displayName, username: user.username }}
      active="messages"
    >
      <PageHeader
        title="Messages"
        description="Private conversations, visible only to you and the other person."
      />
      <MessagesPanel ownId={user.id} />
    </AppShell>
  );
}
