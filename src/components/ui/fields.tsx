import * as React from "react";
import { cn } from "@/lib/utils";

const control =
  "w-full rounded-lg border border-line-strong bg-paper px-3.5 text-[15px] text-ink placeholder:text-ink-muted/80 shadow-[inset_0_1px_1px_rgb(20_51_35/0.03)] transition-all duration-200 ease-out hover:border-[#c4bfb1] focus:border-forest-700 focus:outline-none focus:ring-2 focus:ring-forest-800/20 focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-cream disabled:text-ink-muted aria-[invalid=true]:border-[#c4574a] aria-[invalid=true]:bg-[#fffbfa] aria-[invalid=true]:focus:ring-[#c4574a]/20";

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, type = "text", ...props }, ref) {
    return <input ref={ref} type={type} className={cn(control, "h-11", className)} {...props} />;
  },
);

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function Textarea({ className, rows = 4, ...props }, ref) {
    return <textarea ref={ref} rows={rows} className={cn(control, "py-2.5 leading-relaxed", className)} {...props} />;
  },
);

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  function Select({ className, children, ...props }, ref) {
    return (
      <select ref={ref} className={cn(control, "h-11 appearance-none bg-[length:16px] bg-[right_0.75rem_center] bg-no-repeat pr-9", className)}
        style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%23727a74' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")" }}
        {...props}>
        {children}
      </select>
    );
  },
);

export function Label({ className, children, required, ...props }: React.LabelHTMLAttributes<HTMLLabelElement> & { required?: boolean }) {
  return (
    <label className={cn("mb-1.5 block text-sm font-medium text-ink", className)} {...props}>
      {children}
      {required && <span className="ml-0.5 text-[#a63a2c]" aria-hidden>*</span>}
    </label>
  );
}

/** Label + control + hint + error, wired together for screen readers. */
export function Field({
  label, htmlFor, error, hint, required, className, children,
}: {
  label: string; htmlFor: string; error?: string; hint?: string; required?: boolean; className?: string; children: React.ReactNode;
}) {
  return (
    <div className={className}>
      <Label htmlFor={htmlFor} required={required}>{label}</Label>
      {children}
      {hint && !error && <p id={`${htmlFor}-hint`} className="mt-1.5 text-xs text-ink-muted">{hint}</p>}
      {error && (
        <p id={`${htmlFor}-error`} role="alert" className="mt-1.5 flex items-start gap-1.5 text-xs font-medium text-[#a63a2c]">
          <svg viewBox="0 0 16 16" className="mt-px size-3.5 shrink-0" aria-hidden>
            <circle cx="8" cy="8" r="7" fill="currentColor" />
            <path d="M8 4.5v4" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
            <circle cx="8" cy="11.2" r="0.95" fill="#fff" />
          </svg>
          {error}
        </p>
      )}
    </div>
  );
}

/** ARIA props for a control that has a Field wrapper. */
export const aria = (id: string, error?: string, hint?: string) => ({
  id,
  "aria-invalid": error ? true : undefined,
  "aria-describedby": error ? `${id}-error` : hint ? `${id}-hint` : undefined,
});
