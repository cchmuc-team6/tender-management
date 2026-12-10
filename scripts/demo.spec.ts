// Template: plays the demo script (DEMO.md) in a browser and records it as the emergency video.
// Usage:   DEMO_URL=https://<app>.fly.dev npx playwright test      → test-results/**/video.webm
// Setup once: npx playwright install chromium (browser must match the pinned @playwright/test version).
// Replace the steps below with the clicks of your one demo scenario; pauses are for reading.
import { expect, test } from "@playwright/test";

const pause = (page: import("@playwright/test").Page, ms = 3000) => page.waitForTimeout(ms);

test("Demo", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading").first()).toBeVisible();
  await pause(page, 4000);

  // ... clicks and inputs of the scenario; wait for Claude's answer with a generous timeout:
  // await page.getByRole("button", { name: "Send" }).click();
  // await expect(page.getByText("Thinking")).toHaveCount(0, { timeout: 120_000 });

  // Costs per call: shows the jury what it costs.
  await page.goto("/protokoll");
  await pause(page, 5000);
});
