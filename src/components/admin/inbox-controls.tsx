"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/fields";
import { Badge } from "@/components/ui/badge";
import { setContactStatusAction, updateApplicationAction } from "@/actions/admin";
import { applicationStatusMeta, contactStatusMeta } from "@/lib/status";
import type { ApplicationStatus, ContactStatus } from "@/generated/prisma/enums";

export function ApplicationStatusControl({ id, status }: { id: string; status: ApplicationStatus }) {
  const router = useRouter();
  const [val, setVal] = useState(status);
  const [pending, start] = useTransition();

  const onChange = (next: ApplicationStatus) => {
    setVal(next);
    start(async () => {
      const res = await updateApplicationAction(id, { status: next });
      if (res.ok) {
        toast.success(`Application marked as ${applicationStatusMeta[next].label}.`);
        router.refresh();
      } else {
        toast.error(res.error);
      }
    });
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        value={val}
        disabled={pending}
        onChange={(e) => onChange(e.target.value as ApplicationStatus)}
        className="h-9 w-36 text-xs"
        aria-label="Application status"
      >
        <option value="NEW">New</option>
        <option value="REVIEWING">Reviewing</option>
        <option value="SHORTLISTED">Shortlisted</option>
        <option value="REJECTED">Rejected</option>
      </Select>
      <Button asChild size="sm" variant="outline" className="rounded-full">
        <a href={`/api/applications/${id}/resume`} target="_blank" rel="noreferrer">
          <Download className="size-3.5" /> Resume
        </a>
      </Button>
    </div>
  );
}

export function ContactStatusControl({ id, status }: { id: string; status: ContactStatus }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const meta = contactStatusMeta[status];

  const update = (next: ContactStatus) => {
    start(async () => {
      const res = await setContactStatusAction(id, next);
      if (res.ok) {
        toast.success(`Message marked as ${contactStatusMeta[next].label}.`);
        router.refresh();
      } else {
        toast.error(res.error);
      }
    });
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Badge tone={meta.tone}>{meta.label}</Badge>
      {status === "NEW" && (
        <Button size="sm" variant="outline" className="rounded-full" disabled={pending} onClick={() => update("READ")}>
          Mark read
        </Button>
      )}
      {status !== "RESOLVED" && (
        <Button size="sm" variant="secondary" className="rounded-full" disabled={pending} onClick={() => update("RESOLVED")}>
          Resolve
        </Button>
      )}
    </div>
  );
}
