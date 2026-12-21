import Link from "next/link";
import { Logo } from "@/components/layout/logo";
import { getCompanyProfile } from "@/lib/services/settings";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const company = await getCompanyProfile();
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="relative hidden overflow-hidden bg-forest-900 p-10 text-white lg:flex lg:flex-col lg:justify-between">
        <svg className="pointer-events-none absolute inset-0 size-full opacity-[0.07]" aria-hidden>
          <defs>
            <pattern id="rows" width="36" height="36" patternUnits="userSpaceOnUse" patternTransform="rotate(-18)">
              <path d="M0 18h36" stroke="#fff" strokeWidth="1" />
              <circle cx="9" cy="9" r="1.6" fill="#fff" /><circle cx="27" cy="27" r="1.6" fill="#fff" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#rows)" />
        </svg>
        <Logo name={company.name} hasLogo={company.hasLogo} tone="light" />
        <div className="relative max-w-md">
          <p className="font-display text-4xl leading-tight">Every authorized sale, on the record.</p>
          <p className="mt-4 text-forest-200">
            Submit a proposed sale, follow its review, and download a verifiable certificate once it is approved.
          </p>
        </div>
        <p className="relative text-xs text-forest-300">© {new Date().getFullYear()} {company.name}</p>
      </aside>
      <div className="flex min-h-dvh flex-col">
        <header className="flex items-center justify-between p-4 lg:hidden">
          <Logo name={company.name} hasLogo={company.hasLogo} />
        </header>
        <main id="main" className="flex flex-1 items-center justify-center px-4 py-8 sm:px-8">
          <div className="w-full max-w-md">{children}</div>
        </main>
        <p className="px-4 pb-6 text-center text-sm text-ink-muted">
          <Link href="/" className="hover:text-forest-800 hover:underline">← Back to website</Link>
        </p>
      </div>
    </div>
  );
}
