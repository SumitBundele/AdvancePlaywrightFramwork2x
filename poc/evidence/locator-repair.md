# AI-Assisted Locator Repair

> Original selector: `[data-test="username"]`

The original selector was not found in the supplied HTML. This is consistent with a locator/UI change.

## Recommended replacements

| # | Confidence | Element | Replacement | Why |
|---:|---|---|---|---|
| 1 | high | <input> Username | `page.getByLabel('Username')` | Visible label; resilient to DOM and data-test changes. |
| 2 | high | <input> Username | `page.getByTestId('user-name')` | Stable test id when the team owns the attribute. |
| 3 | high | <input> Username | `page.locator('#username')` | Id is stable if the application preserves it. |
| 4 | high | <input> Username | `page.locator('[name="username"]')` | Name attribute is often stable for form controls. |
| 5 | low | <input> Password | `page.getByLabel('Password')` | Visible label; resilient to DOM and data-test changes. |
| 6 | low | <input> Password | `page.getByTestId('pass-word')` | Stable test id when the team owns the attribute. |

## Example patch (review before applying)

```diff
- page.locator('[data-test="username"]')
+ page.getByLabel('Username')
```

No files were changed by the assistant. Apply the patch manually only after tester approval.
