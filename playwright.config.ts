import { defineConfig, devices } from "@playwright/test";

const phone = { viewport: { width: 375, height: 667 }, hasTouch: true, locale: "en-GB" };

// The same folder the site was built for. The slash at the end matters for relative links.
const url = `http://localhost:${process.env.PORT ?? 4173}${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/`;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  workers: 4,
  // Generous, because GitHub's machines are much slower than a laptop.
  timeout: 120_000,
  expect: { timeout: 30_000 },
  use: { baseURL: url, trace: "retain-on-failure" },
  webServer: { command: "npm start", url, reuseExistingServer: true },
  projects: [
    { name: "webkit", use: { ...devices["iPhone SE (3rd gen)"], ...phone } },
    { name: "chrome", use: { ...devices["Pixel 7"], ...phone, channel: "chrome" } },
  ],
});
