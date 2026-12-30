import { defineConfig, devices } from "@playwright/test";

const baseURL = "http://localhost:4173";

// 먼저 build로 만든 out/을 정적 서버로 띄워 검사한다
export default defineConfig({
  testDir: "./e2e",
  testMatch: "*.e2e.ts",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  use: { baseURL, ...devices["Desktop Chrome"], locale: "ko-KR" },
  webServer: { command: "node e2e/serve.ts", url: baseURL, reuseExistingServer: false },
});
