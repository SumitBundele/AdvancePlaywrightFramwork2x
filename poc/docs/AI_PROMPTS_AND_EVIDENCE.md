# AI Prompts and Evidence

This document records how the QA Coding Assistant was used, the prompts it applies, the commands that produced the evidence, and the decisions the tester validated.

> The evidence pack was generated in **offline deterministic mode**. The assistant also supports an optional OpenAI-compatible LLM for enrichment, but the PoC does not require a key and does not send any data externally by default.

## 1. Assistant instruction set

The portable agent definition is `agent/AGENT_INSTRUCTIONS.md`. The task-specific system prompts live in `agent/prompts/`:

| Prompt | Purpose |
|---|---|
| `generate.md` | BDD-to-Playwright draft generation |
| `comment-driven.md` | Plain-English inline-comment generation |
| `locators.md` | Locator recommendations and repair |
| `data.md` | Synthetic positive/negative/boundary/invalid data |
| `review.md` | Playwright code review |
| `triage.md` | Failure analysis and rerun policy |

Common guardrails in every prompt:

- AI output is a draft, not an approved change.
- Never use real customer data, production credentials or private logs.
- Prefer accessible role/label locators.
- State assumptions when evidence is incomplete.
- Separate AI recommendations from tester decisions.
- Never execute, apply or commit generated changes automatically.

## 2. Development prompts used

These are the representative prompts used while building and validating the PoC.

### 2.1 BDD-to-code

```text
Convert the Gherkin scenarios in features/login.feature, features/cart.feature,
features/checkout.feature and features/api-products.feature into Playwright
TypeScript using the existing page objects and fixtures.

Rules:
- Keep Given/When/Then intent and use test.step for each Gherkin step.
- Use role/label locators first, then test ids, then id/name/CSS.
- Use synthetic data only.
- Emit TODO instead of guessing when a step is ambiguous.
- Treat the output as a draft requiring tester approval.
```

Evidence: `drafts/*.generated.spec.ts`, `drafts/generation-index.md`.

Result:

```text
4 features
19 scenarios
103 steps
103 mapped
0 TODO for the current feature set
```

### 2.2 Comment-driven code

```text
Read samples/comment-driven.intent.txt and generate a Playwright draft.
Treat each // comment as an intent, map known intents to existing page-object
methods, and emit a TODO for anything ambiguous.
```

Command:

```bash
node agent/cli.mjs generate --comments samples/comment-driven.intent.txt \
  --out drafts/comment-driven.generated.spec.ts
```

Evidence: `drafts/comment-driven.generated.spec.ts`.

### 2.3 Code review

```text
Review samples/brittle-checkout.spec.ts as a senior QA automation reviewer.
Find flaky waits, forced interactions, brittle locators, weak assertions,
hard-coded credentials/URLs, duplicate code and missing structure.

For each finding return severity, line, evidence, why it matters and a safe fix.
Do not change the file.
```

Result: 13 findings (7 high, 3 medium, 2 low, 1 info). Evidence: `evidence/code-review-before.md`.

### 2.4 Synthetic data

```text
Generate synthetic checkout, login and cart data covering positive, negative,
boundary and invalid cases. Use a deterministic seed, reserved example.test
emails and fictional names. Explain the boundary rule behind each case.
```

Result: 23 cases with seed `20261204`. Evidence: `testdata/generated/synthetic-data.json`, `testdata/generated/synthetic-data.md`.

### 2.5 Locator analysis

```text
Given evidence/snapshots/login-v2.html, recommend reliable locators for the
login username, password and submit button. Rank role/label first, then
team-owned test ids, then id/name/CSS. Explain the trade-offs.
```

Result: `page.getByLabel('Username')` and `page.getByRole('button', { name: 'Sign in' })` are the top recommendations. Evidence: `evidence/locator-repair.md`.

### 2.6 Failure triage

```text
Analyse evidence/locator-failure.log and evidence/api-contract-failure.log.
Classify the failure, quote supporting evidence, identify the likely root cause,
recommend the smallest safe fix, and state whether a rerun is appropriate.
Do not guess if the evidence is incomplete.
```

