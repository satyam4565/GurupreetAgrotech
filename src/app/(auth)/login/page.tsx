import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/forms/login-form";
import { getSessionUser } from "@/lib/auth/session";
import { homeFor } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const user = await getSessionUser();
  if (user) redirect(homeFor(user.role));
  const { next } = await searchParams;
  return (
    <div>
      <h1 className="text-2xl font-semibold text-ink">Sign in</h1>
      <p className="mb-6 mt-1 text-sm text-ink-muted">Customers, dealers and company administrators sign in here.</p>
      <LoginForm next={next} />
    </div>
  );
}
