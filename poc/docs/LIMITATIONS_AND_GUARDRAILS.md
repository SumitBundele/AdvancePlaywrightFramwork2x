# AI Guardrails, Assumptions and Limitations

## 1. Human-in-the-loop guardrails

| Guardrail | Implementation |
|---|---|
| AI output is a draft | Generated specs go to `drafts/` with a "human approval required" header |
| No auto-apply | Review/repair commands print recommendations and never modify source files |
| No auto-commit | The assistant has no commit or push capability |
| No production access | Only the local mock app/API is used |
| No real PII | Synthetic names, reserved `.test` emails, fictional products |
| No secrets | Demo credentials are synthetic and overridable by environment variables |
| Explain assumptions | Triage and review state confidence, evidence and missing information |
| Separate recommendations from decisions | `docs/TESTER_VALIDATION.md` records accepted/rejected decisions |
| Deterministic by default | Offline mode uses transparent rules; no data leaves the machine |
| Optional external LLM | Disabled unless `AI_API_KEY`/`OPENAI_API_KEY` is explicitly configured |

## 2. What the assistant is allowed to do

- Read repository files the user points it at.
- Parse feature files, HTML snapshots, Playwright logs and API JSON.
- Generate draft specs, data and markdown reports under `drafts/` and `evidence/`.
- Recommend locator, assertion, refactoring and rerun actions.
- Explain its reasoning and limitations.

## 3. What the assistant must not do

- Commit, push, deploy or execute destructive commands.
- Apply patches automatically.
- Access production systems, real customer data or private logs.
- Weaken assertions to make a test green.
- Hide a deterministic failure behind a rerun.
- Claim it validated a change that a tester did not review.

## 4. Assumptions

1. The mock app is an acceptable stand-in for a sandbox application.
2. The synthetic demo credentials are not real secrets.
3. The team owns the `data-test` attributes when they are recommended.
4. Role/label locators are preferred because they reflect user-facing semantics.
5. The tester will confirm business rules (quantity limits, postal-code rules, totals) against the real product.
6. A full Playwright trace and server logs would be available for a real failure triage.

## 5. Limitations

### 5.1 Application scope

- The mock app has only login, catalogue, cart, checkout and order confirmation.
- It does not model real authentication, payments, inventory concurrency, accessibility compliance or multi-tenant data.
- The API is intentionally small and runs in memory.

### 5.2 Assistant scope

- Offline code review is rule-based and cannot understand every business rule.
- Offline triage depends on log signatures; an unusual failure may be classified as "unclassified".
- The generator maps known step patterns; a new domain needs new mappings or an LLM.
- 100% step mapping does not guarantee correctness of locators, assertions or data.
- Optional LLM output can be plausible but wrong; it requires stronger validation.
- The assistant does not currently run tests on its own or read traces automatically.

### 5.3 Evidence scope

- The generated data covers the demo rules, not all production validation.
- The local run proves the PoC workflow, not production-scale reliability.
- The v2 change is a controlled simulation; real application changes may be more complex.
- The HTML report and JSON results are local artifacts; CI may need additional retention/configuration.

### 5.4 Security and privacy

- Offline mode sends no repository data to an external service.
- LLM mode sends the prompt and supplied context to the configured provider. Users must confirm data-handling approval before enabling it.
- The PoC intentionally avoids real credentials and PII, but a real adoption must add secret scanning, access control and retention policies.

## 6. Risk mitigations

| Risk | Mitigation |
|---|---|
| AI hallucinated locator | Validate against the live DOM; prefer role/label; use `locators` command |
| Weak assertion slips through | Review findings and tester checklist; reject `toBeTruthy`/no-op assertions |
| PII leakage | Synthetic factory, `.test` domain, no production data |
| Secret leakage | Environment variables, no real credentials, review before commit |
| Blind reruns hide defects | Explicit rerun policy in triage; deterministic failures block rerun |
| Generated code drifts from framework | Use existing page objects/fixtures; review drafts before promotion |
| LLM data exposure | Off by default; opt-in key; provider review required |

## 7. Recommended next steps

1. Add a JSON schema contract test for product/order responses.
2. Add Playwright trace parsing to strengthen triage evidence.
3. Add CI failure annotations and trend tracking.
4. Add an accessibility check (axe) for the key pages.
5. Add a locator uniqueness assertion helper.
6. Add more user stories (search, sorting, discounts, session expiry).
7. Add a human approval workflow (pull request checklist or review label).
8. Evaluate an approved enterprise LLM provider with data-retention controls.

## 8. Conclusion

The PoC is safe to demonstrate because it uses local mock services and synthetic data, keeps AI output in draft form, and requires tester approval. Its limitations are explicit, and the evidence pack shows both the benefits and the boundaries of the approach.
