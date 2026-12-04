import { test, expect } from '../../src/fixtures/app.fixtures';

test.describe('Locator resilience @regression', () => {
    test('accessible role and label locators are present on the login screen @regression @p2', async ({
        page,
    }) => {
        await page.goto('/login');

        await expect(page.getByRole('heading', { name: 'QA Shop Login' })).toBeVisible();
        await expect(page.getByLabel('Username', { exact: true })).toBeVisible();
        await expect(page.getByLabel('Password', { exact: true })).toBeVisible();
        await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible();
    });

    test('the page object uses accessible locators instead of data-test only @regression @p2', async ({
        loginPage,
        inventoryPage,
        users,
    }) => {
        await loginPage.open();
        await loginPage.loginAs(users.standard.username, users.standard.password);
        await inventoryPage.waitForLoaded();

        await expect(inventoryPage.heading).toBeVisible();
    });
});
