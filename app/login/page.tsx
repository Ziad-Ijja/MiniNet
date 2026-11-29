import Link from "next/link";
import { AuthForm } from "@/ui/components/auth-form";
import { AuthShell } from "@/ui/components/auth-shell";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ registered?: string }>;
}) {
  const { registered } = await searchParams;
  return (
    <AuthShell>
      <h1 className="text-4xl font-bold tracking-tight">Good to see you.</h1>
      <p className="mt-4 leading-relaxed text-muted">
        Log in to your MiniNet account.
      </p>
      {registered === "1" && (
        <p
          role="status"
          className="mt-6 rounded-lg border border-line bg-white p-4 text-sm"
        >
          Your account is ready. Log in to continue.
        </p>
      )}
      <AuthForm mode="login" />
      <p className="mt-7 text-sm text-muted">
        New here?{" "}
        <Link
          href="/register"
          className="font-semibold text-accent underline underline-offset-4"
        >
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
}
