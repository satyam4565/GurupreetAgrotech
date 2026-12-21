import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Classic per-request rendering: every page is database/session backed.
  // Cache Components is intentionally off (see README, "Architecture notes").
  serverExternalPackages: [
    "@node-rs/argon2",
    "better-sqlite3",
    "@prisma/client",
    "@prisma/adapter-better-sqlite3",
    "nodemailer",
    "@prisma/adapter-pg",
    "pg",
  ],
  poweredByHeader: false,
  // Tailwind CSS v4 wiring used by the Next.js 16 starter (no postcss config).
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
