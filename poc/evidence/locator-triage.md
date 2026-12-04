# AI Failure Analysis and Triage

> Source: locator-failure.log
> Analysed at: 2026-12-04T10:02:43.967Z

## Verdict

- **Classification:** Locator drift / UI change
- **Severity:** high
- **Confidence:** high (based on log signatures, not application telemetry)
- **Matched signatures:** LOCATOR_DRIFT, TEST_TIMEOUT, UNKNOWN
- **Failing selector:** `[data-test="username"]`
- **Likely location:** `C:\Users\SBundele\Documents\AdvancePlaywrightFramework\poc\demo\brittle-login.spec.ts:12:50`

## Likely root cause

The selector used by the test no longer matches an element in the current page. The most likely cause is a UI change (renamed data-test, moved element, changed structure) or a page state that never reached the expected screen.

## Evidence from the log

```text
[1/1] [chromium] › demo\brittle-login.spec.ts:10:5 › DEMO: brittle data-test locators break after a UI change @brittle @brittle-login
1) [chromium] › demo\brittle-login.spec.ts:10:5 › DEMO: brittle data-test locators break after a UI change @brittle @brittle-login
Test timeout of 20000ms exceeded.
Error: locator.fill: Test timeout of 20000ms exceeded.
- waiting for locator('[data-test="username"]')
10 | test('DEMO: brittle data-test locators break after a UI change @brittle @brittle-login', async ({ page }) => {
> 12 |     await page.locator('[data-test="username"]').fill('test_user');
13 |     await page.locator('[data-test="password"]').fill('TestPass1!');
14 |     await page.locator('[data-test="login-button"]').click();
at C:\Users\SBundele\Documents\AdvancePlaywrightFramework\poc\demo\brittle-login.spec.ts:12:50
Error Context: evidence\demo-results\brittle-login-DEMO-brittle-73969-hange-brittle-brittle-login-chromium\error-context.md
[chromium] › demo\brittle-login.spec.ts:10:5 › DEMO: brittle data-test locators break after a UI change @brittle @brittle-login
```

## Recommended actions

1. Compare the failing selector with the current DOM snapshot.
2. Prefer getByRole/getByLabel over structural CSS, XPath or data-test-only locators.
3. Run the locator assistant: node agent/cli.mjs locators --html <snapshot> --intent <name>.
4. Update the page object in one place, then rerun the single test.

## Rerun decision

Do not rerun until the locator is corrected; this is deterministic, not flaky.

## Human validation

- [ ] Tester reproduced the failure locally.
- [ ] Root cause verified against the DOM / API response / trace.
- [ ] Recommended fix reviewed before applying.

## Locator repair hint

# AI-Assisted Locator Repair

> Original selector: `[data-test="username"]`

The original selector was not found in the supplied HTML. This is consistent with a locator/UI change.

## Recommended replacements

| # | Confidence | Element | Replacement | Why |
|---:|---|---|---|---|
| 1 | high | <input> Username | `page.getByLabel('Username')` | Visible label; resilient to DOM and data-test changes. |
| 2 | high | <input> Username | `page.getByTestId('user-name')` | Stable test id when the team owns the attribute. |
| 3 | high | <input> Username | `page.locator('#username')` | Id is stable if the application preserves it. |
| 4 | high | <input> Username | `page.locator('[name="username"]')` | Name attribute is often stable for form controls. |
| 5 | low | <input> Password | `page.getByLabel('Password')` | Visible label; resilient to DOM and data-test changes. |
| 6 | low | <input> Password | `page.getByTestId('pass-word')` | Stable test id when the team owns the attribute. |

## Example patch (review before applying)

```diff
- page.locator('[data-test="username"]')
+ page.getByLabel('Username')
```

No files were changed by the assistant. Apply the patch manually only after tester approval.
