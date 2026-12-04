/**
 * AI-GENERATED DRAFT - HUMAN APPROVAL REQUIRED
 * Source: features\login.feature
 * Generated: 2026-12-04T10:02:04.860Z
 *
 * The assistant writes drafts only. A tester must review locators, assertions,
 * test data, cleanup and failure handling before this file is executed or
 * committed. Do not treat this output as approved automation.
 */
import { test, expect } from '@fixtures/app.fixtures';
import { DEMO_USERS } from '@config/demo';
import { UserFactory } from '@testdata/UserFactory';

test.describe("User login", () => {

    test("Valid credentials grant access to the inventory @login @ui @positive @smoke @p0", async ({ loginPage, inventoryPage, cartPage, checkoutPage, api, page }) => {
        await test.step("1. Background: Given the shopper is on the login page", async () => {
            await loginPage.open();
        });

        await test.step("2. When the shopper logs in with valid credentials", async () => {
            await loginPage.loginAs(DEMO_USERS.standard.username, DEMO_USERS.standard.password);
        });

        await test.step("3. Then the inventory page is displayed", async () => {
            await inventoryPage.waitForLoaded();
        });

        await test.step("4. And the cart link is available", async () => {
            await expect(inventoryPage.cartLink).toBeVisible();
        });
    });

    test("Invalid password is rejected @login @ui @negative @p1", async ({ loginPage, inventoryPage, cartPage, checkoutPage, api, page }) => {
        await test.step("5. Background: Given the shopper is on the login page", async () => {
            await loginPage.open();
        });

        await test.step("6. When the shopper logs in with an invalid password", async () => {
            await loginPage.fillCredentials(DEMO_USERS.standard.username, 'wrong-password');
            await loginPage.submit();
        });

        await test.step("7. Then the error \"Invalid username or password.\" is shown", async () => {
            await expect(page.getByRole('alert')).toContainText("Invalid username or password.");
        });

        await test.step("8. And the shopper remains on the login page", async () => {
            await expect(page).toHaveURL(/\/login$/);
        });
    });

    test("Whitespace-only username is rejected @login @ui @boundary @p1", async ({ loginPage, inventoryPage, cartPage, checkoutPage, api, page }) => {
        await test.step("9. Background: Given the shopper is on the login page", async () => {
            await loginPage.open();
        });

        await test.step("10. When the shopper enters \"   \" as the username and a valid password", async () => {
            await loginPage.fillCredentials("   ", DEMO_USERS.standard.password);
            await loginPage.submit();
        });

        await test.step("11. Then the error \"Username is required.\" is shown", async () => {
            await expect(page.getByRole('alert')).toContainText("Username is required.");
        });
    });

    test("Locked account cannot sign in @login @ui @negative @security @p1", async ({ loginPage, inventoryPage, cartPage, checkoutPage, api, page }) => {
        await test.step("12. Background: Given the shopper is on the login page", async () => {
            await loginPage.open();
        });

        await test.step("13. When the shopper logs in with the locked account", async () => {
            await loginPage.loginExpectingError(DEMO_USERS.locked.username, DEMO_USERS.locked.password);
        });

        await test.step("14. Then the error \"Account is locked. Contact support.\" is shown", async () => {
            await expect(page.getByRole('alert')).toContainText("Account is locked. Contact support.");
        });
    });
});
