import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/*.spec.ts",
  fullyParallel: false,
  retries: 0,
  use: {
    baseURL: "http://127.0.0.1:4177",
    browserName: "chromium",
    viewport: { width: 1920, height: 900 },
    // SM-138: uiSprache falls back to the browser language after /session; pin German like the host tests expect.
    locale: "de-DE",
  },
  webServer: {
    command: "bun run e2e:host",
    url: "http://127.0.0.1:4177",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
