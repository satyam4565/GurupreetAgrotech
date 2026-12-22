import type { Metadata } from "next";
import Link from "next/link";
import { Search, Users } from "lucide-react";
import { requireAdmin } from "@/lib/auth/guards";
import { listCustomers } from "@/lib/services/customers";
import { clampPage } from "@/lib/services/query";
import { formatDate } from "@/lib/dates";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/fields";
import { Badge } from "@/components/ui/badge";
import { EmptyState, PageHeader } from "@/components/ui/states";
import { Pagination } from "@/components/ui/pagination";
import { UserActiveToggle } from "@/components/admin/user-toggle";

export const metadata: Metadata = { title: "Customers" };
export const dynamic = "force-dynamic";

export default async function AdminCustomersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; state?: string; page?: string }>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const q = sp.q?.trim().slice(0, 80) || undefined;
  const state = sp.state === "active" || sp.state === "inactive" ? sp.state : undefined;
  const page = clampPage(sp.page);

  const res = await listCustomers({ q, state, page, pageSize: 15 });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customers & Dealers"
        description="Registered business accounts submitting sale authorization requests."
      />

      <form className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-ink-muted" aria-hidden />
          <Input name="q" defaultValue={q} placeholder="Search by name, business, email, city or GSTIN..." className="pl-10" />
        </div>
        <Select name="state" defaultValue={state ?? ""} className="sm:w-44" aria-label="Account status">
          <option value="">All accounts</option>
          <option value="active">Active only</option>
          <option value="inactive">Inactive only</option>
        </Select>
        <Button type="submit">Filter</Button>
        {(q || state) && <Button asChild variant="outline"><Link href="/admin/customers">Clear</Link></Button>}
      </form>

      <Card className="overflow-hidden">
        {res.items.length === 0 ? (
          <EmptyState icon={<Users />} title="No customers found">
            Registered dealers and customers will appear here.
          </EmptyState>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-line bg-cream/70 text-xs uppercase tracking-wide text-ink-muted">
                  <tr>
                    <th className="px-5 py-3.5 font-semibold">Business / Contact</th>
                    <th className="px-5 py-3.5 font-semibold">Location</th>
                    <th className="px-5 py-3.5 font-semibold">Requests</th>
                    <th className="px-5 py-3.5 font-semibold">Status</th>
                    <th className="px-5 py-3.5 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {res.items.map((u) => (
                    <tr key={u.id} className="transition-colors hover:bg-forest-50/40">
                      <td className="px-5 py-4 align-top">
                        <Link href={`/admin/customers/${u.id}`} className="font-semibold text-forest-800 hover:underline">
                          {u.customerProfile?.businessName || u.name}
                        </Link>
                        <p className="text-xs text-ink-muted">{u.name} · {u.email}</p>
                      </td>
                      <td className="px-5 py-4 align-top text-ink-soft">
                        {u.customerProfile ? `${u.customerProfile.city}, ${u.customerProfile.state}` : "—"}
                        <p className="text-xs text-ink-muted">Joined {formatDate(u.createdAt)}</p>
                      </td>
                      <td className="px-5 py-4 align-top font-semibold text-ink tabular">{u._count.requests}</td>
                      <td className="px-5 py-4 align-top">
                        <Badge tone={u.isActive ? "success" : "neutral"}>{u.isActive ? "Active" : "Inactive"}</Badge>
                      </td>
                      <td className="px-5 py-4 align-top text-right">
                        <div className="inline-flex items-center gap-2">
                          <Button asChild size="sm" variant="outline" className="rounded-full">
                            <Link href={`/admin/customers/${u.id}`}>View</Link>
                          </Button>
                          <UserActiveToggle userId={u.id} isActive={u.isActive} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              page={res.page}
              pageCount={res.pageCount}
              total={res.total}
              pageSize={res.pageSize}
              basePath="/admin/customers"
              params={{ q, state }}
            />
          </>
        )}
      </Card>
    </div>
  );
}
