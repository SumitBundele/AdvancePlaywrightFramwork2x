import { test, expect } from '@playwright/test';
import { LoginPage } from '@pages/LoginPage';
import { InventoryPage } from '@pages/InventoryPage';
import { CartPage } from '@pages/CartPage';
import { createLogger } from '@utils/logger';

const log = createLogger('e2e_AddToCart.spec');

test.describe('TTACart - E2E Add to Cart', () => {
    let loginPage: LoginPage;
    let inventoryPage: InventoryPage;
    let cartPage: CartPage;

    test.beforeEach(async ({ page }) => {
        loginPage = new LoginPage(page);
        inventoryPage = new InventoryPage(page);
        cartPage = new CartPage(page);

        await test.step('Open TTACart and login', async () => {
            log.info('Opening TTACart login page');
            await loginPage.open();

            log.info('Logging in as standard_user');
            await loginPage.loginAs('standard_user', 'tta_secret');
        });
    });

    test('login, select a product and add to cart @e2e @p0', async ({ page }) => {
        const productName = 'Sauce Labs Backpack';

        await test.step('Verify inventory page is loaded', async () => {
            log.info('Waiting for inventory page');
            await inventoryPage.waitForPageLoaded();
        });

        await test.step(`Add "${productName}" to cart`, async () => {
            log.info(`Adding ${productName} to cart`);
            await inventoryPage.addProductToCart(productName);
        });

        await test.step('Verify cart badge shows 1 item', async () => {
            log.info('Checking cart badge count');
            const badgeCount = await inventoryPage.getCartBadgeCount();
            expect(badgeCount).toBe('1');
        });

        await test.step('Navigate to cart and verify item', async () => {
            log.info('Navigating to cart page');
            await inventoryPage.goToCart();
            await cartPage.waitForPageLoaded();

            log.info('Verifying cart contains the expected product');
            const cartNames = await cartPage.getCartItemNames();
            expect(cartNames).toContain(productName);
            expect(await cartPage.getCartItemCount()).toBe(1);
        });
    });

    test('login, add multiple products to cart @e2e', async () => {
        const products = ['Sauce Labs Backpack', 'Sauce Labs Bike Light'];

        await test.step('Verify inventory page is loaded', async () => {
            await inventoryPage.waitForPageLoaded();
        });

        await test.step('Add multiple products to cart', async () => {
            for (const product of products) {
                log.info(`Adding ${product} to cart`);
                await inventoryPage.addProductToCart(product);
            }
        });

        await test.step('Navigate to cart and verify items', async () => {
            await inventoryPage.goToCart();
            await cartPage.waitForPageLoaded();

            const cartNames = await cartPage.getCartItemNames();
            for (const product of products) {
                expect(cartNames).toContain(product);
            }
            expect(await cartPage.getCartItemCount()).toBe(products.length);
        });
    });
});
