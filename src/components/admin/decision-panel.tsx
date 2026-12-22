"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { CheckCircle2, HelpCircle, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Textarea } from "@/components/ui/fields";
import { Alert } from "@/components/ui/states";
import { approveRequestAction, rejectRequestAction, requestInfoAction } from "@/actions/requests";

export function DecisionPanel({ requestId }: { requestId: string }) {
  const router = useRouter();
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const onApprove = () => {
    setError(null);
    start(async () => {
      const res = await approveRequestAction({ requestId, comment: comment.trim() });
      if (res.ok) {
        toast.success(
          res.data.authorizationNumber
            ? `Approved! Certificate ${res.data.authorizationNumber} issued.`
            : "Request approved.",
        );
        router.refresh();
      } else {
        setError(res.error);
      }
    });
  };

  const onReject = () => {
    setError(null);
    if (comment.trim().length < 5) {
      setError("Please enter a short rejection reason (at least 5 characters) before rejecting.");
      return;
    }
    start(async () => {
      const res = await rejectRequestAction({ requestId, reason: comment.trim() });
      if (res.ok) {
        toast.success("Request rejected.");
        router.refresh();
      } else {
        setError(res.error);
      }
    });
  };

  const onRequestInfo = () => {
    setError(null);
    if (comment.trim().length < 5) {
      setError("Please tell the customer what additional information or document is needed (at least 5 characters).");
      return;
    }
    start(async () => {
      const res = await requestInfoAction({ requestId, message: comment.trim() });
      if (res.ok) {
        toast.success("Sent request for additional information.");
        router.refresh();
      } else {
        setError(res.error);
      }
    });
  };

  return (
    <Card className="border-forest-200 bg-forest-50/40">
      <CardHeader>
        <CardTitle>Review and decide</CardTitle>
        <CardDescription>
          Approve to issue an authorization certificate immediately, ask for more information, or reject with a reason.
        </CardDescription>
      </CardHeader>
      <CardBody className="space-y-4">
        {error && <Alert tone="danger">{error}</Alert>}
        <Field
          label="Reviewer comment / reason"
          htmlFor="decision-comment"
          hint="Optional for approval. Required (at least 5 characters) when requesting information or rejecting."
        >
          <Textarea
            id="decision-comment"
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Write a note for the customer..."
          />
        </Field>
        <div className="flex flex-wrap items-center gap-2.5">
          <Button className="rounded-full px-6" loading={pending} onClick={onApprove}>
            <CheckCircle2 /> Approve & Issue Certificate
          </Button>
          <Button variant="outline" className="rounded-full" disabled={pending} onClick={onRequestInfo}>
            <HelpCircle /> Request Info
          </Button>
          <Button variant="danger" className="rounded-full" disabled={pending} onClick={onReject}>
            <XCircle /> Reject
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}
