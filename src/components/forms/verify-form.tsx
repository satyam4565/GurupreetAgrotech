"use client";

import { useState, useTransition } from "react";
import { BadgeCheck, CircleSlash, Clock, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/fields";
import { Alert } from "@/components/ui/states";
import { verifyAction } from "@/actions/public";
import { formatDate } from "@/lib/dates";
import type { PublicVerification } from "@/lib/services/verification";

type Result = PublicVerification | null;

export function VerifyForm({ initialRef, initialResult }: { initialRef?: string; initialResult?: Result }) {
  const [ref, setRef] = useState(initialRef ?? "");
  const [result, setResult] = useState<Result>(initialResult ?? null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResult(null);
    start(async () => {
      const res = await verifyAction(ref);
      if (res.ok) setResult(res.data); else setError(res.error);
    });
  };

  return (
    <div>
      <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row" role="search">
        <label htmlFor="ref" className="sr-only">Authorization number</label>
        <Input id="ref" value={ref} onChange={(e) => setRef(e.target.value)} placeholder="GA-AUTH-2026-000001-ABCD" className="font-mono uppercase" autoCapitalize="characters" autoComplete="off" spellCheck={false} />
        <Button type="submit" size="lg" loading={pending}><Search /> Verify</Button>
      </form>

      <div className="mt-6" aria-live="polite">
        {error && <Alert tone="danger">{error}</Alert>}
        {result && !result.found && (
          <div className="rounded-xl border border-[#efc4be] bg-bad-bg p-5 text-bad-fg">
            <div className="flex items-center gap-2 font-semibold"><CircleSlash className="size-5" aria-hidden /> No authorization found</div>
            <p className="mt-1 text-sm">We could not find that authorization number. Check it against the certificate and try again.</p>
          </div>
        )}
        {result && result.found && (
          <div className={`rounded-xl border p-5 ${result.valid ? "border-[#b9dcc2] bg-ok-bg" : "border-[#ecd7a6] bg-warn-bg"}`}>
            <div className={`flex items-center gap-2 text-lg font-semibold ${result.valid ? "text-ok-fg" : "text-warn-fg"}`}>
              {result.valid ? <BadgeCheck className="size-6" aria-hidden /> : <Clock className="size-6" aria-hidden />}
              {result.state === "VALID" ? "Valid authorization" : result.state === "EXPIRED" ? "Authorization has expired" : "Not currently authorized"}
            </div>
            <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
              <Item label="Authorization number" value={<span className="font-mono">{result.authorizationNumber}</span>} />
              <Item label="Status" value={result.state === "VALID" ? "Approved and valid" : result.state === "EXPIRED" ? "Approved, validity ended" : "Not authorized"} />
              <Item label="Product" value={result.productName} />
              <Item label="Product code" value={<span className="font-mono">{result.productCode}</span>} />
              <Item label="Issued on" value={formatDate(result.issuedAt)} />
              <Item label="Valid until" value={result.validUntil ? formatDate(result.validUntil) : "No expiry date"} />
            </dl>
            <p className="mt-4 text-xs text-ink-soft">For privacy, customer, buyer, price and document details are never shown here.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function Item({ label, value }: { label: string; value: React.ReactNode }) {
  return <div><dt className="text-xs font-medium uppercase tracking-wide text-ink-muted">{label}</dt><dd className="mt-0.5 text-ink">{value}</dd></div>;
}
