import Link from "next/link";
import { AuthForm } from "@/ui/components/auth-form";
import { AuthShell } from "@/ui/components/auth-shell";

export default function RegisterPage() {
  return (
    <AuthShell>
      <h1 className="text-4xl font-bold tracking-tight">
        A place for your people.
      </h1>
      <p className="mt-4 leading-relaxed text-muted">
        Create your MiniNet account.
      </p>
      <AuthForm mode="register" />
      <p className="mt-7 text-sm text-muted">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-semibold text-accent underline underline-offset-4"
        >
          Log in
        </Link>
      </p>
    </AuthShell>
  );
}
