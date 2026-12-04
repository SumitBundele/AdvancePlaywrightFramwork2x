# Submission Checklist – Option B: QA Coding Assistant

## 1. What to submit

| Submission field | What to provide |
|---|---|
| Written response | Paste `docs/WRITTEN_RESPONSE.md` |
| Repository / files | Share the repository or zip the `poc/` folder |
| Execution evidence | Include `evidence/`, `playwright-report/` and `drafts/` |
| AI evidence | Include `evidence/code-review-before.md`, `agent/prompts/`, `docs/AI_PROMPTS_AND_EVIDENCE.md` |
| Tester validation | Include `docs/TESTER_VALIDATION.md` |
| Limitations | Include `docs/LIMITATIONS_AND_GUARDRAILS.md` |

## 2. Deliverables mapping

| Required deliverable | Location |
|---|---|
| Working AI Coding Assistant demonstration | `agent/cli.mjs`, `agent/prompts/`, `agent/AGENT_INSTRUCTIONS.md` |
| Sample Playwright automation repository | `poc/` |
| BDD-to-Playwright evidence for 3+ scenarios | `drafts/` (19 scenarios / 103 steps), `drafts/generation-index.md` |
| 8+ automated checks | `tests/` (21 checks), `evidence/test-run.txt` |
| Synthetic test data helpers | `src/testdata/UserFactory.ts`, `agent/lib/data.mjs`, `testdata/generated/` |
| Before/after code review + refactoring | `docs/CODE_REVIEW_BEFORE_AFTER.md`, `evidence/code-review-before.md` |
| Locator repair / alternative locator evidence | `docs/LOCATOR_REPAIR_DEMO.md`, `evidence/locator-*.md` |
| Execution reports with AI failure analysis | `evidence/test-run.txt`, `playwright-report/`, `evidence/*-triage.md` |
| Documentation: prompts, generated code, improvements, limitations, validation | `README.md`, `docs/` |

## 3. Success criteria check

| Criterion | Status | Proof |
|---|---|---|
| At least 3 BDD scenarios converted | Met – 19 scenarios | `drafts/generation-index.md` |
| At least 8 automated checks | Met – 21 checks | `evidence/test-run.txt` |
| Reusable synthetic data without PII | Met – 23 seeded cases | `testdata/generated/synthetic-data.md` |
| At least 3 meaningful review findings | Met – 13 findings | `evidence/code-review-before.md` |
| Refactor at least 2 brittle patterns | Met – waits, forced click, XPath, nth, hard-coded URL/creds, weak assertions | `docs/CODE_REVIEW_BEFORE_AFTER.md` |
| Changed locator + AI recovery | Met | `docs/LOCATOR_REPAIR_DEMO.md` |
| Runnable demo + results | Met – 21 passed | `evidence/test-run.txt` |
| Tester validation evidence | Met | `docs/TESTER_VALIDATION.md` |

## 4. Verify before submitting

Run from the repository root:

```bash
npm install
npx playwright install chromium
npm run poc:test
npm run poc:report
npm run poc:evidence
```

Expected:

- `npm run poc:test` -> 21 passed.
- `npm run poc:evidence` -> writes `evidence/EVIDENCE_INDEX.md` and regenerates the evidence pack.
- `playwright-report/index.html` opens with the execution timeline, screenshots/traces on failure.

Optional assistant checks:

```bash
npm run poc:agent -- doctor
npm run poc:agent -- review --file poc/samples/brittle-checkout.spec.ts
npm run poc:agent -- triage --log poc/evidence/locator-failure.log
```

## 5. Sharing the repository

**Option A – use the existing repository**

Point the reviewer to the `poc/` folder. The original Playwright framework is untouched.

**Option B – standalone PoC repository**

1. Copy `poc/` into a new repository root.
2. Run `npm install` and `npx playwright install chromium`.
3. Run `npm test` to confirm 21 passed.
4. Commit and push with your Git client.
5. Add the repository link to the written response.

The `.gitignore` excludes heavy run artifacts but keeps evidence, drafts and generated data.

## 6. Files to attach if uploading a zip

Minimum:

- `poc/README.md`
- `poc/package.json`, `poc/tsconfig.json`, `poc/playwright.config.ts`, `poc/playwright.demo.config.ts`
- `poc/mock-app/`
- `poc/features/`
- `poc/src/`
- `poc/tests/`
- `poc/agent/`
- `poc/scripts/`
- `poc/drafts/`
- `poc/evidence/` (excluding `demo-results/` if large)
- `poc/testdata/generated/`
- `poc/docs/`

Do not include `node_modules/`, `test-results/`, `playwright-report/` traces or videos unless the submission portal supports large files. The reports can be regenerated with `npm run poc:test`.

## 7. Final note

The PoC is intentionally honest about what is automated and what still requires human judgment. The strongest submission message is: **the AI accelerates drafting, review, locator recovery and triage, while the QA Engineer remains accountable for validation and approval.**

