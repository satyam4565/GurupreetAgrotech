import Link from "next/link";
import { ArrowRight, BadgeCheck, Check, ClipboardCheck, History, ShieldCheck } from "lucide-react";
import "./home-hero.css";

/**
 * Homepage hero: an atmospheric sunrise-over-the-fields scene with a floating
 * glass preview of a verified authorization certificate.
 * No claims, figures or product facts appear here — only how the process works.
 */
const CONTENT = {
  company: "Gurupreet Agrotech Private Limited",
  title: "Every sale, approved before it happens.",
  text: "Register your business, submit each proposed sale, and sell with the company's written authorization.",
  steps: ["Register", "Submit the sale", "Company review", "Get the certificate"],
  certificate: {
    title: "Certificate of Authorization",
    rows: [
      ["Authorization no.", "GA-AUTH-2026-······"],
      ["Product", "From the catalogue"],
      ["Approved by", "The company"],
      ["Verification", "QR code + number"],
    ],
    sample: "Illustration only — not a real certificate",
  },
};

function QrFinder({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x} y={y} width="7" height="7" rx="1.4" fill="currentColor" />
      <rect x={x + 1} y={y + 1} width="5" height="5" rx="1" fill="#fff" />
      <rect x={x + 2} y={y + 2} width="3" height="3" rx="0.6" fill="currentColor" />
    </g>
  );
}

/** Deterministic decorative QR-like grid (not a scannable code). */
function QrMark({ className }: { className?: string }) {
  const n = 21;
  const cells: [number, number][] = [];
  let s = 7;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const finder = (x: number, y: number) =>
    (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!finder(x, y) && rnd() > 0.52) cells.push([x, y]);
  return (
    <svg viewBox={`0 0 ${n} ${n}`} className={className} aria-hidden shapeRendering="crispEdges">
      <QrFinder x={0} y={0} />
      <QrFinder x={n - 7} y={0} />
      <QrFinder x={0} y={n - 7} />
      {cells.map(([x, y]) => <rect key={`${x}-${y}`} x={x + 0.08} y={y + 0.08} width="0.84" height="0.84" fill="currentColor" />)}
    </svg>
  );
}

