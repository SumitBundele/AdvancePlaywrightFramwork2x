# AI QA Coding Assistant PoC (Option B)

A runnable Proof of Concept showing how an AI-assisted coding partner can help QA Engineers turn BDD scenarios into Playwright automation, generate synthetic data, review code, refactor brittle patterns, recommend locators, and triage failures.

The PoC is self-contained: it uses a **local mock shop application and mock REST API**, so it never needs production credentials, real customer data, private logs or an external sandbox.

> Human-in-the-loop is mandatory. Every AI output in this repository is a **draft recommendation** until a QA Engineer reviews and approves it.

---

## What is included

| Deliverable | Where |
|---|---|
| Local mock application + API | `mock-app/server.mjs` |
| BDD feature files (4 features, 19 scenarios) | `features/` |
| Page objects, fixtures, API client, utilities | `src/` |
| 21 Playwright checks (UI + API, positive/negative/boundary/regression/security) | `tests/` |
| Synthetic data factory + seeded generated cases | `src/testdata/UserFactory.ts`, `testdata/generated/` |
| QA Coding Assistant CLI (7 capabilities) | `agent/cli.mjs` |
| Prompt templates and portable agent instructions | `agent/prompts/`, `agent/AGENT_INSTRUCTIONS.md` |
| Locator-change and API-contract-change demo | `demo/`, `scripts/demo-locator.mjs` |
| Before/after review and refactoring evidence | `evidence/`, `docs/CODE_REVIEW_BEFORE_AFTER.md` |
| Execution evidence and evidence index | `evidence/EVIDENCE_INDEX.md` |
| Submission report and validation notes | `docs/` |

---

## Quick start

### From the repository root

```bash
npm install
npx playwright install chromium
npm run poc:test
npm run poc:report
```

### From the `poc/` folder (standalone)

```bash
cd poc
npm install
npx playwright install chromium
npm test
npm run report
```

The Playwright config starts the mock app automatically through `webServer`. No manual server is required.

### Run the assistant

```bash
# from the repo root
npm run poc:agent -- doctor
npm run poc:agent -- generate --all --out-dir drafts --index
# or from plain-English inline comments
npm run poc:agent -- generate --comments samples/comment-driven.intent.txt --out drafts/comment-driven.generated.spec.ts
npm run poc:agent -- review --file samples/brittle-checkout.spec.ts --out evidence/code-review-before.md
npm run poc:agent -- data --kind all --seed 20261204 --out testdata/generated/synthetic-data.json
npm run poc:agent -- locators --html evidence/snapshots/login-v2.html --intent "login button"
```

### Regenerate the whole evidence pack

```bash
npm run poc:evidence
```

This runs the suite, generates BDD drafts, reviews the brittle sample, generates synthetic data, captures v1/v2 snapshots, reproduces the locator/API failures, runs triage and repair, and writes `evidence/EVIDENCE_INDEX.md`.

### Run the locator-change demo only

```bash
npm run poc:demo
```

The script:

1. Captures the v1 and v2 DOM/API snapshots.
2. Switches the mock app to `v2` (login `data-test` attributes renamed, product API `title` becomes `name`).
3. Runs the intentionally brittle demo tests and records the real failures.
4. Runs AI triage and locator repair.
5. Runs the main `@regression` suite under v2 to show accessible locators still pass.
6. Restores v1 automatically.

---

## Test coverage (21 checks)

| Area | File | Checks |
|---|---|---:|
| Login UI | `tests/ui/login.spec.ts` | 4 |
| Cart UI | `tests/ui/cart.spec.ts` | 5 |
| Checkout UI | `tests/ui/checkout.spec.ts` | 4 |
| Mock REST API | `tests/api/api.spec.ts` | 6 |
| Locator resilience | `tests/regression/locator-resilience.spec.ts` | 2 |
| **Total** | | **21** |

Paths covered: positive, negative, boundary, regression, security (locked account, 401/403), out-of-stock, empty cart, quantity limits, postal-code limits, order totals, and locator resilience.

Latest local result: **21 passed** (`evidence/test-run.txt`).

---

## How the assistant works

`agent/cli.mjs` is an offline-first assistant with optional LLM enrichment:

| Capability | Command | Offline behaviour | Optional LLM |
|---|---|---|---|
| BDD/comment-to-code | `generate` | Parses Gherkin or inline comments and generates Playwright drafts with mapped steps/TODOs | Uses `generate.md` / `comment-driven.md` prompts when `--llm` is enabled |
| Smart locators | `locators` | Parses HTML and ranks role/label/test-id/id/name/CSS locators | Uses `locators.md` prompt |
| Synthetic data | `data` | Seeded PRNG with positive/negative/boundary/invalid cases | Uses `data.md` prompt |
| Code review | `review` | Rule-based findings with severity, line, evidence and fix | Uses `review.md` prompt |
| Failure triage | `triage` | Matches known Playwright failure signatures and rerun policy | Uses `triage.md` prompt |
| Locator repair | `repair` | Extracts the failing selector and recommends replacements | Uses `locators.md` prompt |
| Self-check | `doctor` | Verifies the environment and assistant configuration | None |

