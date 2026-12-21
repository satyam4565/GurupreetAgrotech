"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea, aria } from "@/components/ui/fields";
import { Alert } from "@/components/ui/states";
import { BUSINESS_TYPES, INDIAN_STATES } from "@/lib/config/company";
import { registerSchema, type RegisterInput } from "@/lib/validation/schemas";
import { registerAction } from "@/actions/auth";

export function RegisterForm() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const { register, handleSubmit, setError: setFieldError, formState: { errors } } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { businessType: undefined, state: undefined },
  });

  const onSubmit = handleSubmit((values) => {
    setError(null);
    start(async () => {
      const res = await registerAction(values);
      if (res.ok) {
        router.replace(res.redirectTo ?? "/portal");
        router.refresh();
        return;
      }
      setError(res.error);
      for (const [k, v] of Object.entries(res.fieldErrors ?? {})) setFieldError(k as keyof RegisterInput, { message: v });
    });
  });
  const e = (k: keyof RegisterInput) => errors[k]?.message as string | undefined;

  return (
    <form onSubmit={onSubmit} className="space-y-6" noValidate>
      {error && <Alert tone="danger">{error}</Alert>}

      <fieldset className="space-y-4">
        <legend className="mb-1 text-sm font-semibold text-forest-800">Your account</legend>
        <Field label="Full name" htmlFor="name" error={e("name")} required>
          <Input {...aria("name", e("name"))} autoComplete="name" {...register("name")} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="E-mail address" htmlFor="email" error={e("email")} required>
            <Input {...aria("email", e("email"))} type="email" autoComplete="email" inputMode="email" {...register("email")} />
          </Field>
          <Field label="Mobile number" htmlFor="phone" error={e("phone")} required hint="10-digit Indian mobile number">
            <Input {...aria("phone", e("phone"), "x")} type="tel" autoComplete="tel" inputMode="tel" {...register("phone")} />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Password" htmlFor="password" error={e("password")} required hint="At least 10 characters, with letters and numbers">
            <Input {...aria("password", e("password"), "x")} type="password" autoComplete="new-password" {...register("password")} />
          </Field>
          <Field label="Confirm password" htmlFor="confirmPassword" error={e("confirmPassword")} required>
            <Input {...aria("confirmPassword", e("confirmPassword"))} type="password" autoComplete="new-password" {...register("confirmPassword")} />
          </Field>
        </div>
      </fieldset>

      <fieldset className="space-y-4">
        <legend className="mb-1 text-sm font-semibold text-forest-800">Your business</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Business name" htmlFor="businessName" error={e("businessName")} required>
            <Input {...aria("businessName", e("businessName"))} autoComplete="organization" {...register("businessName")} />
          </Field>
          <Field label="Business type" htmlFor="businessType" error={e("businessType")} required>
            <Select {...aria("businessType", e("businessType"))} defaultValue="" {...register("businessType")}>
              <option value="" disabled>Select…</option>
              {BUSINESS_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </Select>
          </Field>
        </div>
        <Field label="GSTIN (optional)" htmlFor="gstin" error={e("gstin")} hint="15-character GST number, if registered">
          <Input {...aria("gstin", e("gstin"), "x")} autoCapitalize="characters" maxLength={15} {...register("gstin")} />
        </Field>
        <Field label="Address" htmlFor="address" error={e("address")} required>
          <Textarea {...aria("address", e("address"))} rows={2} autoComplete="street-address" {...register("address")} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="City" htmlFor="city" error={e("city")} required>
            <Input {...aria("city", e("city"))} autoComplete="address-level2" {...register("city")} />
          </Field>
          <Field label="State" htmlFor="state" error={e("state")} required>
            <Select {...aria("state", e("state"))} defaultValue="" autoComplete="address-level1" {...register("state")}>
              <option value="" disabled>Select…</option>
              {INDIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
            </Select>
          </Field>
          <Field label="PIN code" htmlFor="pincode" error={e("pincode")} required>
            <Input {...aria("pincode", e("pincode"))} inputMode="numeric" maxLength={6} autoComplete="postal-code" {...register("pincode")} />
          </Field>
        </div>
      </fieldset>

      <Button type="submit" size="lg" className="w-full" loading={pending}>Create account</Button>
      <p className="text-center text-sm text-ink-muted">
        Already registered? <Link href="/login" className="font-medium text-forest-700 hover:underline">Sign in</Link>
      </p>
    </form>
  );
}
