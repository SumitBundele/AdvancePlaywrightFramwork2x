import { test, expect } from '../../src/fixtures/app.fixtures';

test.describe('US-1 Login @ui', () => {
    test.beforeEach(async ({ loginPage }) => {
        await loginPage.open();
    });

    test('positive: standard user signs in and sees the inventory @positive @smoke @p0', async ({
        loginPage,
        inventoryPage,
        users,
    }) => {
        await loginPage.loginAs(users.standard.username, users.standard.password);
        await inventoryPage.waitForLoaded();

        await expect(inventoryPage.heading).toBeVisible();
        await expect(inventoryPage.cartLink).toBeVisible();
        await expect(loginPage.heading).toBeHidden();
    });

    test('negative: wrong password shows a safe error message @negative @p1', async ({
        loginPage,
        users,
        page,
    }) => {
        const message = await loginPage.loginExpectingError(
            users.standard.username,
            'definitely-not-the-password',
        );

        expect(message).toMatch(/invalid username or password/i);
        await expect(loginPage.heading).toBeVisible();
        await expect(page).toHaveURL(/\/login$/);
    });

    test('boundary: whitespace-only username is rejected @boundary @p1', async ({ loginPage, users, page }) => {
        const message = await loginPage.loginExpectingError('   ', users.standard.password);

        expect(message).toMatch(/username is required/i);
        await expect(page).toHaveURL(/\/login$/);
    });

    test('negative: locked account is blocked @negative @security @p1', async ({ loginPage, users, page }) => {
        const message = await loginPage.loginExpectingError(
            users.locked.username,
            users.locked.password,
        );

        expect(message).toMatch(/account is locked/i);
        await expect(page).toHaveURL(/\/login$/);
    });
});
