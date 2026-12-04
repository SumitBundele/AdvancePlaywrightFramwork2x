# Synthetic Test Data

> File: `testdata\generated\synthetic-data.json`
> Seed: 20261204

Synthetic data only. No real customer, employee or production data is used.

## Coverage

| Dataset | Cases | Positive | Negative | Boundary | Invalid |
|---|---:|---:|---:|---:|---:|
| checkout | 12 | 3 | 7 | 2 | 0 |
| login | 6 | 1 | 2 | 1 | 2 |
| cart | 5 | 2 | 0 | 3 | 0 |

## Guardrails

- Data is generated with a seeded PRNG, not copied from any real person.
- Emails use the reserved `.test` domain.
- The tester must confirm that boundary values match the current business rules.
