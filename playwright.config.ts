import { defineConfig, devices } from "@playwright/test";

const phone = { viewport: { width: 375, height: 667 }, hasTouch: true, locale: "en-GB" };

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  workers: 4,
  use: { baseURL: "http://localhost:4173", trace: "retain-on-failure" },
  webServer: { command: "npm start", url: "http://localhost:4173", reuseExistingServer: true },
  projects: [
    { name: "webkit", use: { ...devices["iPhone SE (3rd gen)"], ...phone } },
    { name: "chrome", use: { ...devices["Pixel 7"], ...phone, channel: "chrome" } },
  ],
});
