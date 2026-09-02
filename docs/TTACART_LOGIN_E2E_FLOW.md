# TTACart Login & End-to-End Add-to-Cart Flow

This document describes the login flow and the end-to-end (E2E) product selection + add-to-cart test case for the TTACart application.

---

## Table of Contents

1. [Overview](#overview)
2. [Login Flow](#login-flow)
   - [Credentials](#credentials)
   - [Login Page Object](#login-page-object)
   - [Login Test Steps](#login-test-steps)
3. [End-to-End: Select Product & Add to Cart](#end-to-end-select-product--add-to-cart)
   - [Test Scenario](#test-scenario)
   - [Page Objects Involved](#page-objects-involved)
   - [Test Steps](#test-steps)
   - [Code Reference](#code-reference)
4. [Running the Tests](#running-the-tests)

---

## Overview

The TTACart application is a demo e-commerce site used for test automation practice. The E2E flow covers:

1. **Authentication** — logging in with valid credentials.
2. **Product Selection** — browsing the inventory and choosing a product.
3. **Add to Cart** — adding the selected product to the shopping cart.
4. **Cart Verification** — confirming the correct product appears in the cart.

---

## Login Flow

### Credentials

| Username        | Password    | Role        |
|-----------------|-------------|-------------|
| `standard_user` | `tta_secret`| Standard user |

> The credentials are hard-coded in the demo application. In a real-world scenario these would come from environment variables or a secrets manager.

### Login Page Object

**File:** `src/pages/LoginPage.ts`

| Element                | Locator                              | Action     |
|------------------------|--------------------------------------|------------|
| Username input         | `[data-test="username"]`             | `fill()`   |
| Password input         | `[data-test="password"]`             | `fill()`   |
| Login button           | `[data-test="login-button"]`         | `click()`  |
| Error message box      | `[data-test="error"]`                | —          |
| Login credentials hint | `[data-test="login-credentials"]`    | —          |

**Key Methods:**

```typescript
const login = new LoginPage(page);
await login.open();                           // Navigates to /playwright/ttacart/index.html
await login.loginAs('standard_user', 'tta_secret'); // Fills credentials and submits
```

### Login Test Steps

**File:** `src/tests/Login/login.spec.ts`

```typescript
test('logs in with valid credentials @p0', async ({ page }) => {
    // Step 1 — Open login page
    await loginPage.open();

    // Step 2 — Enter username and password, click Login
    await loginPage.loginAs('standard_user', 'tta_secret');

    // Step 3 — Verify the login button is no longer visible (redirected to inventory)
    await expect(page.locator('[data-test="login-button"]')).toBeHidden();
});
```

---

## End-to-End: Select Product & Add to Cart

### Test Scenario

**As a** logged-in user  
**I want to** select a product from the inventory  
**So that** I can add it to my shopping cart and verify it appears there.

### Page Objects Involved

| Page Object    | File                              | Responsibility                        |
|----------------|-----------------------------------|---------------------------------------|
| `LoginPage`    | `src/pages/LoginPage.ts`          | Authenticate the user                 |
| `InventoryPage`| `src/pages/InventoryPage.ts`      | List products, add to cart, go to cart|
| `CartPage`     | `src/pages/CartPage.ts`           | Verify cart contents, checkout        |

#### Inventory Page Key Locators

| Element           | Locator                                   |
|-------------------|-------------------------------------------|
| Inventory list    | `[data-test="inventory-list"]`            |
| Product item      | `[data-test="inventory-item"]`            |
| Product name      | `[data-test="inventory-item-name"]`       |
| Add-to-cart btn   | `[data-test="add-to-cart-<product-slug>"]`|
| Cart link         | `[data-test="shopping-cart-link"]`        |
| Cart badge        | `[data-test="shopping-cart-badge"]`       |

#### Cart Page Key Locators

| Element               | Locator                              |
|-----------------------|--------------------------------------|
| Cart list             | `[data-test="cart-list"]`            |
| Cart item name        | `[data-test="inventory-item-name"]`  |
| Checkout button       | `[data-test="checkout"]`             |
| Continue shopping btn | `[data-test="continue-shopping"]`    |
| Remove item btn       | `[data-test="remove-<product-slug>"]`|

### Test Steps

1. **Open the TTACart login page** (`/playwright/ttacart/index.html`).
2. **Login** using `standard_user` / `tta_secret`.
3. **Wait for the inventory page** to load (inventory grid visible).
4. **Select a product** by name, e.g. *Sauce Labs Backpack*.
5. **Click "Add to cart"** for that product.
6. **Verify the cart badge** updates to show `1` item.
7. **Click the cart icon** to navigate to the cart page.
8. **Verify the cart page** loads and contains the expected product name.
9. **Verify the item count** in the cart is exactly `1`.

### Code Reference

**File:** `src/tests/e2e/e2e_AddToCart.spec.ts`

```typescript
import { test, expect } from '@playwright/test';
import { LoginPage } from '@pages/LoginPage';
import { InventoryPage } from '@pages/InventoryPage';
import { CartPage } from '@pages/CartPage';

let loginPage: LoginPage;
let inventoryPage: InventoryPage;
let cartPage: CartPage;

test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    inventoryPage = new InventoryPage(page);
    cartPage = new CartPage(page);

    // Step 1 & 2 — Open and login
    await loginPage.open();
    await loginPage.loginAs('standard_user', 'tta_secret');
});

test('login, select a product and add to cart @e2e @p0', async () => {
    const productName = 'Sauce Labs Backpack';

    // Step 3 — Wait for inventory
    await inventoryPage.waitForPageLoaded();

    // Step 4 & 5 — Add product to cart
    await inventoryPage.addProductToCart(productName);

    // Step 6 — Verify badge
    const badgeCount = await inventoryPage.getCartBadgeCount();
    expect(badgeCount).toBe('1');

    // Step 7 — Go to cart
    await inventoryPage.goToCart();
    await cartPage.waitForPageLoaded();

    // Step 8 & 9 — Verify cart contents
    const cartNames = await cartPage.getCartItemNames();
    expect(cartNames).toContain(productName);
    expect(await cartPage.getCartItemCount()).toBe(1);
});
```

---

## Running the Tests

### Run only the login test

```bash
npx playwright test src/tests/Login/login.spec.ts
```

### Run only the E2E add-to-cart test

```bash
npx playwright test src/tests/e2e/e2e_AddToCart.spec.ts
```

### Run in headed mode (see the browser)

```bash
npx playwright test src/tests/e2e/e2e_AddToCart.spec.ts --headed
```

### Run with a specific tag

```bash
npx playwright test --grep "@e2e"
npx playwright test --grep "@p0"
```

---

## Architecture Notes

- **Page Object Model (POM):** Every page has its own class. Locators are private and exposed only through action methods (`addProductToCart`, `goToCart`, etc.).
- **UtilElementLocator:** All clicks, fills, and waits go through `this.el.*` so every interaction is logged with a scope prefix (e.g. `[InventoryPage] click [data-test="add-to-cart-sauce-labs-backpack"]`).
- **Winston Logger:** Structured logs go to console and `logs/combined.log` for CI debugging.
- **Test Steps:** Playwright's `test.step()` wraps each phase so the HTML / TTA report shows a clear timeline.

---

*Last updated: 2026-09-02*
