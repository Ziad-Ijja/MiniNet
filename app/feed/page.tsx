import { redirect } from "next/navigation";
import { DomainError } from "@/architecture/errors/domain-error";
import { readSessionContext } from "@/components/application-api/auth-http";
import { getAuthenticationRuntime } from "@/infrastructure/composition/auth-runtime";
import { AppShell, PageHeader } from "@/ui/components/app-shell";
import { FeedPanel } from "@/ui/components/feed-panel";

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

export default async function FeedPage() {
  const { user } = await requireActor();
  const viewer = { displayName: user.displayName, username: user.username };
  return (
    <AppShell user={viewer} active="feed">
      <div className="mb-6">
        <PageHeader
          title="Your feed"
          description="Your posts and the latest from your friends."
        />
      </div>
      <FeedPanel viewer={viewer} />
    </AppShell>
  );
}
