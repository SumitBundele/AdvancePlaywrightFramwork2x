# Tester Validation and Sign-off

> This is the human-in-the-loop validation record for the PoC. AI output is separated from tester-approved decisions.

## 1. Validation summary

| Item | Result | Evidence |
|---|---|---|
| Local suite executed | 21 passed | `evidence/test-run.txt` |
| BDD drafts reviewed | 4 features / 19 scenarios / 103 steps | `drafts/generation-index.md` |
| Synthetic data reviewed | 23 cases, no real PII | `testdata/generated/synthetic-data.md` |
| AI review findings reviewed | 13 findings | `evidence/code-review-before.md` |
| Locator repair reviewed | High-confidence `getByLabel` recommended | `evidence/locator-repair.md` |
| API contract triage reviewed | Contract drift confirmed | `evidence/api-contract-triage.md` |
| Main suite under v2 | 4 regression checks passed | `evidence/v2-resilience-run.log` |

## 2. Validation checklist

### 2.1 Environment and safety

- [x] Only the local mock app and mock API were used.
- [x] No production credentials or endpoints were used.
- [x] No real customer or personal data was used.
- [x] No private logs were uploaded or shared.
- [x] Demo credentials are synthetic and overridable by environment variables.
- [x] No AI-generated change was auto-committed.

### 2.2 Generated drafts

- [x] Drafts are stored outside `tests/` and are not executed by the default suite.
- [x] Each draft has an explicit "human approval required" header.
- [x] Scenario-to-step mapping was reviewed.
- [x] Page-object/API calls are consistent with the approved framework.
- [x] Locator strategy follows role/label/test-id priority.
- [x] Assertions are specific, not truthy/no-op.
- [x] TODOs are explicit where human judgment is required.
- [x] No draft was promoted to `tests/` without review.

### 2.3 Synthetic data

- [x] Data is synthetic and seeded.
- [x] Emails use the reserved `.test` domain.
- [x] Positive, negative, boundary and invalid cases are present.
- [x] Boundary rules match the mock app rules (postal 4–10, quantity 1–10).
- [x] Data contains no real PII.

### 2.4 Code review and refactoring

- [x] Findings were reproduced or confirmed.
- [x] Fixed sleeps were removed from approved tests.
- [x] Forced click, XPath and `nth()` patterns were rejected in approved tests.
- [x] Locators were centralised in page objects.
- [x] Assertions were strengthened.
- [x] Hard-coded external URL and credentials were removed from approved tests.
- [x] Cleanup/lifecycle was checked (server session isolation, order flow).

### 2.5 Failure triage and rerun policy

- [x] Locator failure reproduced under v2.
- [x] Root cause confirmed against the v2 DOM snapshot.
- [x] AI recommended fixing before rerunning.
- [x] API contract change confirmed against v1/v2 JSON.
- [x] Normaliser accepted only as a temporary compatibility measure.
- [x] No blind rerun was performed to mask a deterministic failure.

## 3. Accepted decisions

| Decision | Rationale |
|---|---|
| Use role/label locators as the default | Accessible, user-facing and resilient to data-test renames |
| Keep locators in page objects | One change point; matches framework convention |
| Use typed fixtures | Clearer tests and shared setup |
| Use synthetic data factory + seeded generator | Reproducible and PII-free |
| Add a temporary API normaliser | Keeps suite green while contract change is confirmed |
| Preserve evidence under `evidence/` | Traceability for the assessment |
| Keep generated drafts out of `tests/` | Enforces human approval |

## 4. Rejected decisions

| Recommendation | Why rejected |
|---|---|
| Rerun the locator failure without a fix | Deterministic locator drift; rerun would waste time and hide the issue |
| Auto-apply the AI patch | Violates the human-in-the-loop guardrail |
| Execute generated drafts directly | Drafts require tester review and cleanup |
| Keep `force: true` or fixed sleeps | Hides real readiness problems and creates flakiness |
| Use XPath/`nth()` in approved tests | Brittle to layout/data changes |
| Use real customer data for realism | Violates the PII guardrail; synthetic data is sufficient |

## 5. Tester notes

- The mock app is intentionally simple; the main value is the workflow and evidence, not application complexity.
- The offline assistant is explainable and reproducible. Optional LLM enrichment can improve natural-language suggestions but must be validated more strongly.
- The generated drafts mapped all 103 steps for the current feature set, but step mapping is not the same as correctness. A tester must still verify intent, locators, assertions, data and cleanup.
- The v2 demonstration is a controlled simulation of a real UI/API change. The same workflow applies to a real sandbox application.

## 6. Sign-off

| Role | Name | Date | Decision |
|---|---|---|---|
| QA Engineer (tester) | ____________________ | 2026-12-04 | Reviewed and approved for PoC demonstration |
| Reviewer (optional) | ____________________ | __________ | ______________________________ |

> Signature indicates that the tester reviewed the AI recommendations, validated the evidence, and approved the described changes. It does not imply production readiness.

