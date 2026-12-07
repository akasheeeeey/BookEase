import "dotenv/config";
import { defineConfig } from "prisma/config";

/**
 * Prisma 7 configuration.
 *
 * The placeholder URL keeps `prisma generate` working on a fresh clone where
 * `.env` has not been created yet. It is not a credential: any command that
 * actually connects to MySQL will fail until `.env` contains a real value.
 */
const databaseUrl =
  process.env.DATABASE_URL ??
  "mysql://bookease:CHANGE_ME@localhost:3306/bookease";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: databaseUrl,
    shadowDatabaseUrl: process.env.SHADOW_DATABASE_URL || undefined,
  },
});
