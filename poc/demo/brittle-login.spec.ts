import { test, expect } from '@playwright/test';

/**
 * INTENTIONALLY BRITTLE DEMO TEST.
 *
 * It only uses data-test attributes for the login controls. When the mock app
 * is switched to variant v2 those attributes are renamed, so this test fails
 * while the main suite (role/label locators) keeps passing.
 */
test('DEMO: brittle data-test locators break after a UI change @brittle @brittle-login', async ({ page }) => {
    await page.goto('/login');
    await page.locator('[data-test="username"]').fill('test_user');
    await page.locator('[data-test="password"]').fill('TestPass1!');
    await page.locator('[data-test="login-button"]').click();

    await expect(page.getByRole('heading', { name: 'Products' })).toBeVisible();
});
