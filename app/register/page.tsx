import Link from "next/link";
import { AuthForm } from "@/ui/components/auth-form";
import { AuthShell } from "@/ui/components/auth-shell";

export default function RegisterPage() {
  return (
    <AuthShell>
      <h1 className="text-3xl font-extrabold tracking-tight">
        Create your account
      </h1>
      <p className="mt-2 text-muted">
        Join MiniNet and stay close to the people who matter.
      </p>
      <div className="mt-8">
        <AuthForm mode="register" />
      </div>
      <p className="mt-8 text-center text-sm text-muted">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-semibold text-accent underline-offset-4 hover:underline"
        >
          Log in
        </Link>
      </p>
    </AuthShell>
  );
}
