import type { Metadata } from "next";
import Link from "next/link";
import { AcceptInviteForm } from "@/components/forms/accept-invite-form";
import { Alert } from "@/components/ui/states";
import { getValidInvitation } from "@/lib/services/accounts";

export const metadata: Metadata = { title: "Accept invitation", robots: { index: false } };

export default async function AcceptInvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const inv = await getValidInvitation(token);
  if (!inv) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Invitation not valid</h1>
        <Alert tone="danger">This invitation link is invalid, has already been used, or has expired. Ask an administrator to send you a new one.</Alert>
        <Link href="/login" className="text-sm font-medium text-forest-700 hover:underline">Go to sign in</Link>
      </div>
    );
  }
  return (
    <div>
      <h1 className="text-2xl font-semibold">Set up your administrator account</h1>
      <p className="mb-6 mt-1 text-sm text-ink-muted">You were invited as an administrator using <strong className="text-ink">{inv.email}</strong>.</p>
      <AcceptInviteForm token={token} />
    </div>
  );
}