Results:

- Locator log -> **Locator drift / UI change**, high confidence, do not rerun until fixed.
- API log -> **API contract drift**, high confidence, update contract or normaliser.

Evidence: `evidence/locator-triage.md`, `evidence/api-contract-triage.md`.

## 3. Command evidence

| Step | Command | Evidence |
|---|---|---|
| Run suite | `npm run poc:test` | `evidence/test-run.txt` (21 passed) |
| Generate drafts | `node agent/cli.mjs generate --all --out-dir drafts --index` | `drafts/generation-index.md` |
| Review brittle sample | `node agent/cli.mjs review --file samples/brittle-checkout.spec.ts --out evidence/code-review-before.md` | 13 findings |
| Generate data | `node agent/cli.mjs data --kind all --seed 20261204 --out testdata/generated/synthetic-data.json` | 23 cases |
| Capture snapshots | `node scripts/capture-snapshots.mjs` | `evidence/snapshots/` |
| Locator/API demo | `node scripts/demo-locator.mjs` | failure logs, triage, repair |
| Full evidence pack | `node scripts/run-evidence.mjs` | `evidence/EVIDENCE_INDEX.md` |

## 4. Locator recommendation sample

Input: `evidence/snapshots/login-v2.html`, intent `"login button"`.

Output:

| Rank | Locator | Why |
|---:|---|---|
| 1 | `page.getByRole('button', { name: 'Sign in' })` | Accessible role/name; survives data-test changes |
| 2 | `page.getByTestId('sign-in-button')` | Stable only if the team owns the new test id |
| 3 | `page.getByText('Sign in')` | Visible text; copy changes can break it |

The assistant does not apply this automatically. The tester confirmed the accessible locator is unique and used it in the approved page object.

## 5. Repair sample

Original failing selector:

```text
[data-test="username"]
```

Recommendation:

```diff
- page.locator('[data-test="username"]')
+ page.getByLabel('Username')
```

Alternative:

```ts
page.getByRole('textbox', { name: 'Username' })
```

Confidence: high after confirming the label is visible and unique. No file was changed by the assistant.

## 6. Human validation decisions

| Recommendation | Decision | Rationale |
|---|---|---|
| Use role/label locators for login | Accepted | Survives data-test rename and matches user-facing semantics |
| Centralise locators in page objects | Accepted | One change point; matches framework conventions |
| Use typed fixtures | Accepted | Cleaner tests and shared setup |
| Use seeded synthetic data | Accepted | Reproducible without PII |
| Use `title ?? name` normaliser | Accepted temporarily | Keeps tests resilient while API contract is confirmed |
| When API contract change is permanent, update schema | Accepted | Normaliser is not a long-term substitute |
| Rerun the locator failure without fixing it | Rejected | Deterministic failure; rerun would waste time |
| Auto-apply AI patch | Rejected | Guardrail: tester must review before change |
| Generated drafts executed directly | Rejected | Drafts stay outside `tests/` until approved |

## 7. Optional LLM mode

The deterministic mode is fully runnable without an API key. To add LLM enrichment:

```bash
AI_API_KEY=your-key
AI_BASE_URL=https://api.openai.com/v1
AI_MODEL=gpt-4o-mini

node agent/cli.mjs review --file samples/brittle-checkout.spec.ts --llm
node agent/cli.mjs triage --log evidence/locator-failure.log --llm
node agent/cli.mjs repair --log evidence/locator-failure.log --html evidence/snapshots/login-v2.html --llm
```

The LLM output is appended under a clearly marked section and remains an unverified recommendation.

## 8. Limitations of the evidence

- Offline review is rule-based and may miss business-logic issues that are not visible in the code.
- Triage depends on log quality; a full trace and application logs improve accuracy.
- Synthetic data covers the demo rules, not every production validation rule.
- The generated drafts still need tester validation; 100% step mapping does not mean 100% correctness.
- The PoC does not prove production-scale performance or full autonomous authoring.


