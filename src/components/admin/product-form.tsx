"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Loader2, Save, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardBody, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/fields";
import { Alert } from "@/components/ui/states";
import { UNIT_OPTIONS } from "@/lib/config/company";
import { removeProductImageAction, saveProductAction, uploadProductImageAction } from "@/actions/admin";

export type ProductFormInitial = {
  id?: string;
  sku: string;
  name: string;
  category: string;
  summary: string;
  description: string;
  details: string;
  units: string[];
  variants: string;
  status: "ACTIVE" | "INACTIVE" | "ARCHIVED";
  isFeatured: boolean;
  hasImage?: boolean;
};

export function ProductForm({
  initial,
  categories,
}: {
  initial?: ProductFormInitial;
  categories: string[];
}) {
  const router = useRouter();
  const [v, setV] = useState<ProductFormInitial>(
    initial ?? {
      sku: "",
      name: "",
      category: categories[0] ?? "",
      summary: "",
      description: "",
      details: "",
      units: ["kg"],
      variants: "",
      status: "ACTIVE",
      isFeatured: false,
      hasImage: false,
    },
  );
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  const [imgPending, setImgPending] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const toggleUnit = (u: string) => {
    setV((prev) => ({
      ...prev,
      units: prev.units.includes(u) ? prev.units.filter((x) => x !== u) : [...prev.units, u],
    }));
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    start(async () => {
      const res = await saveProductAction(
        {
          sku: v.sku,
          name: v.name,
          category: v.category,
          summary: v.summary,
          description: v.description,
          details: v.details,
          units: v.units,
          variants: v.variants,
          status: v.status,
          isFeatured: v.isFeatured,
        },
        initial?.id,
      );
      if (!res.ok) {
        setError(res.error);
        if (res.fieldErrors) setFieldErrors(res.fieldErrors);
        return;
      }
      toast.success(initial?.id ? "Product updated." : "Product created.");
      router.push(`/admin/products/${res.data.id}`);
      router.refresh();
    });
  };

  const onUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !initial?.id) return;
    setImgPending(true);
    try {
      const fd = new FormData();
      fd.append("image", file);
      const res = await uploadProductImageAction(initial.id, fd);
      if (res.ok) {
        toast.success("Product photo uploaded.");
        setV((prev) => ({ ...prev, hasImage: true }));
        router.refresh();
      } else {
        toast.error(res.error);
      }
    } finally {
      setImgPending(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const onRemoveImage = async () => {
    if (!initial?.id) return;
    setImgPending(true);
    try {
      const res = await removeProductImageAction(initial.id);
      if (res.ok) {
        toast.success("Product photo removed.");
        setV((prev) => ({ ...prev, hasImage: false }));
        router.refresh();
      } else {
        toast.error(res.error);
      }
    } finally {
      setImgPending(false);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={onSubmit} className="space-y-6" noValidate>
        {error && <Alert tone="danger">{error}</Alert>}

        <Card>
          <CardHeader>
            <CardTitle>Product details</CardTitle>
            <CardDescription>Active products appear in the public catalogue and customer authorization form.</CardDescription>
          </CardHeader>
          <CardBody className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Product name" htmlFor="prod-name" error={fieldErrors.name} required>
                <Input id="prod-name" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} />
              </Field>
              <Field label="SKU / product code" htmlFor="prod-sku" error={fieldErrors.sku} required>
                <Input id="prod-sku" value={v.sku} onChange={(e) => setV({ ...v, sku: e.target.value })} placeholder="e.g. GA-SEED-001" />
              </Field>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Category" htmlFor="prod-cat" error={fieldErrors.category} required hint="Type a new category name or pick an existing one.">
                <Input id="prod-cat" list="cat-suggestions" value={v.category} onChange={(e) => setV({ ...v, category: e.target.value })} />
                <datalist id="cat-suggestions">
                  {categories.map((c) => <option key={c} value={c} />)}
                </datalist>
              </Field>
              <Field label="Status" htmlFor="prod-status" error={fieldErrors.status} required>
                <Select id="prod-status" value={v.status} onChange={(e) => setV({ ...v, status: e.target.value as ProductFormInitial["status"] })}>
                  <option value="ACTIVE">Active (visible in catalogue)</option>
                  <option value="INACTIVE">Inactive (hidden)</option>
                  <option value="ARCHIVED">Archived</option>
                </Select>
              </Field>
            </div>

            <Field label="Short summary" htmlFor="prod-summary" error={fieldErrors.summary} required>
              <Input id="prod-summary" value={v.summary} onChange={(e) => setV({ ...v, summary: e.target.value })} placeholder="One-sentence summary shown on catalogue cards" />
            </Field>

            <Field label="Full description" htmlFor="prod-desc" error={fieldErrors.description} required>
              <Textarea id="prod-desc" rows={4} value={v.description} onChange={(e) => setV({ ...v, description: e.target.value })} />
            </Field>

            <Field label="Additional specifications / notes (optional)" htmlFor="prod-details" error={fieldErrors.details}>
              <Textarea id="prod-details" rows={3} value={v.details} onChange={(e) => setV({ ...v, details: e.target.value })} />
            </Field>

            <div>
              <p className="mb-2 text-sm font-medium text-ink">Allowed sale units *</p>
              <div className="flex flex-wrap gap-2">
                {UNIT_OPTIONS.map((u) => {
                  const checked = v.units.includes(u);
                  return (
                    <button
                      key={u}
                      type="button"
                      onClick={() => toggleUnit(u)}
                      aria-pressed={checked}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                        checked
                          ? "bg-forest-800 text-white"
                          : "border border-line bg-paper text-ink-soft hover:bg-forest-50"
                      }`}
                    >
                      {u}
                    </button>
                  );
                })}
              </div>
              {fieldErrors.units && <p className="mt-1.5 text-xs font-medium text-[#a63a2c]">{fieldErrors.units}</p>}
            </div>

            <Field
              label="Variants / pack sizes (optional)"
              htmlFor="prod-variants"
              hint="Enter one variant per line (e.g. 1 kg pack, 5 kg bag)."
            >
              <Textarea id="prod-variants" rows={3} value={v.variants} onChange={(e) => setV({ ...v, variants: e.target.value })} />
            </Field>

            <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink">
              <input
                type="checkbox"
                checked={v.isFeatured}
                onChange={(e) => setV({ ...v, isFeatured: e.target.checked })}
                className="size-4 rounded border-line-strong text-forest-800"
              />
              Feature this product on the homepage
            </label>

            <div className="pt-2">
              <Button type="submit" size="lg" className="rounded-full px-7" loading={pending}>
                <Save /> {initial?.id ? "Save changes" : "Create product"}
              </Button>
            </div>
          </CardBody>
        </Card>
      </form>

      {initial?.id && (
        <Card>
          <CardHeader>
            <CardTitle>Product photo</CardTitle>
            <CardDescription>Upload a JPG or PNG photo shown on the public and portal product cards.</CardDescription>
          </CardHeader>
          <CardBody className="flex flex-wrap items-center gap-4">
            <input ref={fileRef} type="file" accept=".jpg,.jpeg,.png,image/jpeg,image/png" onChange={onUploadImage} className="sr-only" />
            <Button type="button" variant="outline" disabled={imgPending} onClick={() => fileRef.current?.click()}>
              {imgPending ? <Loader2 className="animate-spin" /> : <Upload />}
              {v.hasImage ? "Replace photo" : "Upload photo"}
            </Button>
            {v.hasImage && (
              <Button type="button" variant="ghost" disabled={imgPending} onClick={onRemoveImage} className="text-[#a63a2c] hover:bg-bad-bg">
                <Trash2 /> Remove photo
              </Button>
            )}
          </CardBody>
        </Card>
      )}
    </div>
  );
}
