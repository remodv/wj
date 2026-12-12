// Runs the smoke tests against the static site in public/, served locally.
const { defineConfig } = require("@playwright/test");

module.exports = defineConfig({
  testDir: "./tests",
  timeout: 30_000,
  retries: 1,
  use: {
    baseURL: "http://localhost:8080",
    trace: "retain-on-failure",
  },
  projects: [{ name: "mobile-chromium", use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } }],
  webServer: {
    command: "python3 -m http.server 8080 --directory ../public",
    url: "http://localhost:8080/",
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