The assistant **never auto-applies or auto-commits** changes. It writes drafts/evidence only.

### Using it with an AI coding IDE

If you want an interactive AI agent (VS Code, Claude, Copilot, opencode, etc.) rather than the CLI:

1. Load `agent/AGENT_INSTRUCTIONS.md` as the agent/system prompt.
2. Attach the relevant prompt from `agent/prompts/` for the task.
3. Let the agent inspect the repo, DOM snapshots or Playwright logs, but require it to write drafts only.
4. Review every recommendation in `docs/TESTER_VALIDATION.md` before promotion to `tests/`.

If your local workspace has the Playwright MCP configured (for example `.opencode/opencode.json`), the agent can inspect pages directly during development.

### Optional LLM mode

Set any OpenAI-compatible provider:

```bash
AI_API_KEY=your-key
AI_BASE_URL=https://api.openai.com/v1
AI_MODEL=gpt-4o-mini
```

Then add `--llm` to `review`, `triage` or `repair`. Without a key, the deterministic offline mode remains fully runnable and reproducible.

---

## Repository structure

```text
poc/
├── features/                 # 4 Gherkin features, 19 scenarios
├── mock-app/                 # Local QA Shop UI + mock REST API
│   ├── server.mjs
│   └── variant.json          # v1/v2 simulated application change
├── src/
│   ├── api/ShopApi.ts
│   ├── config/demo.ts
│   ├── fixtures/app.fixtures.ts
│   ├── pages/                # BasePage, Login, Inventory, Cart, Checkout
│   ├── testdata/UserFactory.ts
│   └── utils/                # logger, ElementActions
├── tests/
│   ├── api/
│   ├── regression/
│   └── ui/
├── demo/                     # Intentionally brittle tests for the failure demo
├── samples/                  # "Before" brittle sample for AI review
├── agent/                    # QA Coding Assistant CLI + prompts
├── scripts/                  # Snapshot, demo and evidence orchestration
├── drafts/                   # AI-generated drafts (not executed)
├── evidence/                 # Logs, triage, review, snapshots, results
├── docs/                     # Submission report, validation, limitations
├── playwright.config.ts
├── playwright.demo.config.ts
└── package.json
```

---

## Assessment mapping

| Requirement / success criterion | Evidence |
|---|---|
| Working AI Coding Assistant demonstration | `agent/cli.mjs`, `agent/prompts/`, `docs/AI_PROMPTS_AND_EVIDENCE.md` |
| Sample Playwright repository | This folder, runnable with `npm test` |
| BDD-to-code for at least 3 scenarios | 19 scenarios / 103 steps mapped in `drafts/generation-index.md` |
| At least 8 automated checks | 21 checks passing in `evidence/test-run.txt` |
| Synthetic test data without PII | 23 seeded cases in `testdata/generated/synthetic-data.json` |
| At least 3 meaningful code review findings | 13 findings in `evidence/code-review-before.md` |
| Refactor at least 2 brittle patterns | Before/after in `docs/CODE_REVIEW_BEFORE_AFTER.md` |
| Locator change + AI recovery | `docs/LOCATOR_REPAIR_DEMO.md`, `evidence/locator-*.md` |
| Execution report + failure analysis | `evidence/test-run.txt`, `playwright-report/`, `evidence/*-triage.md` |
| Prompts, limitations, tester validation | `docs/AI_PROMPTS_AND_EVIDENCE.md`, `docs/LIMITATIONS_AND_GUARDRAILS.md`, `docs/TESTER_VALIDATION.md` |

A ready-to-paste assignment response is in `docs/WRITTEN_RESPONSE.md`.

---

## Human-in-the-loop guardrails

- AI output is a draft until reviewed by a QA Engineer.
- No production credentials, endpoints, customer data or private logs are used.
- The mock app and API are local and synthetic.
- The assistant explains assumptions when evidence is incomplete.
- Generated drafts are written outside `tests/` and are not executed automatically.
- Review/triage/repair recommendations are separated from tester-approved decisions.
- No secret values are committed; demo credentials are synthetic and overridable by environment variables.

---

## Limitations

- The mock app is intentionally small and does not model every real-world UI/API complexity.
- Offline review/triage is rule-based; it is explainable and reproducible but not a substitute for application telemetry.
- LLM enrichment requires an external provider key and may produce suggestions that need stronger validation.
- The PoC proves a workflow and foundation, not production-scale coverage.
- See `docs/LIMITATIONS_AND_GUARDRAILS.md` for the full list.

---

## Sharing the repository

**Option A – share the existing repository:** point reviewers at the `poc/` folder. The rest of the Playwright framework is untouched.

**Option B – publish the PoC as a standalone repo:**

1. Copy `poc/` into a new repository root.
2. Run `npm install` and `npx playwright install chromium`.
3. Run `npm test` to confirm 21 checks pass.
4. Commit and push with your Git client.

The included `.gitignore` excludes reports, traces and generated run artifacts.


