import { defineConfig } from "@playwright/test";

// Only for the emergency demo video (scripts/demo.spec.ts), not a test suite.
// Credentials come from .env.local; DEMO_URL points at the Fly app (default: local dev server).
try {
  process.loadEnvFile(".env.local");
} catch {
  // no .env.local: run without login
}

export default defineConfig({
  testDir: "scripts",
  testMatch: "demo.spec.ts",
  timeout: 5 * 60_000,
  outputDir: "test-results",
  use: {
    baseURL: process.env.DEMO_URL ?? "http://localhost:3000",
    httpCredentials: { username: process.env.BASIC_AUTH_USER ?? "", password: process.env.BASIC_AUTH_PASSWORD ?? "" },
    viewport: { width: 1280, height: 800 }, // phone users: { width: 390, height: 844 }
    video: { mode: "on", size: { width: 1280, height: 800 } },
  },
});
