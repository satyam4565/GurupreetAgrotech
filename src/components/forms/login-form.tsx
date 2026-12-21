"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, aria } from "@/components/ui/fields";
import { Alert } from "@/components/ui/states";
import { loginSchema, type LoginInput } from "@/lib/validation/schemas";
import { loginAction } from "@/actions/auth";

export function LoginForm({ next }: { next?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [show, setShow] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });

  const onSubmit = handleSubmit((values) => {
    setError(null);
    start(async () => {
      const res = await loginAction(values, next);
      if (res.ok) {
        router.replace(res.redirectTo ?? "/");
        router.refresh();
      } else setError(res.error);
    });
  });

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {error && <Alert tone="danger">{error}</Alert>}
      <Field label="E-mail address" htmlFor="email" error={errors.email?.message} required>
        <Input {...aria("email", errors.email?.message)} type="email" autoComplete="email" inputMode="email" autoFocus {...register("email")} />
      </Field>
      <Field label="Password" htmlFor="password" error={errors.password?.message} required>
        <div className="relative">
          <Input {...aria("password", errors.password?.message)} type={show ? "text" : "password"} autoComplete="current-password" className="pr-11" {...register("password")} />
          <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"}
            className="absolute right-1 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-md text-ink-muted hover:text-ink">
            {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
      </Field>
      <Button type="submit" size="lg" className="w-full" loading={pending}>Sign in</Button>
      <p className="text-center text-sm text-ink-muted">
        New customer or dealer?{" "}
        <Link href="/register" className="font-medium text-forest-700 hover:underline">Create an account</Link>
      </p>
    </form>
  );
}
