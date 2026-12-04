# AI Code Review and Refactoring Evidence

## 1. Review target

The assistant reviewed the intentionally brittle sample `samples/brittle-checkout.spec.ts`.

Evidence: `evidence/code-review-before.md`

Result: **13 findings** – 7 high, 3 medium, 2 low, 1 info. The rule-based maintainability score was **0/100**, which is expected because the sample intentionally contains every common anti-pattern.

## 2. Findings summary

| ID | Severity | Finding | Evidence |
|---|---|---|---|
| F-001 | High | Absolute external URL | `page.goto('https://app.thetestingacademy.com/...')` |
| F-002 | High | Hard-coded credential in fill call | `.fill('test_user')` |
| F-003 | High | Hard-coded credential in fill call | `.fill('TestPass1!')` |
| F-004 | High | Forced interaction | `.click({ force: true })` |
| F-005 | High | Hard-coded sleep | `waitForTimeout(5000)` |
| F-006 | High | Hard-coded sleep | `waitForTimeout(3000)` |
| F-007 | High | Assertion that can never fail | `expect(true).toBe(true)` |
| F-008 | Medium | XPath locator | `xpath=//div[@class="inventory_list"]/...` |
| F-009 | Medium | Index-based locator | `page.locator('button').nth(2)` |
| F-010 | Medium | Weak assertion | `expect(await page.title()).toBeTruthy()` |
| F-011 | Low | Console logging | `console.log('starting checkout test')` |
| F-012 | Low | No `test.step()` structure | File has no timeline |
| F-013 | Info | Many raw locators | Repeated raw `page.locator(...)` calls |

## 3. Before: brittle sample

```ts
await page.goto('https://app.thetestingacademy.com/playwright/ttacart/index.html');
await page.locator('[data-test="username"]').fill('test_user');
await page.locator('[data-test="password"]').fill('TestPass1!');
await page.locator('[data-test="login-button"]').click({ force: true });

await page.waitForTimeout(5000);

await page.locator('xpath=//div[@class="inventory_list"]/div[1]//button').click();
await page.locator('[data-test="shopping-cart-link"]').click();
await page.waitForTimeout(3000);

await page.locator('button').nth(2).click();
await page.locator('[data-test="firstName"]').fill('Avery');
await page.locator('[data-test="postalCode"]').fill('AB12');
await page.locator('[data-test="continue"]').click();

expect(await page.title()).toBeTruthy();
expect(true).toBe(true);
```

Problems: environment-coupled URL, hard-coded credentials, forced click, fixed sleeps, structural XPath, index-based locator, weak/no-op assertions, no page objects, no test steps, no synthetic data factory.

## 4. After: approved automation

### 4.1 Page objects use accessible locators

`src/pages/LoginPage.ts`:

```ts
this.heading = page.getByRole('heading', { name: 'QA Shop Login' });
this.usernameInput = page.getByLabel('Username', { exact: true });
this.passwordInput = page.getByLabel('Password', { exact: true });
this.submitButton = page.getByRole('button', { name: 'Sign in', exact: true });
this.errorAlert = page.getByRole('alert');
```

`src/pages/CheckoutPage.ts`:

```ts
this.firstNameInput = page.getByLabel('First name', { exact: true });
this.lastNameInput = page.getByLabel('Last name', { exact: true });
this.postalCodeInput = page.getByLabel('Postal code', { exact: true });
this.placeOrderButton = page.getByRole('button', { name: 'Place order', exact: true });
```

### 4.2 Fixtures inject the dependencies

`src/fixtures/app.fixtures.ts`:

```ts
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
```

### 4.3 Tests use steps and specific assertions

`tests/ui/checkout.spec.ts`:

```ts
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
```

### 4.4 Wait strategy

- Removed all `waitForTimeout`.
- Replaced with `expect(...).toBeVisible()`, `expect(page).toHaveURL(...)`, and page-object waits for the actual UI state.
- Kept Playwright's auto-waiting and web-first assertions.

### 4.5 Data

`src/testdata/UserFactory.ts`:

```ts
static customer(caseType: CustomerCase = 'positive'): SyntheticCustomer {
    if (caseType === 'boundary') {
        return {
            firstName: 'A',
            lastName: 'Z',
            postalCode: 'AB12',
            email: 'a.z.0001@example.test',
            case: caseType,
            synthetic: true,
        };
    }
    // positive/negative/empty cases...
}
```

- No real PII.
- Reserved `.test` email domain.
- Positive, boundary, negative and empty cases.
- Seedable generator for reproducible evidence (`testdata/generated/synthetic-data.json`).

## 5. Before/after mapping

| Pattern | Before | After |
|---|---|---|
| Environment | Hard-coded external URL | `baseURL` + local mock app |
| Credentials | Literal in test | Central config + synthetic env defaults |
| Locators | XPath, `nth()`, raw CSS | Role/label page-object locators |
| Waits | `waitForTimeout(5000)` | Web-first assertions and URL waits |
| Assertions | `toBeTruthy`, `expect(true)` | Specific order ID, total, URL, count, status |
| Structure | One long test body | Page objects + fixtures + `test.step` |
| Data | Literal customer values | Synthetic factory + seeded generator |
| Cleanup | None | Server session isolation; order/session lifecycle in app |

## 6. Tester decisions

| Recommendation | Decision |
|---|---|
| Replace fixed sleeps with web-first assertions | Accepted |
| Replace XPath/`nth()` with role/label locators | Accepted |
| Centralise locators in page objects | Accepted |
| Use typed fixtures | Accepted |
| Use synthetic data factory | Accepted |
| Keep a contract normaliser for API v2 | Accepted temporarily; schema update required for permanent change |
| Auto-apply AI patch | Rejected – all changes reviewed manually |

## 7. Evidence

- AI review: `evidence/code-review-before.md`
- Page-object review: `evidence/code-review-page-object.md`
- Working refactored suite: `tests/`
- Execution: `evidence/test-run.txt` (21 passed)
- Validation: `docs/TESTER_VALIDATION.md`
