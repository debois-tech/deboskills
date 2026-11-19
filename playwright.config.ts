import { defineConfig } from "@playwright/test";

// Runs against a production server (`npm run build && SAMPLE_DATA=1 npm start -- -p 3100`). Needs Google Chrome installed.
export default defineConfig({
  testDir: "e2e",
  timeout: 30_000,
  use: { baseURL: process.env.BASE_URL ?? "http://localhost:3100" },
  projects: [{ name: "chromium", use: { channel: "chrome" } }],
});
