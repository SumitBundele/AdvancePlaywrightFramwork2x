# POC Report – AI Enablement QA PoC (Option B: QA Coding Assistant)

## 1. Objective

Demonstrate a safe, practical AI coding partner for QA Engineers that accelerates Playwright automation, improves maintainability, generates synthetic data, reviews code, recommends locators, and triages failures, while keeping the tester responsible for approval.

## 2. Solution overview

The PoC contains:

- A local **QA Shop** mock UI and mock REST API (`mock-app/server.mjs`).
- A **Playwright/TypeScript** framework with page objects, fixtures, API client and utilities.
- A runnable **QA Coding Assistant** CLI (`agent/cli.mjs`) with seven capabilities.
- **Four BDD feature files / 19 scenarios / 103 mapped steps**.
- **21 automated checks** across UI, API, positive, negative, boundary, security and regression paths.
- A **v1/v2 application change simulator** for locator and API-contract failure demos.
- A complete **evidence pack** and human validation notes.

```mermaid
flowchart LR
    BDD[BDD features] --> AGENT[QA Coding Assistant]
    AGENT --> DRAFTS[Playwright drafts]
    TESTER[QA Engineer] -->|review / approve| TESTS[Approved tests]
    DRAFTS --> TESTER
    TESTS --> PW[Playwright suite]
    PW --> APP[Mock QA Shop UI + API]
    APP --> LOGS[Logs / traces / reports]
    LOGS --> AGENT
    AGENT --> TRIAGE[Triage + repair advice]
    TRIAGE --> TESTER
```

## 3. User stories and acceptance criteria

### US-1 – Login

As a registered shopper, I want to sign in with demo credentials so that I can access the product catalogue.

Acceptance criteria:
- Valid credentials navigate to the inventory.
- Invalid password shows a safe error and stays on login.
- Whitespace-only username is rejected.
- Locked account is blocked.

### US-2 – Shopping cart

As a signed-in shopper, I want to manage my cart so that I can review products before checkout.

Acceptance criteria:
- Adding a product updates the badge and cart.
- Removing one of two products keeps the correct item.
- Quantity 1–10 is accepted; 11 is rejected.
- Empty-cart checkout is blocked.
- Out-of-stock products cannot be added.

### US-3 – Checkout

As a shopper with items in the cart, I want to enter synthetic customer details and place an order.

Acceptance criteria:
- Valid synthetic customer produces an order confirmation and order ID.
- Missing postal code is rejected.
- 4-character postal code is accepted; 3-character is rejected.
- Order total includes subtotal, shipping and tax.

### US-4 – API contract

As an API consumer, I want stable product, cart and order contracts so that automation can validate business rules without the UI.

Acceptance criteria:
- Login returns a bearer token.
- Product catalogue returns valid product fields.
- Protected endpoints return 401 without a token.
- Quantity limits are enforced.
- Out-of-stock products return 409.
- Order totals are calculated correctly.

## 4. BDD scenarios

| Feature | Scenarios | Steps | Example paths |
|---|---:|---:|---|
| `features/login.feature` | 4 | 14 | valid, invalid password, whitespace boundary, locked account |
| `features/cart.feature` | 5 | 27 | add, remove, quantity boundary, empty cart, out-of-stock |
| `features/checkout.feature` | 5 | 41 | success, missing postal, 4-char/3-char boundaries, totals |
| `features/api-products.feature` | 5 | 21 | contract, 401, quantity limits, out-of-stock, order totals |
| **Total** | **19** | **103** | |

Generated drafts: `drafts/*.generated.spec.ts`  
Generation index: `drafts/generation-index.md`

The generator mapped all 103 steps and emitted 0 TODOs for the current feature set. This does not mean the drafts are approved: the tester still validates page-object calls, locators, assertions, data and cleanup.

## 5. Automated checks (21)

| # | Check | Type | File |
|---:|---|---|---|
| 1 | Standard user signs in | Positive | `tests/ui/login.spec.ts` |
| 2 | Wrong password shows error | Negative | `tests/ui/login.spec.ts` |
| 3 | Whitespace username rejected | Boundary | `tests/ui/login.spec.ts` |
| 4 | Locked account blocked | Security | `tests/ui/login.spec.ts` |
| 5 | Add product updates badge/cart | Positive | `tests/ui/cart.spec.ts` |
| 6 | Remove one of two products | Regression | `tests/ui/cart.spec.ts` |
| 7 | Quantity 10 accepted, 11 rejected | Boundary | `tests/ui/cart.spec.ts` |
| 8 | Empty cart checkout blocked | Negative | `tests/ui/cart.spec.ts` |
| 9 | Out-of-stock product blocked | Negative | `tests/ui/cart.spec.ts` |
| 10 | Synthetic checkout completes | Positive/E2E | `tests/ui/checkout.spec.ts` |
| 11 | Missing postal code rejected | Negative | `tests/ui/checkout.spec.ts` |
| 12 | 4-character postal accepted | Boundary | `tests/ui/checkout.spec.ts` |
| 13 | 3-character postal rejected | Boundary | `tests/ui/checkout.spec.ts` |
| 14 | Login + product contract | API positive | `tests/api/api.spec.ts` |
| 15 | Invalid credentials / no token | API security | `tests/api/api.spec.ts` |
| 16 | Quantity 10 / 0 / 11 limits | API boundary | `tests/api/api.spec.ts` |
| 17 | Out-of-stock rejected | API negative | `tests/api/api.spec.ts` |
| 18 | Order total calculation | API regression | `tests/api/api.spec.ts` |
| 19 | Invalid postal code API | API negative | `tests/api/api.spec.ts` |
| 20 | Accessible locators present | Regression | `tests/regression/locator-resilience.spec.ts` |
| 21 | Page object survives data-test change | Regression | `tests/regression/locator-resilience.spec.ts` |

