# AI Code Review - C:\Users\SBundele\Documents\AdvancePlaywrightFramework\poc\samples\brittle-checkout.spec.ts

> AI-generated review. Treat every finding as a draft recommendation and validate it by a QA Engineer before changing code.

## Summary

- Findings: **13** (high: 7, medium: 3, low: 2, info: 1)
- Maintainability score: **0/100** (rule-based heuristic, not a quality gate by itself)
- Reviewed at: 2026-12-04T10:02:05.564Z

## Findings

### F-001 [HIGH] Absolute external URL (line 12)

**Evidence:** `await page.goto('https://app.thetestingacademy.com/playwright/ttacart/index.html');`

**Why it matters:** Hard-coded external URLs bypass the environment config and can point at unsafe or unstable environments.

**Suggested fix:** Use a relative path with Playwright baseURL and environment configuration.

### F-002 [HIGH] Hard-coded credential in a fill call (line 13)

**Evidence:** `await page.locator('[data-test="username"]').fill('test_user');`

**Why it matters:** Credentials embedded in tests leak into source control and cannot be rotated safely.

**Suggested fix:** Load synthetic demo credentials from config/environment variables and keep real secrets out of the repo.

### F-003 [HIGH] Hard-coded credential in a fill call (line 14)

**Evidence:** `await page.locator('[data-test="password"]').fill('TestPass1!');`

**Why it matters:** Credentials embedded in tests leak into source control and cannot be rotated safely.

**Suggested fix:** Load synthetic demo credentials from config/environment variables and keep real secrets out of the repo.

### F-004 [HIGH] Forced interaction (line 15)

**Evidence:** `await page.locator('[data-test="login-button"]').click({ force: true });`

**Why it matters:** Forcing a click hides real user-blocking problems such as overlays, disabled controls or animations.

**Suggested fix:** Remove force and fix the readiness condition; assert the control is visible and enabled first.

### F-005 [HIGH] Hard-coded sleep (line 17)

**Evidence:** `await page.waitForTimeout(5000);`

**Why it matters:** Fixed sleeps make the suite slower and still flaky because they do not wait for the actual application state.

**Suggested fix:** Replace with a web-first assertion, a page-object wait for a visible element, or page.waitForURL().

### F-006 [HIGH] Hard-coded sleep (line 21)

**Evidence:** `await page.waitForTimeout(3000);`

**Why it matters:** Fixed sleeps make the suite slower and still flaky because they do not wait for the actual application state.

**Suggested fix:** Replace with a web-first assertion, a page-object wait for a visible element, or page.waitForURL().

### F-007 [HIGH] Assertion that can never fail (line 30)

**Evidence:** `expect(true).toBe(true);`

**Why it matters:** This assertion is a no-op and gives false confidence.

**Suggested fix:** Replace with a real assertion on application state or an API response.

### F-008 [MEDIUM] XPath locator (line 19)

**Evidence:** `await page.locator('xpath=//div[@class="inventory_list"]/div[1]//button').click();`

**Why it matters:** XPath is usually tied to DOM structure and breaks on layout changes.

**Suggested fix:** Prefer getByRole, getByLabel, getByText or a stable data-test attribute.

### F-009 [MEDIUM] Index-based locator (line 23)

**Evidence:** `await page.locator('button').nth(2).click();`

**Why it matters:** An index breaks when products are reordered, added or filtered.

**Suggested fix:** Locate by accessible name, visible text or a stable test id instead of position.

### F-010 [MEDIUM] Weak assertion (toBeTruthy) (line 29)

**Evidence:** `expect(await page.title()).toBeTruthy();`

**Why it matters:** toBeTruthy only proves a value exists; it does not prove the correct business outcome.

**Suggested fix:** Assert the specific expected value, URL, count, text or API field.

### F-011 [LOW] No test.step() structure (file-level)

**Evidence:** `File contains test(...) but no test.step(...).`

**Why it matters:** Without steps, failures and reports are harder to read and triage.

**Suggested fix:** Wrap meaningful phases in test.step() so the HTML report shows a timeline.

### F-012 [LOW] Console logging in test code (line 10)

**Evidence:** `console.log('starting checkout test');`

**Why it matters:** Console logs are not structured and often stay in the suite after debugging.

**Suggested fix:** Use the framework logger or remove the debug output.

### F-013 [INFO] Many raw page.locator calls (file-level)

**Evidence:** `Found 10 page.locator(...) calls.`

**Why it matters:** Repeated raw locators are harder to maintain and review than page-object locators.

**Suggested fix:** Move repeated locators into page objects or a locator map.

## Human validation checklist

- [ ] Each finding was reproduced or confirmed by the tester.
- [ ] Fixes preserve the intended business assertion.
- [ ] No secrets or real customer data were introduced.
- [ ] Accepted fixes are tested and reviewed before commit.
