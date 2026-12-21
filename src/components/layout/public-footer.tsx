import Link from "next/link";
import { ArrowUpRight, Mail, MapPin, Phone } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { companyConfig, navLinks } from "@/lib/config/company";

type Company = { name: string; email: string | null; phone: string | null; address: string | null; hasLogo: boolean };

const linkCls =
  "group inline-flex items-center gap-1 text-forest-100/85 transition-all duration-200 ease-out hover:translate-x-0.5 hover:text-white";

export function PublicFooter({ company }: { company: Company }) {
  const ph = companyConfig.placeholders;
  const item = (icon: React.ReactNode, value: string | null, placeholder: string, href?: string) => (
    <li className="flex items-start gap-3 text-sm">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.06] text-leaf-400 ring-1 ring-white/10 [&_svg]:size-4">{icon}</span>
      <span className="min-w-0 pt-1.5">
        {value ? (
          href ? <a href={href} className="break-words text-forest-100 transition-colors duration-200 hover:text-white">{value}</a> : <span className="break-words text-forest-100">{value}</span>
        ) : (
          <span className="italic text-forest-300/80">{placeholder}</span>
        )}
      </span>
    </li>
  );
  const heading = "text-xs font-semibold uppercase tracking-[0.16em] text-leaf-400";
  return (
    <footer className="relative mt-auto overflow-hidden bg-forest-900 text-forest-100">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_70%_at_100%_0%,rgb(163_201_98/0.10),transparent_70%)]" aria-hidden />
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-leaf-400/40 to-transparent" aria-hidden />
      <div className="container-page relative grid gap-x-8 gap-y-12 py-16 sm:grid-cols-2 lg:grid-cols-12">
        <div className="sm:col-span-2 lg:col-span-4">
          <Logo name={company.name} hasLogo={company.hasLogo} tone="light" />
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-forest-200">
            Authorized product sales, reviewed and verified before they happen.
          </p>
          <Link
            href="/verify"
            className="mt-6 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-sm font-medium text-white transition-all duration-200 ease-out hover:border-leaf-400/60 hover:bg-white/[0.08]"
          >
            Verify an authorization <ArrowUpRight className="size-4 text-leaf-400" aria-hidden />
          </Link>
        </div>
        <nav aria-label="Footer" className="lg:col-span-2">
          <h3 className={heading}>Company</h3>
          <ul className="mt-5 space-y-3 text-sm">
            {navLinks.map((l) => (
              <li key={l.href}><Link href={l.href} className={linkCls}>{l.label}</Link></li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Customer portal" className="lg:col-span-3">
          <h3 className={heading}>Customers</h3>
          <ul className="mt-5 space-y-3 text-sm">
            <li><Link href="/login" className={linkCls}>Sign in</Link></li>
            <li><Link href="/register" className={linkCls}>Register</Link></li>
            <li><Link href="/verify" className={linkCls}>Verify authorization</Link></li>
            <li><Link href="/privacy" className={linkCls}>Privacy Policy</Link></li>
            <li><Link href="/terms" className={linkCls}>Terms and Conditions</Link></li>
          </ul>
        </nav>
        <div className="sm:col-span-2 lg:col-span-3">
          <h3 className={heading}>Contact</h3>
          <ul className="mt-5 space-y-3.5">
            {item(<Mail />, company.email, ph.email, company.email ? `mailto:${company.email}` : undefined)}
            {item(<Phone />, company.phone, ph.phone, company.phone ? `tel:${company.phone.replace(/\s/g, "")}` : undefined)}
            {item(<MapPin />, company.address, ph.address)}
          </ul>
        </div>
      </div>
      <div className="relative border-t border-white/10">
        <div className="container-page flex flex-col gap-1.5 py-6 text-xs text-forest-300 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {company.name}. All rights reserved.</p>
          <p className="text-forest-300/80">Contact details above are shown once the company adds them under Admin → Settings.</p>
        </div>
      </div>
    </footer>
  );
}
