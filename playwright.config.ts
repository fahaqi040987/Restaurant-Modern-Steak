import path from 'node:path';
import { defineConfig, devices } from '@playwright/test';

// End-to-end smoke tests: the real Vite dev server + the Hono API + Postgres.
// The config lives at the repo root because @playwright/test is a root
// devDependency (see ./package.json) and the specs live in ./e2e.
// Run with: npm run test:e2e
const PORT = Number(process.env.E2E_PORT ?? 5173);
const API_URL = process.env.E2E_API_URL ?? 'http://localhost:8080/api/v1';
const WEB_ORIGIN = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: './e2e/tests',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : [['list']],
  use: {
    baseURL: WEB_ORIGIN,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      command: 'npx tsx src/index.ts',
      cwd: path.join(__dirname, 'backend'),
      url: 'http://localhost:8080/api/v1/health',
      reuseExistingServer: true,
      timeout: 120_000,
      env: {
        DB_HOST: process.env.E2E_DB_HOST ?? 'localhost',
        DB_PORT: process.env.E2E_DB_PORT ?? '5432',
        DB_USER: process.env.E2E_DB_USER ?? 'postgres',
        DB_PASSWORD: process.env.E2E_DB_PASSWORD ?? 'postgres123',
        DB_NAME: process.env.E2E_DB_NAME ?? 'pos_system',
        JWT_SECRET: 'e2e-only-secret-key-minimum-32-chars-long',
        NODE_ENV: 'development',
        CORS_ALLOWED_ORIGINS: WEB_ORIGIN,
      },
    },
    {
      // Invoke vite directly: `npm run dev` already pins --port 8000, which
      // would otherwise fight with the port used here.
      command: `npx vite --port ${PORT} --strictPort --host 0.0.0.0`,
      cwd: path.join(__dirname, 'frontend'),
      url: WEB_ORIGIN,
      reuseExistingServer: true,
      timeout: 120_000,
      env: { VITE_API_URL: API_URL },
    },
  ],
});
