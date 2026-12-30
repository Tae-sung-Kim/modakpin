import { defineConfig } from "drizzle-kit";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/schema.ts",
  out: "./migrations",
  // generate는 DB 없이 돈다. migrate는 빈 주소면 실패한다.
  dbCredentials: { url: process.env.DATABASE_URL_UNPOOLED ?? "" },
});
