"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { KeyRound, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Select, aria } from "@/components/ui/fields";
import { Alert } from "@/components/ui/states";
import { BUSINESS_TYPES, INDIAN_STATES } from "@/lib/config/company";
import {
  changePasswordSchema,
  profileFieldsSchema,
  type ChangePasswordInput,
  type ProfileInput,
} from "@/lib/validation/schemas";
import { changePasswordAction, updateProfileAction } from "@/actions/auth";

export function ProfileForms({
  email,
  initial,
}: {
  email: string;
  initial: ProfileInput;
}) {
  const router = useRouter();
  const [pPending, startProfile] = useTransition();
  const [pError, setPError] = useState<string | null>(null);

  const profileForm = useForm<ProfileInput>({
    resolver: zodResolver(profileFieldsSchema),
    defaultValues: initial,
  });

  const onSaveProfile = profileForm.handleSubmit((data) => {
    setPError(null);
    startProfile(async () => {
      const res = await updateProfileAction(data);
      if (res.ok) {
        toast.success("Profile updated.");
        router.refresh();
      } else {
        setPError(res.error);
      }
    });
  });

  const [pwPending, startPw] = useTransition();
  const [pwError, setPwError] = useState<string | null>(null);

  const pwForm = useForm<ChangePasswordInput>({
    resolver: zodResolver(changePasswordSchema),
  });

  const onSavePassword = pwForm.handleSubmit((data) => {
    setPwError(null);
    startPw(async () => {
      const res = await changePasswordAction(data);
      if (res.ok) {
        toast.success("Password changed.");
        pwForm.reset();
      } else {
        setPwError(res.error);
      }
    });
  });

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <Card className="lg:col-span-7">
        <CardHeader>
          <CardTitle>Business and contact details</CardTitle>
          <CardDescription>Signed in as {email}</CardDescription>
        </CardHeader>
        <CardBody>
          <form onSubmit={onSaveProfile} className="space-y-4" noValidate>
            {pError && <Alert tone="danger">{pError}</Alert>}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name" htmlFor="p-name" error={profileForm.formState.errors.name?.message} required>
                <Input {...aria("p-name", profileForm.formState.errors.name?.message)} {...profileForm.register("name")} />
              </Field>
              <Field label="Mobile number" htmlFor="p-phone" error={profileForm.formState.errors.phone?.message} required>
                <Input {...aria("p-phone", profileForm.formState.errors.phone?.message)} type="tel" {...profileForm.register("phone")} />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Business name" htmlFor="p-biz" error={profileForm.formState.errors.businessName?.message} required>
                <Input {...aria("p-biz", profileForm.formState.errors.businessName?.message)} {...profileForm.register("businessName")} />
              </Field>
              <Field label="Business type" htmlFor="p-type" error={profileForm.formState.errors.businessType?.message} required>
                <Select {...aria("p-type", profileForm.formState.errors.businessType?.message)} {...profileForm.register("businessType")}>
                  {BUSINESS_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </Select>
              </Field>
            </div>
            <Field label="GSTIN (optional)" htmlFor="p-gstin" error={profileForm.formState.errors.gstin?.message}>
              <Input {...aria("p-gstin", profileForm.formState.errors.gstin?.message)} {...profileForm.register("gstin")} />
            </Field>
            <Field label="Address" htmlFor="p-addr" error={profileForm.formState.errors.address?.message} required>
              <Input {...aria("p-addr", profileForm.formState.errors.address?.message)} {...profileForm.register("address")} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="City" htmlFor="p-city" error={profileForm.formState.errors.city?.message} required>
                <Input {...aria("p-city", profileForm.formState.errors.city?.message)} {...profileForm.register("city")} />
              </Field>
              <Field label="State" htmlFor="p-state" error={profileForm.formState.errors.state?.message} required>
                <Select {...aria("p-state", profileForm.formState.errors.state?.message)} {...profileForm.register("state")}>
                  {INDIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
                </Select>
              </Field>
              <Field label="PIN code" htmlFor="p-pin" error={profileForm.formState.errors.pincode?.message} required>
                <Input {...aria("p-pin", profileForm.formState.errors.pincode?.message)} {...profileForm.register("pincode")} />
              </Field>
            </div>
            <Button type="submit" className="rounded-full px-6" loading={pPending}>
              <Save /> Save changes
            </Button>
          </form>
        </CardBody>
      </Card>

      <Card className="h-fit lg:col-span-5">
        <CardHeader>
          <CardTitle>Change password</CardTitle>
          <CardDescription>Use at least 10 characters with letters and numbers.</CardDescription>
        </CardHeader>
        <CardBody>
          <form onSubmit={onSavePassword} className="space-y-4" noValidate>
            {pwError && <Alert tone="danger">{pwError}</Alert>}
            <Field label="Current password" htmlFor="pw-cur" error={pwForm.formState.errors.currentPassword?.message} required>
              <Input {...aria("pw-cur", pwForm.formState.errors.currentPassword?.message)} type="password" {...pwForm.register("currentPassword")} />
            </Field>
            <Field label="New password" htmlFor="pw-new" error={pwForm.formState.errors.newPassword?.message} required>
              <Input {...aria("pw-new", pwForm.formState.errors.newPassword?.message)} type="password" {...pwForm.register("newPassword")} />
            </Field>
            <Field label="Confirm new password" htmlFor="pw-conf" error={pwForm.formState.errors.confirmPassword?.message} required>
              <Input {...aria("pw-conf", pwForm.formState.errors.confirmPassword?.message)} type="password" {...pwForm.register("confirmPassword")} />
            </Field>
            <Button type="submit" variant="outline" className="rounded-full px-6" loading={pwPending}>
              <KeyRound /> Update password
            </Button>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
