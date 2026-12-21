"use client";

import { useRef, useState, useTransition } from "react";
import { CheckCircle2, FileUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/fields";
import { Alert } from "@/components/ui/states";
import { applyAction } from "@/actions/public";
import { formatBytes } from "@/lib/utils";

export function ApplyForm({ jobId, jobTitle, maxMb }: { jobId: string; jobTitle: string; maxMb: number }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  if (done) {
    return (
      <div className="rounded-xl border border-[#b9dcc2] bg-ok-bg p-6 text-center" role="status">
        <CheckCircle2 className="mx-auto size-10 text-[#2e8a4e]" aria-hidden />
        <h3 className="mt-3 text-lg font-semibold text-ok-fg">Application received</h3>
        <p className="mt-1 text-sm text-ok-fg/90">Thank you for applying for {jobTitle}. We will contact you if your profile matches the role.</p>
      </div>
    );
  }

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setFields({});
    const form = new FormData(e.currentTarget);
    if (!file) { setFields({ resume: "Attach your resume." }); return; }
    if (file.size > maxMb * 1024 * 1024) { setFields({ resume: `File is larger than ${maxMb} MB.` }); return; }
    form.set("resume", file);
    start(async () => {
      const res = await applyAction(form);
      if (res.ok) setDone(true);
      else { setError(res.error); setFields(res.fieldErrors ?? {}); }
    });
  };

  return (
    <form ref={formRef} onSubmit={submit} className="space-y-4" noValidate>
      <input type="hidden" name="jobId" value={jobId} />
      {error && <Alert tone="danger">{error}</Alert>}
      <Field label="Full name" htmlFor="applicantName" error={fields.applicantName} required><Input id="applicantName" name="applicantName" autoComplete="name" required aria-invalid={!!fields.applicantName} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="E-mail" htmlFor="email" error={fields.email} required><Input id="email" name="email" type="email" autoComplete="email" required aria-invalid={!!fields.email} /></Field>
        <Field label="Mobile number" htmlFor="phone" error={fields.phone} required><Input id="phone" name="phone" type="tel" autoComplete="tel" required aria-invalid={!!fields.phone} /></Field>
      </div>
      <Field label="Cover note (optional)" htmlFor="coverNote" error={fields.coverNote}><Textarea id="coverNote" name="coverNote" rows={4} /></Field>
      <Field label="Resume" htmlFor="resume" error={fields.resume} required hint={`PDF, DOC or DOCX, up to ${maxMb} MB`}>
        <label htmlFor="resume" className="flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border border-dashed border-line-strong bg-paper px-4 py-3 text-sm hover:border-forest-400 hover:bg-forest-50/50">
          <FileUp className="size-5 text-forest-600" aria-hidden />
          <span className="min-w-0 flex-1 truncate">{file ? <>{file.name} <span className="text-ink-muted">({formatBytes(file.size)})</span></> : "Choose a file…"}</span>
        </label>
        <input id="resume" type="file" className="sr-only" accept=".pdf,.doc,.docx,application/pdf" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      </Field>
      <Button type="submit" size="lg" loading={pending}>Submit application</Button>
    </form>
  );
}
