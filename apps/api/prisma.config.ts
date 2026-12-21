import { defineConfig } from "prisma/config";

// Migrations run as the owner of the tables, never as the user of the application.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url: process.env.MIGRATION_DATABASE_URL ?? "" },
});
