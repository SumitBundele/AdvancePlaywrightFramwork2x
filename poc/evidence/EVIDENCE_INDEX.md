# Evidence Index

Generated: 2026-12-04T10:02:58.220Z

| Artifact | Purpose |
|---|---|
| `evidence/test-run.txt` | Full local Playwright run output |
| `evidence/playwright-results.json` | Machine-readable Playwright results |
| `playwright-report/index.html` | HTML report (open with `npm run report`) |
| `evidence/bdd-generation.txt` | BDD-to-code generation summary |
| `drafts/*.generated.spec.ts` | Three+ generated Playwright drafts |
| `drafts/generation-index.md` | Scenario/step mapping table |
| `evidence/code-review-before.md` | AI review of the brittle sample |
| `evidence/code-review-page-object.md` | AI review of a production page object |
| `testdata/generated/synthetic-data.json` | Seeded synthetic positive/negative/boundary/invalid data |
| `evidence/snapshots/login-v1.html` | Login DOM before the simulated UI change |
| `evidence/snapshots/login-v2.html` | Login DOM after the simulated UI change |
| `evidence/snapshots/products-v1.json` | Product API contract before the change |
| `evidence/snapshots/products-v2.json` | Product API contract after the change |
| `evidence/locator-failure.log` | Reproduced locator failure |
| `evidence/locator-triage.md` | AI failure analysis and rerun decision |
| `evidence/locator-repair.md` | AI locator repair recommendations |
| `evidence/api-contract-failure.log` | Reproduced API contract failure |
| `evidence/api-contract-triage.md` | AI API contract triage |
| `evidence/v2-resilience-run.log` | Main suite regression run under v2 (accessible locators survive) |
| `evidence/doctor.txt` | Environment / assistant self-check |

## Guardrail

All AI output in this folder is a draft recommendation. The QA Engineer must review and approve it before any code is committed or executed.
