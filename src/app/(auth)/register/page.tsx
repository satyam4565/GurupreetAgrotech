import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/forms/register-form";
import { getSessionUser } from "@/lib/auth/session";
import { homeFor } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Register" };

export default async function RegisterPage() {
  const user = await getSessionUser();
  if (user) redirect(homeFor(user.role));
  return (
    <div className="lg:max-w-xl">
      <h1 className="text-2xl font-semibold text-ink">Create your customer account</h1>
      <p className="mb-6 mt-1 text-sm text-ink-muted">
        Register once, then submit each proposed sale for the company&apos;s approval. Administrator accounts are created by invitation only.
      </p>
      <RegisterForm />
    </div>
  );
}
