/**
 * AI-GENERATED DRAFT - HUMAN APPROVAL REQUIRED
 * Source: features\api-products.feature
 * Generated: 2026-12-04T10:02:04.824Z
 *
 * The assistant writes drafts only. A tester must review locators, assertions,
 * test data, cleanup and failure handling before this file is executed or
 * committed. Do not treat this output as approved automation.
 */
import { test, expect } from '@fixtures/app.fixtures';
import type { APIResponse } from '@playwright/test';
import { DEMO_USERS } from '@config/demo';
import { UserFactory } from '@testdata/UserFactory';
import { normalizeProduct, round2 } from '@api/ShopApi';

test.describe("Product and order API", () => {

    test("Product catalogue returns valid products @api @positive @smoke @p0", async ({ loginPage, inventoryPage, cartPage, checkoutPage, api, page }) => {
        let productsResponse: APIResponse;

        await test.step("1. When the API client authenticates with valid credentials", async () => {
            await api.authenticate(DEMO_USERS.standard.username, DEMO_USERS.standard.password);
        });

        await test.step("2. And the API client requests the product catalogue", async () => {
            productsResponse = await api.getProducts();
            expect(productsResponse.status()).toBe(200);
        });

        await test.step("3. Then every product has an id, a display name, a positive price and a currency", async () => {
            const productBody = await productsResponse.json();
            for (const product of productBody.products) {
              const normalised = normalizeProduct(product);
              expect(normalised.id).toMatch(/^p-\d+$/);
              expect(normalised.title.length).toBeGreaterThan(0);
              expect(normalised.price).toBeGreaterThan(0);
              expect(normalised.currency).toBe("USD");
            }
        });
    });

    test("Protected endpoints reject missing credentials @api @negative @security @p1", async ({ loginPage, inventoryPage, cartPage, checkoutPage, api, page }) => {
        let loginResponse: APIResponse, cartResponse: APIResponse;

        await test.step("4. When the API client logs in with an invalid password", async () => {
            loginResponse = await api.login(DEMO_USERS.standard.username, 'wrong-password');
        });

        await test.step("5. Then the response status is 401", async () => {
            expect(loginResponse.status()).toBe(401);
        });

        await test.step("6. When the API client requests the cart without a token", async () => {
            cartResponse = await api.getCart();
        });

        await test.step("7. Then the response status is 401", async () => {
            expect(cartResponse.status()).toBe(401);
        });
    });

    test("Cart quantity limits @api @boundary @p1", async ({ loginPage, inventoryPage, cartPage, checkoutPage, api, page }) => {
        let addResponse: APIResponse;

        await test.step("8. Given the API client authenticates with valid credentials", async () => {
            await api.authenticate(DEMO_USERS.standard.username, DEMO_USERS.standard.password);
        });

        await test.step("9. When the API client adds 11 units of \"Aurora Backpack\"", async () => {
            addResponse = await api.addItem('p-1001', 11);
        });

        await test.step("10. Then the response status is 400", async () => {
            expect(addResponse.status()).toBe(400);
        });

        await test.step("11. When the API client adds 10 units of \"Aurora Backpack\"", async () => {
            addResponse = await api.addItem('p-1001', 10);
        });

        await test.step("12. Then the response status is 201", async () => {
            expect(addResponse.status()).toBe(201);
        });

        await test.step("13. And the cart item count is 10", async () => {
            const cartBody = await addResponse.json();
            expect(cartBody.itemCount).toBe(10);
        });
    });

    test("Out-of-stock product is rejected @api @negative @p2", async ({ loginPage, inventoryPage, cartPage, checkoutPage, api, page }) => {
        let addResponse: APIResponse;

        await test.step("14. Given the API client authenticates with valid credentials", async () => {
            await api.authenticate(DEMO_USERS.standard.username, DEMO_USERS.standard.password);
        });

        await test.step("15. When the API client adds \"Orbit Notebook\" to the cart", async () => {
            addResponse = await api.addItem('p-1004', 1);
        });

        await test.step("16. Then the response status is 409", async () => {
            expect(addResponse.status()).toBe(409);
        });
    });

    test("Order total is calculated correctly @api @regression @p1", async ({ loginPage, inventoryPage, cartPage, checkoutPage, api, page }) => {
        let addResponse: APIResponse, orderResponse: APIResponse;

        await test.step("17. Given the API client authenticates with valid credentials", async () => {
            await api.authenticate(DEMO_USERS.standard.username, DEMO_USERS.standard.password);
        });

        await test.step("18. When the API client adds 2 units of \"Aurora Backpack\"", async () => {
            addResponse = await api.addItem('p-1001', 2);
        });

        await test.step("19. And the API client creates an order for a synthetic customer", async () => {
            orderResponse = await api.createOrder(UserFactory.customer('positive'));
        });

        await test.step("20. Then the order total equals subtotal plus shipping plus tax", async () => {
            const orderBody = await orderResponse.json();
            expect(orderBody.total).toBe(round2(orderBody.subtotal + orderBody.shipping + orderBody.tax));
        });

        await test.step("21. And the cart is empty after checkout", async () => {
            const emptyCart = await api.getCart();
            expect((await emptyCart.json()).itemCount).toBe(0);
        });
    });
});
