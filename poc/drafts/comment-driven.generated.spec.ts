/**
 * AI-GENERATED DRAFT - HUMAN APPROVAL REQUIRED
 * Source: samples\comment-driven.intent.txt
 * Generated: 2026-12-04T10:02:05.199Z
 *
 * The assistant writes drafts only. A tester must review locators, assertions,
 * test data, cleanup and failure handling before this file is executed or
 * committed. Do not treat this output as approved automation.
 */
import { test, expect } from '@fixtures/app.fixtures';
import { DEMO_USERS } from '@config/demo';
import { UserFactory } from '@testdata/UserFactory';

test.describe("comment-driven.intent", () => {

    test("comment-driven.intent @comment-driven", async ({ loginPage, inventoryPage, cartPage, checkoutPage, api, page }) => {
        await test.step("1. Given Open the login page", async () => {
            await loginPage.open();
        });

        await test.step("2. And Log in with valid credentials", async () => {
            await loginPage.loginAs(DEMO_USERS.standard.username, DEMO_USERS.standard.password);
        });

        await test.step("3. And Add \"Aurora Backpack\" to the cart", async () => {
            await inventoryPage.addProductToCart("Aurora Backpack");
        });

        await test.step("4. And Open the cart", async () => {
            await inventoryPage.goToCart();
            await cartPage.waitForLoaded();
        });

        await test.step("5. Then Assert the cart contains \"Aurora Backpack\"", async () => {
            expect(await cartPage.getItemNames()).toContain("Aurora Backpack");
        });

        await test.step("6. Then Assert the cart badge shows \"1\"", async () => {
            await expect(inventoryPage.cartBadge).toHaveText("1");
        });
    });
});
