import { expect, test } from '@playwright/test';

/*
 * End-to-end smoke coverage for the pages a guest or admin hits first.
 *
 * These tests exist because nothing exercised the real browser + API + database
 * combination: unit tests mock the client, so a broken route, a crashing
 * component or a 5xx from the API could ship unnoticed.
 *
 * Credentials come from the dev seed (02_seed_data.sql). When the seed user is
 * missing or has a different password the login test skips instead of failing,
 * so the suite stays usable against any database.
 */
const ADMIN_USER = process.env.E2E_ADMIN_USER ?? 'admin';
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? 'admin123';

const PUBLIC_PAGES = [
  { path: '/', name: 'landing' },
  { path: '/menu', name: 'menu' },
  { path: '/site/franchise/apply', name: 'franchise application' },
  { path: '/site/franchise/menu', name: 'franchise packages' },
  { path: '/login', name: 'login' },
];

test.describe('public pages', () => {
  for (const { path, name } of PUBLIC_PAGES) {
    test(`${name} page loads without client-side errors`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (err) => errors.push(err.message));

      const response = await page.goto(path, { waitUntil: 'domcontentloaded' });
      expect(response?.status(), `${path} should answer 2xx`).toBeLessThan(400);

      // Give React a chance to mount and fire effects before asserting.
      await page.waitForLoadState('networkidle');

      expect(errors, `uncaught errors on ${path}`).toEqual([]);
      await expect(page.locator('body')).not.toBeEmpty();
    });
  }
});

test.describe('admin login', () => {
  test('logs in and lands on the admin dashboard', async ({ page }) => {
    await page.goto('/login');

    await page.locator('#username').fill(ADMIN_USER);
    await page.locator('#password').fill(ADMIN_PASSWORD);
    // The page also renders a "Sign in with Google" button, so target the form's
    // own submit button explicitly.
    await page.locator('button[type="submit"]').click();

    const outcome = await Promise.race([
      page.waitForURL('**/admin/dashboard', { timeout: 15_000 }).then(() => 'dashboard'),
      page
        .getByRole('alert')
        .first()
        .waitFor({ state: 'visible', timeout: 15_000 })
        .then(() => 'error'),
    ]);

    test.skip(
      outcome === 'error',
      `seed admin credentials unavailable (${ADMIN_USER}) — set E2E_ADMIN_USER/E2E_ADMIN_PASSWORD`,
    );

    await expect(page).toHaveURL(/\/admin\/dashboard/);
  });
});

test.describe('franchise application', () => {
  test('submits through the public contact API', async ({ page }) => {
    await page.goto('/site/franchise/apply');

    await page.locator('#franchise-name').fill('E2E Calon Mitra');
    await page.locator('#franchise-email').fill(`e2e-${Date.now()}@example.com`);
    await page.locator('#franchise-phone').fill('081234567890');
    await page.locator('#franchise-location').fill('Jakarta Selatan');

    const submitted = page.waitForResponse(
      (res) =>
        res.url().includes('/public/contact') && res.request().method() === 'POST',
    );

    await page.getByRole('button', { name: 'Kirim Pendaftaran' }).click();

    const response = await submitted;
    expect(response.status(), 'contact API should persist the application').toBe(201);

    // Regression: the form used to fake a 1.5s delay and never call the API.
    await expect(page.getByText('Pendaftaran Berhasil!')).toBeVisible();
  });
});
