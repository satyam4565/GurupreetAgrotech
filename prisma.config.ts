import { defineConfig } from "prisma/config";
import { loadEnv } from "./scripts/load-env";

loadEnv();

export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: {
    url: process.env.DATABASE_URL,
  },
});
