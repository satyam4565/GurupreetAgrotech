"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Field, Input, aria } from "@/components/ui/fields";
import { Alert } from "@/components/ui/states";
import { acceptInviteSchema, type AcceptInviteInput } from "@/lib/validation/schemas";
import { acceptInviteAction } from "@/actions/auth";

export function AcceptInviteForm({ token }: { token: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const { register, handleSubmit, formState: { errors } } = useForm<AcceptInviteInput>({ resolver: zodResolver(acceptInviteSchema) });
  const onSubmit = handleSubmit((v) => {
    setError(null);
    start(async () => {
      const res = await acceptInviteAction(token, v);
      if (res.ok) { router.replace(res.redirectTo ?? "/admin"); router.refresh(); } else setError(res.error);
    });
  });
  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {error && <Alert tone="danger">{error}</Alert>}
      <Field label="Full name" htmlFor="name" error={errors.name?.message} required>
        <Input {...aria("name", errors.name?.message)} autoComplete="name" {...register("name")} />
      </Field>
      <Field label="Password" htmlFor="password" error={errors.password?.message} required hint="At least 10 characters, with letters and numbers">
        <Input {...aria("password", errors.password?.message, "x")} type="password" autoComplete="new-password" {...register("password")} />
      </Field>
      <Field label="Confirm password" htmlFor="confirmPassword" error={errors.confirmPassword?.message} required>
        <Input {...aria("confirmPassword", errors.confirmPassword?.message)} type="password" autoComplete="new-password" {...register("confirmPassword")} />
      </Field>
      <Button type="submit" size="lg" className="w-full" loading={pending}>Create administrator account</Button>
    </form>
  );
}
