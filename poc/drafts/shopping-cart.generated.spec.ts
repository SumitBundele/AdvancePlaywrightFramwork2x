/**
 * AI-GENERATED DRAFT - HUMAN APPROVAL REQUIRED
 * Source: features\cart.feature
 * Generated: 2026-12-04T10:02:04.846Z
 *
 * The assistant writes drafts only. A tester must review locators, assertions,
 * test data, cleanup and failure handling before this file is executed or
 * committed. Do not treat this output as approved automation.
 */
import { test, expect } from '@fixtures/app.fixtures';
import { DEMO_USERS } from '@config/demo';
import { UserFactory } from '@testdata/UserFactory';

test.describe("Shopping cart", () => {

    test("Add a product to the cart @cart @ui @positive @smoke @p0", async ({ loginPage, inventoryPage, cartPage, checkoutPage, api, page }) => {
        await test.step("1. Background: Given the shopper is on the login page", async () => {
            await loginPage.open();
        });

        await test.step("2. Background: And the shopper logs in with valid credentials", async () => {
            await loginPage.loginAs(DEMO_USERS.standard.username, DEMO_USERS.standard.password);
        });

        await test.step("3. When the shopper adds \"Aurora Backpack\" to the cart", async () => {
            await inventoryPage.addProductToCart("Aurora Backpack");
        });

        await test.step("4. Then the cart badge shows \"1\"", async () => {
            await expect(inventoryPage.cartBadge).toHaveText("1");
        });

        await test.step("5. And the cart contains \"Aurora Backpack\"", async () => {
            expect(await cartPage.getItemNames()).toContain("Aurora Backpack");
        });
    });

    test("Remove one of two products @cart @ui @regression @p1", async ({ loginPage, inventoryPage, cartPage, checkoutPage, api, page }) => {
        await test.step("6. Background: Given the shopper is on the login page", async () => {
            await loginPage.open();
        });

        await test.step("7. Background: And the shopper logs in with valid credentials", async () => {
            await loginPage.loginAs(DEMO_USERS.standard.username, DEMO_USERS.standard.password);
        });

        await test.step("8. When the shopper adds \"Aurora Backpack\" to the cart", async () => {
            await inventoryPage.addProductToCart("Aurora Backpack");
        });

        await test.step("9. And the shopper adds \"Nimbus Bike Light\" to the cart", async () => {
            await inventoryPage.addProductToCart("Nimbus Bike Light");
        });

        await test.step("10. And the shopper removes \"Aurora Backpack\" from the cart", async () => {
            await inventoryPage.goToCart();
            await cartPage.waitForLoaded();
            await cartPage.removeItem("Aurora Backpack");
        });

        await test.step("11. Then the cart contains \"Nimbus Bike Light\"", async () => {
            expect(await cartPage.getItemNames()).toContain("Nimbus Bike Light");
        });

        await test.step("12. And the cart does not contain \"Aurora Backpack\"", async () => {
            expect(await cartPage.getItemNames()).not.toContain("Aurora Backpack");
        });
    });

    test("Maximum quantity boundary @cart @ui @boundary @p1", async ({ loginPage, inventoryPage, cartPage, checkoutPage, api, page }) => {
        await test.step("13. Background: Given the shopper is on the login page", async () => {
            await loginPage.open();
        });

        await test.step("14. Background: And the shopper logs in with valid credentials", async () => {
            await loginPage.loginAs(DEMO_USERS.standard.username, DEMO_USERS.standard.password);
        });

        await test.step("15. When the shopper adds \"Aurora Backpack\" to the cart", async () => {
            await inventoryPage.addProductToCart("Aurora Backpack");
        });

        await test.step("16. And the shopper sets the quantity of \"Aurora Backpack\" to 10", async () => {
            await cartPage.updateQuantity("Aurora Backpack", 10);
        });

        await test.step("17. Then the quantity of \"Aurora Backpack\" is 10", async () => {
            await expect(cartPage.itemRow("Aurora Backpack").getByLabel("Quantity for Aurora Backpack")).toHaveValue('10');
        });

        await test.step("18. When the shopper sets the quantity of \"Aurora Backpack\" to 11", async () => {
            await cartPage.updateQuantity("Aurora Backpack", 11);
        });

        await test.step("19. Then the error \"Maximum 10 units per product.\" is shown", async () => {
            await expect(page.getByRole('alert')).toContainText("Maximum 10 units per product.");
        });
    });

    test("Checkout is blocked for an empty cart @cart @ui @negative @p2", async ({ loginPage, inventoryPage, cartPage, checkoutPage, api, page }) => {
        await test.step("20. Background: Given the shopper is on the login page", async () => {
            await loginPage.open();
        });

        await test.step("21. Background: And the shopper logs in with valid credentials", async () => {
            await loginPage.loginAs(DEMO_USERS.standard.username, DEMO_USERS.standard.password);
        });

        await test.step("22. When the shopper opens the cart without adding a product", async () => {
            await inventoryPage.goToCart();
            await cartPage.waitForLoaded();
        });

        await test.step("23. And the shopper proceeds to checkout", async () => {
            await cartPage.goToCheckout();
            await checkoutPage.waitForLoaded();
        });

        await test.step("24. Then the error \"Your cart is empty. Add a product before checking out.\" is shown", async () => {
            await expect(page.getByRole('alert')).toContainText("Your cart is empty. Add a product before checking out.");
        });
    });

    test("Out-of-stock product cannot be added @cart @ui @negative @p2", async ({ loginPage, inventoryPage, cartPage, checkoutPage, api, page }) => {
        await test.step("25. Background: Given the shopper is on the login page", async () => {
            await loginPage.open();
        });

        await test.step("26. Background: And the shopper logs in with valid credentials", async () => {
            await loginPage.loginAs(DEMO_USERS.standard.username, DEMO_USERS.standard.password);
        });

        await test.step("27. Then the product \"Orbit Notebook\" is marked out of stock", async () => {
            expect(await inventoryPage.isOutOfStock("Orbit Notebook")).toBe(true);
        });
    });
});
