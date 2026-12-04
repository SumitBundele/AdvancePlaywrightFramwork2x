# Locator Change and AI-Assisted Repair Demo

## 1. Scenario

The mock app supports two UI/API variants:

| Variant | Login username test id | Login button test id | Product API field |
|---|---|---|---|
| v1 | `data-test="username"` | `data-test="login-button"` | `title` |
| v2 | `data-test="user-name"` | `data-test="sign-in-button"` | `name` |

v2 simulates a front-end refactor plus a backend contract change. The main suite uses accessible role/label locators, so it should survive the UI change. A separate demo test intentionally uses the old data-test attributes so the failure can be reproduced.

## 2. Run the demo

```bash
# from the repo root
npm run poc:demo

# or from poc/
node scripts/demo-locator.mjs
```

The script:

1. Captures v1/v2 snapshots.
2. Switches the app to v2.
3. Runs the brittle demo tests.
4. Runs AI triage and repair.
5. Runs the main `@regression` suite under v2.
6. Restores v1 automatically.

## 3. Reproduced failure

Command:

```bash
npx playwright test --config playwright.demo.config.ts --grep=@brittle-login
```

Failure excerpt (`evidence/locator-failure.log`):

```text
Test timeout of 20000ms exceeded.
Error: locator.fill: Test timeout of 20000ms exceeded.
Call log:
  - waiting for locator('[data-test="username"]')

> 12 | await page.locator('[data-test="username"]').fill('test_user');
     |                                              ^
  at ...\demo\brittle-login.spec.ts:12:50
```

The test failed because `data-test="username"` no longer exists in v2.

## 4. AI triage

Evidence: `evidence/locator-triage.md`

| Field | Result |
|---|---|
| Classification | Locator drift / UI change |
| Severity | High |
| Confidence | High (log signature based) |
| Failing selector | `[data-test="username"]` |
| Likely location | `demo\brittle-login.spec.ts:12:50` |
| Rerun decision | Do not rerun until the locator is corrected; this is deterministic, not flaky |

Recommended actions:

1. Compare the failing selector with the current DOM.
2. Prefer role/label locators over data-test-only locators.
3. Run the locator assistant against the snapshot.
4. Update the page object in one place and rerun the single test.

## 5. AI locator repair

Evidence: `evidence/locator-repair.md`

Original selector: `[data-test="username"]`

| Rank | Confidence | Element | Replacement |
|---:|---|---|---|
| 1 | High | `<input> Username` | `page.getByLabel('Username')` |
| 2 | High | `<input> Username` | `page.getByTestId('user-name')` |
| 3 | Medium | `<input> Username` | `page.locator('#username')` |
| 4 | Medium | `<input> Username` | `page.locator('[name="username"]')` |

Example patch:

```diff
- page.locator('[data-test="username"]')
+ page.getByLabel('Username')
```

The assistant did **not** modify the file. The tester reviewed the recommendation, confirmed the label is unique and visible, and used `getByLabel` in the approved page object.

## 6. Why the recommended locator is better

- The visible label `Username` is part of the user-facing contract, not an implementation detail.
- It survives a data-test rename.
- It is accessible to screen readers.
- It keeps the test focused on what the user sees and does.
- It does not depend on DOM position like `nth()` or XPath.

The `getByTestId('user-name')` alternative is only valid after the team agrees to own the new test id. The assistant therefore ranks role/label first.

## 7. The approved suite survives v2

The main page object already uses:

```ts
this.usernameInput = page.getByLabel('Username', { exact: true });
this.passwordInput = page.getByLabel('Password', { exact: true });
this.submitButton = page.getByRole('button', { name: 'Sign in', exact: true });
```

Command:

```bash
npx playwright test --config playwright.config.ts --grep @regression
```

Result under v2: **4 passed**. Evidence: `evidence/v2-resilience-run.log`.

This demonstrates the intended lesson: fixing locators in the page object and preferring accessible locators makes the suite resilient to UI attribute churn.

## 8. API contract change

v2 changes the product API response from `title` to `name`.

Brittle test (`demo/api-contract.spec.ts`):

```ts
expect(body.products[0]).toHaveProperty('title');
```

Failure (`evidence/api-contract-failure.log`):

```text
Error: expect(received).toHaveProperty(path)
Expected path: "title"
Received value: { ..., "displayName": "Aurora Backpack", "name": "Aurora Backpack", ... }
```

AI triage (`evidence/api-contract-triage.md`):

- Classification: API contract drift
- Root cause: field renamed from `title` to `name`
- Recommendation: confirm the contract with the API owner, update the schema/contract test, and use `title ?? name` only as a temporary compatibility layer
- Rerun: do not rerun until the contract/adapter is updated

The approved API tests use a normaliser:

```ts
export function normalizeProduct(product: ApiProduct): ApiProduct & { title: string } {
    return { ...product, title: product.title ?? product.name ?? product.displayName };
}
```

This keeps the suite green during the transition while making the contract change explicit and reviewable.

## 9. Evidence links

- `evidence/snapshots/login-v1.html`
- `evidence/snapshots/login-v2.html`
- `evidence/locator-failure.log`
- `evidence/locator-triage.md`
- `evidence/locator-repair.md`
- `evidence/api-contract-failure.log`
- `evidence/api-contract-triage.md`
- `evidence/v2-resilience-run.log`
