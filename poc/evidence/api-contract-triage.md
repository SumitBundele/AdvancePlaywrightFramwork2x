# AI Failure Analysis and Triage

> Source: api-contract-failure.log
> Analysed at: 2026-12-04T10:02:44.520Z

## Verdict

- **Classification:** API contract drift
- **Severity:** high
- **Confidence:** high (based on log signatures, not application telemetry)
- **Matched signatures:** API_CONTRACT, ASSERTION_MISMATCH, UNKNOWN
- **Likely location:** `C:\Users\SBundele\Documents\AdvancePlaywrightFramework\poc\demo\api-contract.spec.ts:14:30`

## Likely root cause

The API response shape changed (for example title became name). The assertion encoded the old contract, or the consumer needs an adapter for the new contract.

## Evidence from the log

```text
[1/1] [chromium] › demo\api-contract.spec.ts:9:5 › DEMO: brittle API contract expects the old title field @brittle @brittle-api @api
1) [chromium] › demo\api-contract.spec.ts:9:5 › DEMO: brittle API contract expects the old title field @brittle @brittle-api @api
Error: expect(received).toHaveProperty(path)
Expected path: "title"
Received path: []
Received value: {"currency": "USD", "description": "Weather-resistant everyday backpack. Synthetic demo product.", "displayName": "Aurora Backpack", "id": "p-1001", "inStock": true, "name": "Aurora Backpack", "price": 29.99}
> 14 |     expect(body.products[0]).toHaveProperty('title');
at C:\Users\SBundele\Documents\AdvancePlaywrightFramework\poc\demo\api-contract.spec.ts:14:30
Error Context: evidence\demo-results\api-contract-DEMO-brittle--e9992-eld-brittle-brittle-api-api-chromium\error-context.md
[chromium] › demo\api-contract.spec.ts:9:5 › DEMO: brittle API contract expects the old title field @brittle @brittle-api @api
```

## Recommended actions

1. Confirm the new field name with the API owner and update the response schema/contract test.
2. Use a normaliser (title ?? name) only as a temporary compatibility layer.
3. Add a schema assertion so future field renames fail in one place.
4. Update dependent page objects and fixtures that read the old field.

## Rerun decision

Do not rerun until the contract or adapter is updated.

## Human validation

- [ ] Tester reproduced the failure locally.
- [ ] Root cause verified against the DOM / API response / trace.
- [ ] Recommended fix reviewed before applying.
