import { test as base, expect } from '@playwright/test';
import { ShopApi } from '../api/ShopApi';
import { DEMO_USERS, PRODUCTS } from '../config/demo';
import { CartPage } from '../pages/CartPage';
import { CheckoutPage } from '../pages/CheckoutPage';
import { InventoryPage } from '../pages/InventoryPage';
import { LoginPage } from '../pages/LoginPage';
import { UserFactory } from '../testdata/UserFactory';

export interface AppFixtures {
    loginPage: LoginPage;
    inventoryPage: InventoryPage;
    cartPage: CartPage;
    checkoutPage: CheckoutPage;
    api: ShopApi;
    users: typeof DEMO_USERS;
    products: typeof PRODUCTS;
    userFactory: typeof UserFactory;
}

export const test = base.extend<AppFixtures>({
    loginPage: async ({ page }, use) => use(new LoginPage(page)),
    inventoryPage: async ({ page }, use) => use(new InventoryPage(page)),
    cartPage: async ({ page }, use) => use(new CartPage(page)),
    checkoutPage: async ({ page }, use) => use(new CheckoutPage(page)),
    api: async ({ request }, use) => use(new ShopApi(request)),
    users: async ({}, use) => use(DEMO_USERS),
    products: async ({}, use) => use(PRODUCTS),
    userFactory: async ({}, use) => use(UserFactory),
});

export { expect };
