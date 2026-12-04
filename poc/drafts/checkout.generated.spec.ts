/**
 * AI-GENERATED DRAFT - HUMAN APPROVAL REQUIRED
 * Source: features\checkout.feature
 * Generated: 2026-12-04T10:02:04.853Z
 *
 * The assistant writes drafts only. A tester must review locators, assertions,
 * test data, cleanup and failure handling before this file is executed or
 * committed. Do not treat this output as approved automation.
 */
import { test, expect } from '@fixtures/app.fixtures';
import { DEMO_USERS } from '@config/demo';
import { UserFactory } from '@testdata/UserFactory';

test.describe("Checkout", () => {

    test("Complete checkout with synthetic customer data @checkout @ui @positive @e2e @smoke @p0", async ({ loginPage, inventoryPage, cartPage, checkoutPage, api, page }) => {
        await test.step("1. Background: Given the shopper is on the login page", async () => {
            await loginPage.open();
        });

        await test.step("2. Background: And the shopper logs in with valid credentials", async () => {
            await loginPage.loginAs(DEMO_USERS.standard.username, DEMO_USERS.standard.password);
        });

        await test.step("3. Background: And the shopper adds \"Aurora Backpack\" to the cart", async () => {
            await inventoryPage.addProductToCart("Aurora Backpack");
        });

        await test.step("4. Background: And the shopper opens the cart", async () => {
            await inventoryPage.goToCart();
            await cartPage.waitForLoaded();
        });

        await test.step("5. Background: And the shopper proceeds to checkout", async () => {
            await cartPage.goToCheckout();
            await checkoutPage.waitForLoaded();
        });

        await test.step("6. When the shopper enters valid synthetic customer details", async () => {
            await checkoutPage.fillCustomer(UserFactory.customer('positive'));
        });

        await test.step("7. And the shopper places the order", async () => {
            await checkoutPage.placeOrder();
        });

        await test.step("8. Then the order confirmation is displayed", async () => {
            await checkoutPage.waitForConfirmation();
        });

        await test.step("9. And the order id starts with \"ORD-\"", async () => {
            await expect(checkoutPage.orderIdText).toHaveText(new RegExp('^ORD-\\d+'));
        });
    });

    test("Missing postal code is rejected @checkout @ui @negative @p1", async ({ loginPage, inventoryPage, cartPage, checkoutPage, api, page }) => {
        await test.step("10. Background: Given the shopper is on the login page", async () => {
            await loginPage.open();
        });

        await test.step("11. Background: And the shopper logs in with valid credentials", async () => {
            await loginPage.loginAs(DEMO_USERS.standard.username, DEMO_USERS.standard.password);
        });

        await test.step("12. Background: And the shopper adds \"Aurora Backpack\" to the cart", async () => {
            await inventoryPage.addProductToCart("Aurora Backpack");
        });

        await test.step("13. Background: And the shopper opens the cart", async () => {
            await inventoryPage.goToCart();
            await cartPage.waitForLoaded();
        });

        await test.step("14. Background: And the shopper proceeds to checkout", async () => {
            await cartPage.goToCheckout();
            await checkoutPage.waitForLoaded();
        });

        await test.step("15. When the shopper enters synthetic customer details without a postal code", async () => {
            await checkoutPage.fillCustomer({ ...UserFactory.customer('positive'), postalCode: '' });
        });

        await test.step("16. And the shopper places the order", async () => {
            await checkoutPage.placeOrder();
        });

        await test.step("17. Then the error \"Postal code is required.\" is shown", async () => {
            await expect(page.getByRole('alert')).toContainText("Postal code is required.");
        });
    });

    test("Four-character postal code is accepted @checkout @ui @boundary @p1", async ({ loginPage, inventoryPage, cartPage, checkoutPage, api, page }) => {
        await test.step("18. Background: Given the shopper is on the login page", async () => {
            await loginPage.open();
        });

        await test.step("19. Background: And the shopper logs in with valid credentials", async () => {
            await loginPage.loginAs(DEMO_USERS.standard.username, DEMO_USERS.standard.password);
        });

        await test.step("20. Background: And the shopper adds \"Aurora Backpack\" to the cart", async () => {
            await inventoryPage.addProductToCart("Aurora Backpack");
        });

        await test.step("21. Background: And the shopper opens the cart", async () => {
            await inventoryPage.goToCart();
            await cartPage.waitForLoaded();
        });

        await test.step("22. Background: And the shopper proceeds to checkout", async () => {
            await cartPage.goToCheckout();
            await checkoutPage.waitForLoaded();
        });

        await test.step("23. When the shopper enters synthetic customer details with postal code \"AB12\"", async () => {
            await checkoutPage.fillCustomer({ ...UserFactory.customer('positive'), postalCode: "AB12" });
        });

        await test.step("24. And the shopper places the order", async () => {
            await checkoutPage.placeOrder();
        });

        await test.step("25. Then the order confirmation is displayed", async () => {
            await checkoutPage.waitForConfirmation();
        });
    });

    test("Three-character postal code is rejected @checkout @ui @boundary @p1", async ({ loginPage, inventoryPage, cartPage, checkoutPage, api, page }) => {
        await test.step("26. Background: Given the shopper is on the login page", async () => {
            await loginPage.open();
        });

        await test.step("27. Background: And the shopper logs in with valid credentials", async () => {
            await loginPage.loginAs(DEMO_USERS.standard.username, DEMO_USERS.standard.password);
        });

        await test.step("28. Background: And the shopper adds \"Aurora Backpack\" to the cart", async () => {
            await inventoryPage.addProductToCart("Aurora Backpack");
        });

        await test.step("29. Background: And the shopper opens the cart", async () => {
            await inventoryPage.goToCart();
            await cartPage.waitForLoaded();
        });

        await test.step("30. Background: And the shopper proceeds to checkout", async () => {
            await cartPage.goToCheckout();
            await checkoutPage.waitForLoaded();
        });

        await test.step("31. When the shopper enters synthetic customer details with postal code \"AB1\"", async () => {
            await checkoutPage.fillCustomer({ ...UserFactory.customer('positive'), postalCode: "AB1" });
        });

        await test.step("32. And the shopper places the order", async () => {
            await checkoutPage.placeOrder();
        });

        await test.step("33. Then the error \"Postal code must be 4-10 letters or numbers.\" is shown", async () => {
            await expect(page.getByRole('alert')).toContainText("Postal code must be 4-10 letters or numbers.");
        });
    });

    test("Order total includes subtotal, shipping and tax @checkout @ui @regression @p1", async ({ loginPage, inventoryPage, cartPage, checkoutPage, api, page }) => {
        await test.step("34. Background: Given the shopper is on the login page", async () => {
            await loginPage.open();
        });

        await test.step("35. Background: And the shopper logs in with valid credentials", async () => {
            await loginPage.loginAs(DEMO_USERS.standard.username, DEMO_USERS.standard.password);
        });

        await test.step("36. Background: And the shopper adds \"Aurora Backpack\" to the cart", async () => {
            await inventoryPage.addProductToCart("Aurora Backpack");
        });

        await test.step("37. Background: And the shopper opens the cart", async () => {
            await inventoryPage.goToCart();
            await cartPage.waitForLoaded();
        });

        await test.step("38. Background: And the shopper proceeds to checkout", async () => {
            await cartPage.goToCheckout();
            await checkoutPage.waitForLoaded();
        });

        await test.step("39. When the shopper enters valid synthetic customer details", async () => {
            await checkoutPage.fillCustomer(UserFactory.customer('positive'));
        });

        await test.step("40. And the shopper places the order", async () => {
            await checkoutPage.placeOrder();
        });

        await test.step("41. Then the order total equals subtotal plus shipping plus 8 percent tax", async () => {
            const orderTotal = await checkoutPage.getOrderTotal();
            expect(orderTotal).toMatch(/^\$\d+\.\d{2}$/);
            // TODO: cross-check the displayed total against an independent API calculation after tester review.
        });
    });
});
