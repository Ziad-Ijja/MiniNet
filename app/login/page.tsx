import Link from "next/link";
import { AuthForm } from "@/ui/components/auth-form";
import { AuthShell } from "@/ui/components/auth-shell";
import { CheckIcon } from "@/ui/components/icons";
import { ui } from "@/ui/styles";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ registered?: string }>;
}) {
  const { registered } = await searchParams;
  return (
    <AuthShell>
      <h1 className="text-3xl font-extrabold tracking-tight">Welcome back</h1>
      <p className="mt-2 text-muted">Log in to catch up with your friends.</p>
      {registered === "1" && (
        <p
          role="status"
          className="mt-6 flex items-center gap-2 rounded-xl border border-success/20 bg-success-soft p-4 text-sm font-medium text-success"
        >
          <CheckIcon className="size-4" />
          Your account is ready. Log in to continue.
        </p>
      )}
      <div className="mt-8">
        <AuthForm mode="login" />
      </div>
      <div className="mt-8 flex items-center gap-3 text-xs text-subtle">
        <span className="h-px flex-1 bg-line" />
        New to MiniNet?
        <span className="h-px flex-1 bg-line" />
      </div>
      <Link href="/register" className={`${ui.secondary} mt-4 min-h-12 w-full text-base`}>
        Create an account
      </Link>
    </AuthShell>
  );
}
