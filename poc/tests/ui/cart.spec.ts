import { test, expect } from '../../src/fixtures/app.fixtures';

test.describe('US-2 Shopping cart @ui', () => {
    test.beforeEach(async ({ loginPage, inventoryPage, users }) => {
        await loginPage.open();
        await loginPage.loginAs(users.standard.username, users.standard.password);
        await inventoryPage.waitForLoaded();
    });

    test('positive: adding a product updates the badge and cart @positive @smoke @p0', async ({
        inventoryPage,
        cartPage,
        products,
    }) => {
        await inventoryPage.addProductToCart(products.backpack);
        await expect(inventoryPage.cartBadge).toHaveText('1');

        await inventoryPage.goToCart();
        await cartPage.waitForLoaded();

        expect(await cartPage.getItemNames()).toEqual([products.backpack]);
        expect(await cartPage.getItemCount()).toBe(1);
    });

    test('regression: removing one of two products keeps the correct item @regression @p1', async ({
        inventoryPage,
        cartPage,
        products,
    }) => {
        await inventoryPage.addProductToCart(products.backpack);
        await inventoryPage.addProductToCart(products.bikeLight);
        await expect(inventoryPage.cartBadge).toHaveText('2');

        await inventoryPage.goToCart();
        await cartPage.waitForLoaded();
        await cartPage.removeItem(products.backpack);

        await expect(cartPage.itemRow(products.backpack)).toHaveCount(0);
        await expect(cartPage.itemRow(products.bikeLight)).toBeVisible();
        expect(await cartPage.getItemCount()).toBe(1);
    });

    test('boundary: quantity 10 is accepted and 11 is rejected @boundary @p1', async ({
        inventoryPage,
        cartPage,
        products,
    }) => {
        await inventoryPage.addProductToCart(products.backpack);
        await inventoryPage.goToCart();
        await cartPage.waitForLoaded();

        await cartPage.updateQuantity(products.backpack, 10);
        await expect(cartPage.itemRow(products.backpack).getByLabel(`Quantity for ${products.backpack}`)).toHaveValue('10');
        await expect(cartPage.errorAlert).toBeHidden();

        await cartPage.updateQuantity(products.backpack, 11);
        await expect(cartPage.errorAlert).toContainText(/maximum 10/i);
        await expect(cartPage.itemRow(products.backpack).getByLabel(`Quantity for ${products.backpack}`)).toHaveValue('10');
    });

    test('negative: checkout is blocked when the cart is empty @negative @p2', async ({
        inventoryPage,
        cartPage,
    }) => {
        await inventoryPage.goToCart();
        await cartPage.waitForLoaded();

        expect(await cartPage.isEmpty()).toBe(true);
        await cartPage.goToCheckout();

        await expect(cartPage.heading).toBeVisible();
        await expect(cartPage.errorAlert).toContainText(/cart is empty/i);
    });

    test('negative: out-of-stock product cannot be added @negative @p2', async ({
        inventoryPage,
        products,
    }) => {
        expect(await inventoryPage.isOutOfStock(products.outOfStock)).toBe(true);
        await expect(
            inventoryPage.productCard(products.outOfStock).getByRole('button', { name: 'Add to cart' }),
        ).toHaveCount(0);
    });
});
