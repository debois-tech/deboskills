import { defineConfig } from "prisma/config";

// Only used to generate schema.sql (see scripts/build-schema-sql.mjs) and, if you want, `prisma migrate` / `prisma db pull` against Supabase.
// DIRECT_URL is Supabase's direct (non-pooled) connection string; it is not needed just to generate the SQL.
export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: { url: process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? "postgresql://unused:unused@localhost:5432/unused" },
});