export function HomeHero() {
  const c = CONTENT.certificate;
  return (
    <section className="hh" aria-label={`${CONTENT.company} — authorized product sales`}>
      {/* Scene */}
      <div className="hh-layer hh-sky" aria-hidden />
      <div className="hh-sun" aria-hidden />
      <svg className="hh-hills hh-hills--far" viewBox="0 0 1200 200" preserveAspectRatio="none" aria-hidden>
        <path fill="currentColor" d="M0 200V120C140 70 260 60 380 95s240 40 380-5 270-40 440 10V200Z" />
      </svg>
      <svg className="hh-hills hh-hills--mid" viewBox="0 0 1200 200" preserveAspectRatio="none" aria-hidden>
        <path fill="currentColor" d="M0 200V110C120 140 230 130 350 90s250-30 400 10 280 50 450 0V200Z" />
      </svg>
      <div className="hh-field" aria-hidden />
      <div className="hh-layer hh-haze" aria-hidden />
      <div className="hh-layer hh-scrim" aria-hidden />
      <div className="hh-layer grain opacity-[0.08]" aria-hidden />

      <div className="container-page relative grid items-center gap-14 py-16 sm:py-20 lg:min-h-[min(calc(100svh-4.25rem),800px)] lg:grid-cols-[1.12fr_0.88fr] lg:gap-10 lg:py-24">
        {/* Copy */}
        <div className="max-w-xl">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] py-1.5 pl-2 pr-3.5 text-xs font-medium tracking-wide text-forest-100 backdrop-blur">
            <span className="flex size-5 items-center justify-center rounded-full bg-leaf-400 text-forest-950"><ShieldCheck className="size-3" aria-hidden /></span>
            {CONTENT.company}
          </p>
          <h1 className="mt-6 font-display text-[2.6rem] leading-[1.06] tracking-[-0.02em] sm:text-[3.4rem] lg:text-[4rem]">
            {CONTENT.title}
          </h1>
          <p className="measure mt-5 text-[17px] leading-relaxed text-forest-100/90 sm:text-lg">{CONTENT.text}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              href="/register"
              className="inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full bg-leaf-400 px-6 text-[15px] font-semibold text-forest-950 shadow-[0_10px_30px_-10px_rgb(163_201_98/0.7)] transition-all duration-200 ease-out hover:-translate-y-px hover:bg-leaf-300 active:translate-y-0"
            >
              Create an account <ArrowRight className="size-4" aria-hidden />
            </Link>
            <Link
              href="/login"
              className="inline-flex h-12 items-center justify-center whitespace-nowrap rounded-full border border-white/25 bg-white/[0.06] px-6 text-[15px] font-medium text-white backdrop-blur transition-all duration-200 ease-out hover:border-white/45 hover:bg-white/[0.12]"
            >
              Sign in
            </Link>
            <Link href="/verify" className="group inline-flex items-center justify-center gap-1.5 px-2 py-2 text-sm font-medium text-forest-100 transition-colors duration-200 hover:text-white sm:ml-1">
              Verify an authorization <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" aria-hidden />
            </Link>
          </div>

          <ol className="mt-10 flex flex-wrap gap-x-5 gap-y-2.5 border-t border-white/10 pt-6 text-sm text-forest-100/85" aria-label="How it works">
            {CONTENT.steps.map((s, i) => (
              <li key={s} className="inline-flex items-center gap-2">
                <span className="flex size-5 items-center justify-center rounded-full bg-white/10 text-[10px] font-semibold text-leaf-300 ring-1 ring-white/15 tabular">{i + 1}</span>
                {s}
              </li>
            ))}
          </ol>
        </div>

        {/* Glass certificate preview */}
        <div className="relative mx-auto w-full max-w-[25rem] lg:ml-auto lg:mr-0" aria-hidden>
          <div className="hh-chip float-slow absolute -left-4 -top-5 z-10 flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-sm sm:-left-10">
            <span className="flex size-8 items-center justify-center rounded-full bg-ok-bg text-[#2e8a4e]"><ClipboardCheck className="size-4" /></span>
            <span className="leading-tight">
              <span className="block font-semibold">Request approved</span>
              <span className="block text-xs text-ink-muted">Reviewed by the company</span>
            </span>
          </div>

          <div className="hh-glass relative rounded-[1.75rem] p-6 sm:p-7">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-forest-100/80">Authorization certificate</span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-leaf-400/20 px-2.5 py-1 text-xs font-semibold text-leaf-300 ring-1 ring-leaf-400/40">
                <BadgeCheck className="size-3.5" /> Verified
              </span>
            </div>

            <div className="mt-6 flex items-center gap-4">
              <span className="relative flex size-14 shrink-0 items-center justify-center rounded-full bg-forest-800 ring-4 ring-white/10">
                <span className="absolute inset-1 rounded-full border border-dashed border-leaf-400/70" />
                <Check className="size-6 text-white" strokeWidth={3} />
              </span>
              <div className="min-w-0">
                <p className="font-display text-xl leading-tight text-white sm:text-[1.4rem]">{c.title}</p>
                <p className="mt-1 truncate text-xs text-forest-100/75">{CONTENT.company}</p>
              </div>
            </div>

            <dl className="mt-6 divide-y divide-white/10 rounded-2xl bg-forest-950/30 px-4 ring-1 ring-white/10">
              {c.rows.map(([k, v]) => (
                <div key={k} className="flex items-center justify-between gap-4 py-2.5 text-sm">
                  <dt className="text-forest-100/70">{k}</dt>
                  <dd className={k === "Authorization no." ? "font-mono text-[13px] tracking-tight text-white" : "font-medium text-white"}>{v}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-5 flex items-center gap-4">
              <span className="rounded-xl bg-white p-2 text-forest-900 shadow-card">
                <QrMark className="size-16" />
              </span>
              <div className="min-w-0 text-sm">
                <p className="font-medium text-white">Scan or enter the number</p>
                <p className="mt-0.5 text-xs leading-relaxed text-forest-100/70">Anyone can confirm validity without seeing private details.</p>
              </div>
            </div>
            <p className="mt-5 text-center text-[11px] text-forest-100/55">{c.sample}</p>
          </div>

          <div className="hh-chip float-slower absolute -bottom-5 -right-3 flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-semibold sm:-right-8">
            <History className="size-4 text-forest-600" /> Audit trail recorded
          </div>
        </div>
      </div>
    </section>
  );
}
