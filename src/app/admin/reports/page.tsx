import type { Metadata } from "next";
import { Download } from "lucide-react";
import { requireAdmin } from "@/lib/auth/guards";
import { getReportData } from "@/lib/services/reports";
import { formatInr } from "@/lib/money";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/fields";
import { PageHeader } from "@/components/ui/states";

export const metadata: Metadata = { title: "Reports" };
export const dynamic = "force-dynamic";

export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const from = sp.from?.trim() || undefined;
  const to = sp.to?.trim() || undefined;
  const data = await getReportData(from, to);

  const exportParams = new URLSearchParams();
  if (from) exportParams.set("from", from);
  if (to) exportParams.set("to", to);
  const exportHref = `/api/admin/export/report${exportParams.toString() ? `?${exportParams}` : ""}`;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports & Analytics"
        description="Live summary of sale authorization volume, approval rates, and product demand."
        actions={
          <Button asChild variant="outline" size="sm" className="rounded-full">
            <a href={exportHref}><Download /> Export CSV</a>
          </Button>
        }
      />

      <form className="flex flex-wrap items-end gap-3 rounded-2xl border border-line bg-paper p-4 shadow-card">
        <div>
          <label htmlFor="from" className="mb-1 block text-xs font-medium text-ink-muted">From date</label>
          <Input id="from" name="from" type="date" defaultValue={data.from} />
        </div>
        <div>
          <label htmlFor="to" className="mb-1 block text-xs font-medium text-ink-muted">To date</label>
          <Input id="to" name="to" type="date" defaultValue={data.to} />
        </div>
        <Button type="submit">Apply</Button>
      </form>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Total submitted", value: data.total },
          { label: "Approved", value: data.approved },
          { label: "Rejected", value: data.rejected },
          { label: "Approval rate", value: data.approvalRatePct !== null ? `${data.approvalRatePct}%` : "—" },
        ].map((s) => (
          <Card key={s.label}>
            <CardBody>
              <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">{s.label}</p>
              <p className="mt-1.5 font-display text-3xl text-forest-900 tabular">{s.value}</p>
            </CardBody>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="overflow-hidden">
          <CardHeader><CardTitle>By product</CardTitle></CardHeader>
          {data.products.length === 0 ? (
            <CardBody><p className="text-sm text-ink-muted">No data for the selected range.</p></CardBody>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-line bg-cream/70 text-xs uppercase text-ink-muted">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Product</th>
                    <th className="px-5 py-3 font-semibold text-right">Req</th>
                    <th className="px-5 py-3 font-semibold text-right">Appr</th>
                    <th className="px-5 py-3 font-semibold text-right">Approved value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data.products.map((p) => (
                    <tr key={p.sku}>
                      <td className="px-5 py-3"><p className="font-medium text-ink">{p.name}</p><p className="text-xs text-ink-muted">{p.sku}</p></td>
                      <td className="px-5 py-3 text-right tabular">{p.requests}</td>
                      <td className="px-5 py-3 text-right tabular">{p.approved}</td>
                      <td className="px-5 py-3 text-right font-semibold text-forest-900 tabular">{formatInr(p.approvedValuePaise)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card className="overflow-hidden">
          <CardHeader><CardTitle>By dealer / customer</CardTitle></CardHeader>
          {data.customers.length === 0 ? (
            <CardBody><p className="text-sm text-ink-muted">No data for the selected range.</p></CardBody>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-line bg-cream/70 text-xs uppercase text-ink-muted">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Customer</th>
                    <th className="px-5 py-3 font-semibold text-right">Req</th>
                    <th className="px-5 py-3 font-semibold text-right">Appr</th>
                    <th className="px-5 py-3 font-semibold text-right">Rej</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {data.customers.map((c) => (
                    <tr key={c.email}>
                      <td className="px-5 py-3"><p className="font-medium text-ink">{c.business || c.name}</p><p className="text-xs text-ink-muted">{c.email}</p></td>
                      <td className="px-5 py-3 text-right tabular">{c.requests}</td>
                      <td className="px-5 py-3 text-right tabular">{c.approved}</td>
                      <td className="px-5 py-3 text-right tabular">{c.rejected}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
