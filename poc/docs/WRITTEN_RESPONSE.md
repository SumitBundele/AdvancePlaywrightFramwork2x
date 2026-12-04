# Written Response – AI Enablement QA PoC, Option B

## Solution summary

I built a runnable QA Coding Assistant PoC around a self-contained Playwright/TypeScript repository and a local mock shop application. The assistant helps a QA Engineer move from requirements and BDD scenarios to reviewed Playwright automation, synthetic test data, code review findings, refactoring advice, locator repairs and failure triage.

The PoC runs entirely against a local mock UI and mock REST API. No production credentials, customer information, private logs or external sandboxes are used.

Repository: `poc/`  
Main entry point: `poc/README.md`  
Ready-to-run suite: `npm run poc:test`

## What was implemented

1. **Sample application and API** – A local QA Shop with login, product catalogue, cart, checkout and order confirmation, plus REST endpoints for login, products, cart and orders. A `v1`/`v2` switch simulates an application change.

2. **BDD-to-Playwright generation** – Four Gherkin feature files containing 19 scenarios and 103 steps. The assistant generates Playwright TypeScript drafts with mapped steps, page-object calls, assertions and explicit TODOs where human judgment is needed.

3. **Runnable automation** – 21 automated checks across login, cart, checkout, API and regression paths. The suite covers positive, negative, boundary, security and regression scenarios and passes locally.

4. **Page objects, fixtures and utilities** – Login, Inventory, Cart and Checkout page objects; a typed `test.extend()` fixture that injects page objects, API client and synthetic data factory; reusable element actions and logging.

5. **Synthetic test data** – A Faker-based customer factory plus a seeded generator that produces 23 positive, negative, boundary and invalid cases. Emails use the reserved `.test` domain and no real PII is used.

6. **AI code review** – The assistant reviewed an intentionally brittle sample and produced 13 findings: hard-coded waits, forced clicks, a hard-coded external URL, hard-coded credentials, weak/no-op assertions, XPath, `nth()` and missing structure. Each finding includes severity, line, evidence, rationale and a safe fix.

7. **Refactoring evidence** – The brittle sample was refactored into the working suite: role/label locators, page objects, fixtures, web-first assertions, `test.step()` timelines, centralised synthetic data and no fixed sleeps.

8. **Locator repair demonstration** – The mock app was switched to `v2`, renaming login `data-test` attributes. An intentionally brittle test failed with a real locator timeout. The assistant classified it as locator drift, extracted the failing selector, compared it with the current DOM and recommended accessible replacements, led by `page.getByLabel('Username')` and `page.getByRole('button', { name: 'Sign in' })`. The main suite uses those accessible locators, so its regression checks still passed under `v2`.

9. **API contract-change demonstration** – The product API changed from `title` to `name` in `v2`. A brittle contract test failed, and the assistant classified it as API contract drift, recommending a contract update or a normaliser (`title ?? name`) and a schema assertion.

10. **Failure analysis and triage** – The assistant analyses Playwright logs, identifies the failure class, quotes supporting evidence, recommends corrective actions and states an explicit rerun policy. It correctly said not to rerun the deterministic locator failure until the locator is fixed.

## Demonstrated workflow

1. Wrote mock user stories and acceptance criteria.
2. Wrote BDD scenarios covering positive, negative, boundary and regression paths.
3. Gave the features to the assistant and generated Playwright drafts.
4. Reviewed the drafts and implemented approved tests with page objects, fixtures and synthetic data.
5. Ran the suite locally: 21 checks passed.
6. Changed the mock UI locators and API field to simulate an application change.
7. Reproduced real failures and ran AI triage and locator repair.
8. Refactored brittle patterns into the working suite.
9. Re-ran the regression suite under the changed UI: accessible-locator checks passed.
10. Captured prompts, generated drafts, review findings, triage reports, execution results and tester validation notes.

## Evidence

- `poc/evidence/test-run.txt` – full local run, 21 passed.
- `poc/playwright-report/index.html` – HTML execution report.
- `poc/drafts/generation-index.md` – 19 BDD scenarios and 103 mapped steps.
- `poc/evidence/code-review-before.md` – 13 AI review findings.
- `poc/testdata/generated/synthetic-data.json` – 23 synthetic cases.
- `poc/evidence/locator-failure.log` and `poc/evidence/locator-triage.md` – reproduced locator failure and AI analysis.
- `poc/evidence/locator-repair.md` – AI locator repair recommendations.
- `poc/evidence/api-contract-triage.md` – API contract drift analysis.
- `poc/evidence/v2-resilience-run.log` – regression suite passing under v2.
- `poc/docs/CODE_REVIEW_BEFORE_AFTER.md` – before/after refactoring evidence.
- `poc/docs/TESTER_VALIDATION.md` – human review and approval notes.

## Guardrails and human validation

Every AI output is treated as a draft. The assistant writes drafts to `drafts/` and evidence to `evidence/`; it never auto-applies patches or commits. A tester must confirm locators, assertions, data, cleanup and business intent.

The PoC uses only local mock services and synthetic data. Demo credentials are fictional and can be overridden with environment variables. No production secrets or real personal data are present.

The assistant also states its limitations: offline review and triage are rule-based and depend on the supplied log/DOM; they are not a substitute for traces, server logs or application telemetry. When evidence is incomplete, the assistant recommends gathering more evidence instead of guessing.

## Expected benefits

- Faster transition from BDD scenarios to reviewed Playwright scaffolds.
- Less repetitive scripting through reusable page objects, fixtures and data factories.
- More consistent locator strategy and assertion quality.
- Faster failure investigation with structured triage and rerun guidance.
- Better maintainability through review findings and refactoring evidence.
- More QA time for risk-based and exploratory testing.

## Limitations

- The mock application is intentionally small.
- The offline assistant is deterministic and rule-based; optional LLM enrichment requires a provider key.
- The PoC does not claim production-scale coverage or fully autonomous test authoring.
- Human review remains mandatory for every generated change.

## Conclusion

The PoC demonstrates a practical, safe and measurable AI-assisted QA workflow. It converts BDD scenarios into Playwright drafts, generates synthetic data, finds maintainability issues, repairs locator drift, triages failures and proves the result with a runnable 21-check suite and a complete evidence pack. It provides a foundation that can be extended to real sandbox applications and larger regression suites.

