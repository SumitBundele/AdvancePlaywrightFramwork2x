import { test, expect } from '../../src/fixtures/app.fixtures';

test.describe('US-3 Checkout @ui', () => {
    test.beforeEach(async ({ loginPage, inventoryPage, cartPage, users, products }) => {
        await loginPage.open();
        await loginPage.loginAs(users.standard.username, users.standard.password);
        await inventoryPage.waitForLoaded();
        await inventoryPage.addProductToCart(products.backpack);
        await inventoryPage.goToCart();
        await cartPage.waitForLoaded();
        await cartPage.goToCheckout();
    });

    test('positive: synthetic customer completes checkout @positive @e2e @smoke @p0', async ({
        checkoutPage,
        userFactory,
    }) => {
        const customer = userFactory.customer('positive');
        await checkoutPage.waitForLoaded();
        await checkoutPage.fillCustomer(customer);
        await checkoutPage.placeOrder();
        await checkoutPage.waitForConfirmation();

        await expect(checkoutPage.confirmation).toBeVisible();
        expect(await checkoutPage.getOrderId()).toMatch(/^ORD-\d+$/);
        expect(await checkoutPage.getOrderTotal()).toMatch(/^\$\d+\.\d{2}$/);
        expect(customer.synthetic).toBe(true);
    });

    test('negative: missing postal code shows validation feedback @negative @p1', async ({
        checkoutPage,
        userFactory,
    }) => {
        const customer = { ...userFactory.customer('positive'), postalCode: '' };
        await checkoutPage.waitForLoaded();
        await checkoutPage.fillCustomer(customer);
        await checkoutPage.placeOrder();

        await expect(checkoutPage.errorAlert).toContainText(/postal code is required/i);
        await expect(checkoutPage.heading).toBeVisible();
        await expect(checkoutPage.confirmation).toBeHidden();
    });

    test('boundary: 4-character postal code is accepted @boundary @p1', async ({
        checkoutPage,
        userFactory,
    }) => {
        const customer = userFactory.customer('boundary');
        expect(customer.postalCode).toHaveLength(4);

        await checkoutPage.waitForLoaded();
        await checkoutPage.fillCustomer(customer);
        await checkoutPage.placeOrder();
        await checkoutPage.waitForConfirmation();

        await expect(checkoutPage.confirmation).toBeVisible();
    });

    test('boundary: 3-character postal code is rejected @boundary @p1', async ({
        checkoutPage,
        userFactory,
    }) => {
        const customer = userFactory.customer('negative');
        expect(customer.postalCode).toHaveLength(3);

        await checkoutPage.waitForLoaded();
        await checkoutPage.fillCustomer(customer);
        await checkoutPage.placeOrder();

        await expect(checkoutPage.errorAlert).toContainText(/4-10/i);
        await expect(checkoutPage.confirmation).toBeHidden();
    });
});
