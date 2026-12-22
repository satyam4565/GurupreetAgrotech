"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/fields";
import { Alert } from "@/components/ui/states";
import { saveJobAction } from "@/actions/admin";

export type JobFormInitial = {
  id?: string;
  title: string;
  department: string;
  location: string;
  employmentType: "FULL_TIME" | "PART_TIME" | "CONTRACT" | "INTERNSHIP";
  description: string;
  requirements: string;
  closesAt: string;
  status: "OPEN" | "CLOSED";
};

export function JobForm({ initial }: { initial?: JobFormInitial }) {
  const router = useRouter();
  const [v, setV] = useState<JobFormInitial>(
    initial ?? {
      title: "",
      department: "",
      location: "",
      employmentType: "FULL_TIME",
      description: "",
      requirements: "",
      closesAt: "",
      status: "OPEN",
    },
  );
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    start(async () => {
      const res = await saveJobAction(v, initial?.id);
      if (!res.ok) {
        setError(res.error);
        if (res.fieldErrors) setFieldErrors(res.fieldErrors);
        return;
      }
      toast.success(initial?.id ? "Job posting updated." : "Job posting created.");
      router.push("/admin/jobs");
      router.refresh();
    });
  };

  return (
    <form onSubmit={onSubmit} noValidate>
      <Card>
        <CardHeader><CardTitle>{initial?.id ? "Edit job posting" : "New job posting"}</CardTitle></CardHeader>
        <CardBody className="space-y-5">
          {error && <Alert tone="danger">{error}</Alert>}
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Job title" htmlFor="job-title" error={fieldErrors.title} required>
              <Input id="job-title" value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} />
            </Field>
            <Field label="Department (optional)" htmlFor="job-dept" error={fieldErrors.department}>
              <Input id="job-dept" value={v.department} onChange={(e) => setV({ ...v, department: e.target.value })} placeholder="e.g. Sales, Operations" />
            </Field>
          </div>
          <div className="grid gap-5 sm:grid-cols-3">
            <Field label="Location" htmlFor="job-loc" error={fieldErrors.location} required>
              <Input id="job-loc" value={v.location} onChange={(e) => setV({ ...v, location: e.target.value })} placeholder="City, State" />
            </Field>
            <Field label="Employment type" htmlFor="job-type" error={fieldErrors.employmentType} required>
              <Select id="job-type" value={v.employmentType} onChange={(e) => setV({ ...v, employmentType: e.target.value as JobFormInitial["employmentType"] })}>
                <option value="FULL_TIME">Full time</option>
                <option value="PART_TIME">Part time</option>
                <option value="CONTRACT">Contract</option>
                <option value="INTERNSHIP">Internship</option>
              </Select>
            </Field>
            <Field label="Status" htmlFor="job-status" error={fieldErrors.status} required>
              <Select id="job-status" value={v.status} onChange={(e) => setV({ ...v, status: e.target.value as JobFormInitial["status"] })}>
                <option value="OPEN">Open</option>
                <option value="CLOSED">Closed</option>
              </Select>
            </Field>
          </div>
          <Field label="Closing date (optional)" htmlFor="job-closes" error={fieldErrors.closesAt}>
            <Input id="job-closes" type="date" value={v.closesAt} onChange={(e) => setV({ ...v, closesAt: e.target.value })} className="sm:max-w-xs" />
          </Field>
          <Field label="Description" htmlFor="job-desc" error={fieldErrors.description} required>
            <Textarea id="job-desc" rows={5} value={v.description} onChange={(e) => setV({ ...v, description: e.target.value })} />
          </Field>
          <Field label="Requirements (optional)" htmlFor="job-req" error={fieldErrors.requirements}>
            <Textarea id="job-req" rows={4} value={v.requirements} onChange={(e) => setV({ ...v, requirements: e.target.value })} />
          </Field>
          <Button type="submit" size="lg" className="rounded-full px-7" loading={pending}>
            <Save /> {initial?.id ? "Save changes" : "Publish job"}
          </Button>
        </CardBody>
      </Card>
    </form>
  );
}