Latest local run: **21 passed** in about 12 seconds. Evidence: `evidence/test-run.txt`, `evidence/playwright-results.json`, `playwright-report/index.html`.

## 6. AI assistant capabilities

| Capability | Command | Output |
|---|---|---|
| Comment/BDD-driven code generation | `generate` | Playwright drafts with mapped steps and TODOs |
| Smart locator recommendations | `locators` | Ranked role/label/test-id/id/name/CSS suggestions |
| Synthetic data generation | `data` | Seeded JSON with positive/negative/boundary/invalid cases |
| Automation code review | `review` | Severity-ranked findings with evidence and fixes |
| Refactoring advice | `review` + docs | Before/after guidance for brittle patterns |
| Failure analysis and triage | `triage` | Classification, root cause, evidence, actions, rerun policy |
| Locator repair | `repair` | Replacement locators and a review-only patch suggestion |

All commands are documented in `README.md` and `docs/AI_PROMPTS_AND_EVIDENCE.md`.

## 7. Demonstration evidence

### 7.1 BDD-to-code

- 19 scenarios / 103 steps mapped.
- Evidence: `drafts/generation-index.md`, `evidence/bdd-generation.txt`.

### 7.2 Code review and refactoring

- 13 findings on the brittle sample: 7 high, 3 medium, 2 low, 1 info.
- Findings include fixed sleeps, forced click, hard-coded URL/credentials, no-op assertion, XPath, `nth()`, missing `test.step()`.
- Evidence: `evidence/code-review-before.md`, `docs/CODE_REVIEW_BEFORE_AFTER.md`.
- Refactored version is the working suite: page objects, fixtures, role/label locators, web-first assertions and seeded data.

### 7.3 Synthetic test data

- 23 cases: checkout 12, login 6, cart 5.
- Covers positive, negative, boundary and invalid values.
- Evidence: `testdata/generated/synthetic-data.json`, `testdata/generated/synthetic-data.md`.

### 7.4 Locator change and AI repair

- v2 renames login `data-test` attributes.
- Brittle test fails with `waiting for locator('[data-test="username"]')`.
- Triage classifies locator drift and says not to rerun until fixed.
- Repair recommends `page.getByLabel('Username')` with high confidence, plus alternatives.
- Main regression suite still passes under v2 because it uses accessible locators.
- Evidence: `evidence/locator-failure.log`, `evidence/locator-triage.md`, `evidence/locator-repair.md`, `evidence/v2-resilience-run.log`.

### 7.5 API contract change

- v2 changes product `title` to `name`.
- Brittle API test fails on `toHaveProperty('title')`.
- Triage classifies API contract drift and recommends a contract update or normaliser.
- Evidence: `evidence/api-contract-failure.log`, `evidence/api-contract-triage.md`.

## 8. Human validation

The tester validation record is in `docs/TESTER_VALIDATION.md`. Key decisions:

- Accept role/label locators as the primary strategy.
- Accept page-object centralisation and fixture injection.
- Accept synthetic data factory and seeded generator.
- Accept the contract normaliser (`title ?? name`) only as a temporary compatibility layer.
- Reject blind reruns of deterministic locator/contract failures.
- Do not auto-apply AI patches; changes were reviewed and applied manually.

## 9. Success criteria mapping

| Criterion | Result |
|---|---|
| Convert at least 3 BDD scenarios | 19 scenarios, 103 steps mapped |
| At least 8 automated checks | 21 checks passing |
| Reusable synthetic data without PII | 23 seeded cases, `.test` emails |
| At least 3 meaningful review findings | 13 findings |
| Refactor at least 2 brittle patterns | Fixed waits, forced click, XPath, `nth()`, hard-coded URL/credentials, weak assertions |
| Changed locator + AI recovery | v2 locator demo with high-confidence repair |
| Runnable demo + execution results | 21 passed, HTML/JSON reports |
| Documentation and tester validation | `docs/` pack |

## 10. Limitations

- The mock app is intentionally small and not a production-scale application.
- Offline review/triage is rule-based; it depends on the quality of the supplied log and DOM snapshot.
- Optional LLM enrichment requires an external key and must be validated more strongly.
- The PoC proves the workflow and foundation, not full autonomous test authoring or production coverage.
- Human review remains mandatory for every AI-generated draft or recommendation.


