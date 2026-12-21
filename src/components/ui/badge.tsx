import { cn } from "@/lib/utils";
import type { Tone } from "@/lib/status";
import type { RequestStatus } from "@/generated/prisma/enums";
import { requestStatusMeta } from "@/lib/status";

const tones: Record<Tone, string> = {
  neutral: "bg-[#eceee8] text-ink-soft ring-line-strong",
  info: "bg-info-bg text-info-fg ring-[#c3d6ea]",
  warning: "bg-warn-bg text-warn-fg ring-[#ecd7a6]",
  success: "bg-ok-bg text-ok-fg ring-[#b9dcc2]",
  danger: "bg-bad-bg text-bad-fg ring-[#efc4be]",
};
const dots: Record<Tone, string> = {
  neutral: "bg-ink-muted", info: "bg-[#3a78b5]", warning: "bg-[#d19a1f]", success: "bg-[#2e8a4e]", danger: "bg-[#c4574a]",
};

export function Badge({ tone = "neutral", children, className, dot = true }: { tone?: Tone; children: React.ReactNode; className?: string; dot?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset", tones[tone], className)}>
      {dot && <span className={cn("size-1.5 rounded-full", dots[tone])} aria-hidden />}
      {children}
    </span>
  );
}

/** Status indicator: colour AND text, never colour alone. */
export function StatusBadge({ status, className }: { status: RequestStatus; className?: string }) {
  const m = requestStatusMeta[status];
  return <Badge tone={m.tone} className={className}>{m.label}</Badge>;
}
