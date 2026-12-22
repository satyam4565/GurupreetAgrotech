import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/fraunces";
import { Toaster } from "sonner";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { PreferencesProvider } from "@/components/providers/preferences-provider";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.APP_URL ?? "http://localhost:3000"),
  title: { default: "Gurupreet Agrotech Private Limited", template: "%s | Gurupreet Agrotech" },
  description:
    "Gurupreet Agrotech Private Limited — corporate website, customer portal and product sale authorization system.",
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#143323" },
    { media: "(prefers-color-scheme: dark)", color: "#0d1b14" },
  ],
};

// Runs synchronously before first paint so dark mode never flashes light.
const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("ga-theme");if(t==="dark"||(!t&&window.matchMedia("(prefers-color-scheme: dark)").matches)){document.documentElement.classList.add("dark");}}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-lg focus:bg-forest-800 focus:px-4 focus:py-2 focus:text-white"
        >
          Skip to main content
        </a>
        <PreferencesProvider>
          {children}
        </PreferencesProvider>
        <Toaster position="top-center" richColors closeButton toastOptions={{ classNames: { toast: "font-sans" } }} />
        <SpeedInsights />
      </body>
    </html>
  );
}
