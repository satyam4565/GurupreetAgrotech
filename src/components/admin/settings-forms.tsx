"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Copy, Loader2, MailPlus, Save, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Textarea } from "@/components/ui/fields";
import { Alert } from "@/components/ui/states";
import { Badge } from "@/components/ui/badge";
import {
  inviteAdminAction,
  revokeInvitationAction,
  savePageAction,
  updateSettingsAction,
  uploadLogoAction,
} from "@/actions/admin";
import { UserActiveToggle } from "@/components/admin/user-toggle";

export function SettingsForms({
  initialSettings,
  hasLogo,
  admins,
  invitations,
  currentAdminId,
  privacy,
  terms,
}: {
  initialSettings: {
    companyName: string;
    tagline: string;
    contactEmail: string;
    contactPhone: string;
    addressLine: string;
    requirePrimaryBill: boolean;
    certificateValidityDays: string;
    signatoryName: string;
    signatoryTitle: string;
    notifyAdminsOnNewCustomer: boolean;
  };
  hasLogo: boolean;
  admins: { id: string; name: string; email: string; isActive: boolean }[];
  invitations: { id: string; email: string; expiresLabel: string }[];
  currentAdminId: string;
  privacy: { title: string; body: string };
  terms: { title: string; body: string };
}) {
  const router = useRouter();
  const [s, setS] = useState(initialSettings);
  const [sPending, startS] = useTransition();
  const [sErr, setSErr] = useState<string | null>(null);

  const [logoUploading, setLogoUploading] = useState(false);
  const logoRef = useRef<HTMLInputElement>(null);

  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [iPending, startI] = useTransition();

  const [priv, setPriv] = useState(privacy);
  const [term, setTerm] = useState(terms);
  const [lPending, startL] = useTransition();

  const onSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    setSErr(null);
    startS(async () => {
      const res = await updateSettingsAction(s);
      if (res.ok) {
        toast.success("Company settings saved.");
        router.refresh();
      } else {
        setSErr(res.error);
      }
    });
  };

  const onUploadLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoUploading(true);
    try {
      const fd = new FormData();
      fd.append("logo", file);
      const res = await uploadLogoAction(fd);
      if (res.ok) {
        toast.success("Company logo updated.");
        router.refresh();
      } else {
        toast.error(res.error);
      }
    } finally {
      setLogoUploading(false);
      if (logoRef.current) logoRef.current.value = "";
    }
  };

  const onInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    startI(async () => {
      const res = await inviteAdminAction({ email: inviteEmail.trim() });
      if (res.ok) {
        setInviteLink(res.data.link);
        setInviteEmail("");
        toast.success("Invitation created.");
        router.refresh();
      } else {
        toast.error(res.error);
      }
    });
  };

  const onRevoke = (id: string) => {
    startI(async () => {
      const res = await revokeInvitationAction(id);
      if (res.ok) {
        toast.success("Invitation revoked.");
        router.refresh();
      } else {
        toast.error(res.error);
      }
    });
  };

  const onSaveLegal = (slug: "privacy" | "terms") => {
    const data = slug === "privacy" ? priv : term;
    startL(async () => {
      const res = await savePageAction({ slug, title: data.title, body: data.body });
      if (res.ok) {
        toast.success(`${data.title} saved.`);
        router.refresh();
      } else {
        toast.error(res.error);
      }
    });
  };

  return (
    <div className="space-y-8">
      {/* Company settings */}
      <form onSubmit={onSaveSettings} noValidate>
        <Card>
          <CardHeader>
            <CardTitle>Company profile and authorization rules</CardTitle>
            <CardDescription>Displayed on the public website, contact page, and generated authorization certificates.</CardDescription>
          </CardHeader>
          <CardBody className="space-y-5">
            {sErr && <Alert tone="danger">{sErr}</Alert>}
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Company legal name" htmlFor="s-name" required>
                <Input id="s-name" value={s.companyName} onChange={(e) => setS({ ...s, companyName: e.target.value })} />
              </Field>
              <Field label="Tagline (optional)" htmlFor="s-tag">
                <Input id="s-tag" value={s.tagline} onChange={(e) => setS({ ...s, tagline: e.target.value })} />
              </Field>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Public contact e-mail" htmlFor="s-email">
                <Input id="s-email" type="email" value={s.contactEmail} onChange={(e) => setS({ ...s, contactEmail: e.target.value })} />
              </Field>
              <Field label="Public phone number" htmlFor="s-phone">
                <Input id="s-phone" value={s.contactPhone} onChange={(e) => setS({ ...s, contactPhone: e.target.value })} />
              </Field>
            </div>
            <Field label="Registered office address" htmlFor="s-addr">
              <Input id="s-addr" value={s.addressLine} onChange={(e) => setS({ ...s, addressLine: e.target.value })} />
            </Field>
            <div className="grid gap-5 sm:grid-cols-3">
              <Field label="Signatory name (on PDF)" htmlFor="s-sig">
                <Input id="s-sig" value={s.signatoryName} onChange={(e) => setS({ ...s, signatoryName: e.target.value })} />
              </Field>
              <Field label="Signatory title" htmlFor="s-sigt">
                <Input id="s-sigt" value={s.signatoryTitle} onChange={(e) => setS({ ...s, signatoryTitle: e.target.value })} placeholder="e.g. Director" />
              </Field>
              <Field label="Certificate validity (days)" htmlFor="s-days" hint="Leave blank for no expiry">
                <Input id="s-days" inputMode="numeric" value={s.certificateValidityDays} onChange={(e) => setS({ ...s, certificateValidityDays: e.target.value })} />
              </Field>
            </div>
            <div className="space-y-2.5 pt-1">
              <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink">
                <input
                  type="checkbox"
                  checked={s.requirePrimaryBill}
                  onChange={(e) => setS({ ...s, requirePrimaryBill: e.target.checked })}
                  className="size-4 rounded border-line-strong text-forest-800"
                />
                Require a Bill, Invoice or Quotation upload before a request can be submitted
              </label>
              <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink">
                <input
                  type="checkbox"
                  checked={s.notifyAdminsOnNewCustomer}
                  onChange={(e) => setS({ ...s, notifyAdminsOnNewCustomer: e.target.checked })}
                  className="size-4 rounded border-line-strong text-forest-800"
                />
                Notify administrators when a new customer registers
              </label>
            </div>
            <Button type="submit" size="lg" className="rounded-full px-7" loading={sPending}>
              <Save /> Save settings
            </Button>
          </CardBody>
        </Card>
      </form>

      {/* Logo upload */}
      <Card>
        <CardHeader>
          <CardTitle>Company logo</CardTitle>
          <CardDescription>PNG or JPG (up to 2 MB). Shown in the header, footer, and PDF certificates.</CardDescription>
        </CardHeader>
        <CardBody className="flex flex-wrap items-center gap-4">
          {hasLogo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src="/api/media/logo" alt="Company logo" className="size-12 rounded-lg border border-line object-contain p-1" />
          )}
          <input ref={logoRef} type="file" accept=".png,.jpg,.jpeg,image/png,image/jpeg" onChange={onUploadLogo} className="sr-only" />
          <Button type="button" variant="outline" disabled={logoUploading} onClick={() => logoRef.current?.click()}>
            {logoUploading ? <Loader2 className="animate-spin" /> : <Upload />}
            {hasLogo ? "Replace logo" : "Upload logo"}
          </Button>
        </CardBody>
      </Card>

      {/* Admin team & invitations */}
      <Card>
        <CardHeader>
          <CardTitle>Administrators</CardTitle>
          <CardDescription>Invite additional company administrators. Invitations expire in 7 days.</CardDescription>
        </CardHeader>
        <CardBody className="space-y-6">
          <form onSubmit={onInvite} className="flex flex-col gap-3 sm:flex-row">
            <Input
              type="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="colleague@company.com"
              aria-label="Administrator e-mail"
              className="sm:max-w-sm"
            />
            <Button type="submit" className="rounded-full" loading={iPending}>
              <MailPlus /> Invite admin
            </Button>
          </form>

          {inviteLink && (
            <Alert tone="success" title="Invitation link generated">
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <code className="break-all rounded bg-paper px-2 py-1 text-xs">{inviteLink}</code>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    navigator.clipboard.writeText(inviteLink);
                    toast.success("Copied invite link.");
                  }}
                >
                  <Copy className="size-3.5" /> Copy
                </Button>
              </div>
            </Alert>
          )}

          {invitations.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">Pending invitations</p>
              <ul className="divide-y divide-line rounded-xl border border-line">
                {invitations.map((inv) => (
                  <li key={inv.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                    <div>
                      <p className="font-medium text-ink">{inv.email}</p>
                      <p className="text-xs text-ink-muted">Expires {inv.expiresLabel}</p>
                    </div>
                    <Button type="button" size="sm" variant="ghost" disabled={iPending} onClick={() => onRevoke(inv.id)}>
                      <Trash2 className="size-4 text-[#a63a2c]" />
                    </Button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-muted">Admin accounts</p>
            <ul className="divide-y divide-line rounded-xl border border-line">
              {admins.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
                  <div>
                    <p className="font-medium text-ink">{a.name} {a.id === currentAdminId && <span className="text-xs text-ink-muted">(you)</span>}</p>
                    <p className="text-xs text-ink-muted">{a.email}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={a.isActive ? "success" : "neutral"}>{a.isActive ? "Active" : "Inactive"}</Badge>
                    {a.id !== currentAdminId && <UserActiveToggle userId={a.id} isActive={a.isActive} />}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </CardBody>
      </Card>

      {/* Legal pages */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Privacy Policy</CardTitle></CardHeader>
          <CardBody className="space-y-4">
            <Field label="Title" htmlFor="priv-title">
              <Input id="priv-title" value={priv.title} onChange={(e) => setPriv({ ...priv, title: e.target.value })} />
            </Field>
            <Field label="Content" htmlFor="priv-body">
              <Textarea id="priv-body" rows={8} value={priv.body} onChange={(e) => setPriv({ ...priv, body: e.target.value })} />
            </Field>
            <Button type="button" variant="outline" className="rounded-full" loading={lPending} onClick={() => onSaveLegal("privacy")}>
              <Save /> Save Privacy Policy
            </Button>
          </CardBody>
        </Card>

        <Card>
          <CardHeader><CardTitle>Terms and Conditions</CardTitle></CardHeader>
          <CardBody className="space-y-4">
            <Field label="Title" htmlFor="term-title">
              <Input id="term-title" value={term.title} onChange={(e) => setTerm({ ...term, title: e.target.value })} />
            </Field>
            <Field label="Content" htmlFor="term-body">
              <Textarea id="term-body" rows={8} value={term.body} onChange={(e) => setTerm({ ...term, body: e.target.value })} />
            </Field>
            <Button type="button" variant="outline" className="rounded-full" loading={lPending} onClick={() => onSaveLegal("terms")}>
              <Save /> Save Terms
            </Button>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
