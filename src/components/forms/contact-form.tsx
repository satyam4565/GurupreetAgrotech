"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea, aria } from "@/components/ui/fields";
import { Alert } from "@/components/ui/states";
import { contactSchema, type ContactInput } from "@/lib/validation/schemas";
import { contactAction } from "@/actions/public";

export function ContactForm() {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const { register, handleSubmit, reset, formState: { errors } } = useForm<ContactInput>({
    resolver: zodResolver(contactSchema),
    mode: "onTouched",
  });
  const onSubmit = handleSubmit((v) => {
    setError(null);
    start(async () => {
      const res = await contactAction(v);
      if (res.ok) { setSent(true); reset(); } else setError(res.error);
    });
  });

  if (sent) {
    return (
      <div className="rounded-2xl border border-[#b9dcc2] bg-ok-bg p-8 text-center" role="status">
        <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-paper text-[#2e8a4e] shadow-card">
          <CheckCircle2 className="size-6" aria-hidden />
        </span>
        <h3 className="mt-4 font-display text-2xl text-ok-fg">Message sent</h3>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ok-fg/90">
          Thank you. The company will get back to you using the e-mail or phone number you provided.
        </p>
        <Button variant="outline" className="mt-6 rounded-full bg-paper" onClick={() => setSent(false)}>
          Send another message
        </Button>
      </div>
    );
  }
  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate>
      {error && <Alert tone="danger">{error}</Alert>}
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Name" htmlFor="name" error={errors.name?.message} required>
          <Input {...aria("name", errors.name?.message)} placeholder="Your full name" autoComplete="name" {...register("name")} />
        </Field>
        <Field label="E-mail" htmlFor="email" error={errors.email?.message} required>
          <Input {...aria("email", errors.email?.message)} type="email" placeholder="you@business.com" autoComplete="email" {...register("email")} />
        </Field>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Phone (optional)" htmlFor="phone" error={errors.phone?.message}>
          <Input {...aria("phone", errors.phone?.message)} type="tel" placeholder="+91 98765 43210" autoComplete="tel" {...register("phone")} />
        </Field>
        <Field label="Subject" htmlFor="subject" error={errors.subject?.message} required>
          <Input {...aria("subject", errors.subject?.message)} placeholder="How can we help?" {...register("subject")} />
        </Field>
      </div>
      <Field label="Message" htmlFor="message" error={errors.message?.message} required>
        <Textarea {...aria("message", errors.message?.message)} rows={6} placeholder="Share details about your question or authorization request..." {...register("message")} />
      </Field>
      <div className="pt-1">
        <Button type="submit" size="lg" className="rounded-full px-7" loading={pending}>
          <Send className="size-4" aria-hidden />
          Send message
        </Button>
      </div>
    </form>
  );
}
