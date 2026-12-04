import { allSteps, featureTags, quotedValues } from './features.mjs';
import { nowIso, slug } from './util.mjs';

const PRODUCT_IDS = {
    'aurora backpack': 'p-1001',
    'nimbus bike light': 'p-1002',
    'terra water bottle': 'p-1003',
    'orbit notebook': 'p-1004',
};

function productId(name) {
    return PRODUCT_IDS[String(name).toLowerCase()] ?? 'p-1001';
}

function escapeRegex(value) {
    return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function apiStepToCode(step, ctx) {
    const text = step.text;
    let match;

    match = text.match(/authenticates with valid credentials/i);
    if (match) return 'await api.authenticate(DEMO_USERS.standard.username, DEMO_USERS.standard.password);';

    match = text.match(/requests the product catalogue/i);
    if (match) {
        ctx.lastResponse = 'productsResponse';
        ctx.declarations.add('productsResponse');
        return [
            'productsResponse = await api.getProducts();',
            'expect(productsResponse.status()).toBe(200);',
        ].join('\n');
    }

    match = text.match(/every product has an id, a display name, a positive price and a currency/i);
    if (match) {
        return [
            'const productBody = await productsResponse.json();',
            'for (const product of productBody.products) {',
            '  const normalised = normalizeProduct(product);',
            '  expect(normalised.id).toMatch(/^p-\\d+$/);',
            '  expect(normalised.title.length).toBeGreaterThan(0);',
            '  expect(normalised.price).toBeGreaterThan(0);',
            '  expect(normalised.currency).toBe("USD");',
            '}',
        ].join('\n');
    }

    match = text.match(/log(?:s)? in with an invalid password/i);
    if (match) {
        ctx.lastResponse = 'loginResponse';
        ctx.declarations.add('loginResponse');
        return "loginResponse = await api.login(DEMO_USERS.standard.username, 'wrong-password');";
    }

    match = text.match(/requests the cart without a token/i);
    if (match) {
        ctx.lastResponse = 'cartResponse';
        ctx.declarations.add('cartResponse');
        return 'cartResponse = await api.getCart();';
    }

    match = text.match(/response status is (\d{3})/i);
    if (match) {
        const variable = ctx.lastResponse;
        if (!variable) return '// TODO: capture the API response before asserting its status.';
        return `expect(${variable}.status()).toBe(${match[1]});`;
    }

    match = text.match(/adds (\d+) units of "([^"]+)"/i);
    if (match) {
        ctx.lastResponse = 'addResponse';
        ctx.declarations.add('addResponse');
        return `addResponse = await api.addItem('${productId(match[2])}', ${match[1]});`;
    }

    match = text.match(/add(?:s)? "([^"]+)" to the cart/i);
    if (match) {
        ctx.lastResponse = 'addResponse';
        ctx.declarations.add('addResponse');
        return `addResponse = await api.addItem('${productId(match[1])}', 1);`;
    }

    match = text.match(/cart item count is (\d+)/i);
    if (match) {
        return [
            'const cartBody = await addResponse.json();',
            `expect(cartBody.itemCount).toBe(${match[1]});`,
        ].join('\n');
    }

    match = text.match(/creates an order for a synthetic customer/i);
    if (match) {
        ctx.lastResponse = 'orderResponse';
        ctx.declarations.add('orderResponse');
        return "orderResponse = await api.createOrder(UserFactory.customer('positive'));";
    }

    match = text.match(/order total equals subtotal plus shipping plus tax/i);
    if (match) {
        return [
            'const orderBody = await orderResponse.json();',
            'expect(orderBody.total).toBe(round2(orderBody.subtotal + orderBody.shipping + orderBody.tax));',
        ].join('\n');
    }

    match = text.match(/cart is empty after checkout/i);
    if (match) {
        return [
            'const emptyCart = await api.getCart();',
            'expect((await emptyCart.json()).itemCount).toBe(0);',
        ].join('\n');
    }

    return null;
}

function uiStepToCode(step, ctx) {
    const text = step.text;
    const quoted = quotedValues(text);
    let match;

    match = text.match(/remains on the login page/i);
    if (match) return 'await expect(page).toHaveURL(/\\/login$/);';

    match = text.match(/on the login page|open(?:s)? the login page|navigate to the login page/i);
    if (match) return 'await loginPage.open();';

    match = text.match(/log(?:s)? in with valid credentials/i);
    if (match) return 'await loginPage.loginAs(DEMO_USERS.standard.username, DEMO_USERS.standard.password);';

    match = text.match(/log(?:s)? in with an invalid password/i);
    if (match) {
        return [
            "await loginPage.fillCredentials(DEMO_USERS.standard.username, 'wrong-password');",
            'await loginPage.submit();',
        ].join('\n');
    }

    match = text.match(/log(?:s)? in with the locked account/i);
    if (match) {
        return 'await loginPage.loginExpectingError(DEMO_USERS.locked.username, DEMO_USERS.locked.password);';
    }

    match = text.match(/enters "([^"]*)" as the username and a valid password/i);
    if (match) {
        return [
            `await loginPage.fillCredentials(${JSON.stringify(match[1])}, DEMO_USERS.standard.password);`,
            'await loginPage.submit();',
        ].join('\n');
    }

    match = text.match(/inventory page is displayed/i);
    if (match) return 'await inventoryPage.waitForLoaded();';

    match = text.match(/page object uses accessible role and label locators/i);
    if (match) {
        return [
            "await expect(page.getByLabel('Username', { exact: true })).toBeVisible();",
            "await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible();",
        ].join('\n');
    }

    match = text.match(/cart link is available/i);
    if (match) return 'await expect(inventoryPage.cartLink).toBeVisible();';

    match = text.match(/add(?:s)? "([^"]+)" to the cart/i);
    if (match) return `await inventoryPage.addProductToCart(${JSON.stringify(match[1])});`;

    match = text.match(/remove(?:s)? "([^"]+)" from the cart/i);
    if (match) {
        return [
            'await inventoryPage.goToCart();',
            'await cartPage.waitForLoaded();',
            `await cartPage.removeItem(${JSON.stringify(match[1])});`,
        ].join('\n');
    }

    match = text.match(/open(?:s)? the cart without adding a product/i);
    if (match) {
        return [
            'await inventoryPage.goToCart();',
            'await cartPage.waitForLoaded();',
        ].join('\n');
    }

    match = text.match(/open(?:s)? the cart/i);
    if (match) {
        return [
            'await inventoryPage.goToCart();',
            'await cartPage.waitForLoaded();',
        ].join('\n');
    }

    match = text.match(/proceed(?:s)? to checkout/i);
    if (match) {
        return [
            'await cartPage.goToCheckout();',
            'await checkoutPage.waitForLoaded();',
        ].join('\n');
    }

    match = text.match(/set(?:s)? the quantity of "([^"]+)" to (\d+)/i);
    if (match) return `await cartPage.updateQuantity(${JSON.stringify(match[1])}, ${match[2]});`;

    match = text.match(/quantity of "([^"]+)" is (\d+)/i);
    if (match) {
        return `await expect(cartPage.itemRow(${JSON.stringify(match[1])}).getByLabel(${JSON.stringify(`Quantity for ${match[1]}`)})).toHaveValue('${match[2]}');`;
    }

    match = text.match(/cart badge shows "([^"]+)"/i);
    if (match) return `await expect(inventoryPage.cartBadge).toHaveText(${JSON.stringify(match[1])});`;

    match = text.match(/cart contains "([^"]+)"/i);
    if (match) return `expect(await cartPage.getItemNames()).toContain(${JSON.stringify(match[1])});`;

    match = text.match(/cart does not contain "([^"]+)"/i);
    if (match) return `expect(await cartPage.getItemNames()).not.toContain(${JSON.stringify(match[1])});`;

    match = text.match(/enter(?:s)? valid synthetic customer details/i);
    if (match) return "await checkoutPage.fillCustomer(UserFactory.customer('positive'));";

    match = text.match(/enter(?:s)? synthetic customer details without a postal code/i);
    if (match) {
        return "await checkoutPage.fillCustomer({ ...UserFactory.customer('positive'), postalCode: '' });";
    }

    match = text.match(/enter(?:s)? synthetic customer details with postal code "([^"]+)"/i);
    if (match) {
        return `await checkoutPage.fillCustomer({ ...UserFactory.customer('positive'), postalCode: ${JSON.stringify(match[1])} });`;
    }

    match = text.match(/place(?:s)? the order/i);
    if (match) return 'await checkoutPage.placeOrder();';

    match = text.match(/order confirmation is displayed/i);
    if (match) return 'await checkoutPage.waitForConfirmation();';

    match = text.match(/order id starts with "([^"]+)"/i);
    if (match) {
        return `await expect(checkoutPage.orderIdText).toHaveText(new RegExp('^${escapeRegex(match[1])}\\\\d+'));`;
    }

    match = text.match(/error "([^"]+)" is shown/i);
    if (match) return `await expect(page.getByRole('alert')).toContainText(${JSON.stringify(match[1])});`;

    match = text.match(/product "([^"]+)" is marked out of stock/i);
    if (match) return `expect(await inventoryPage.isOutOfStock(${JSON.stringify(match[1])})).toBe(true);`;

    match = text.match(/order total equals subtotal plus shipping plus 8 percent tax/i);
    if (match) {
        return [
            'const orderTotal = await checkoutPage.getOrderTotal();',
            'expect(orderTotal).toMatch(/^\\$\\d+\\.\\d{2}$/);',
            '// TODO: cross-check the displayed total against an independent API calculation after tester review.',
        ].join('\n');
    }

    // Keep deterministic mappings explicit so the generated draft is traceable.
    void quoted;
    return null;
}

function formatStep(step, index, code, fromBackground) {
    const label = `${fromBackground ? 'Background: ' : ''}${step.keyword} ${step.text}`;
    const body = code
        .split('\n')
        .map((line) => `            ${line}`)
        .join('\n');
    return `        await test.step(${JSON.stringify(`${index}. ${label}`)}, async () => {\n${body}\n        });`;
}

/**
 * Turns plain-English inline comments into a one-scenario feature so the same
 * generator can support comment-driven authoring as well as Gherkin.
 */
export function featureFromComments(text, name = 'Comment-driven scenario') {
    const comments = String(text)
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line.startsWith('//') || line.startsWith('#'))
        .map((line) => line.replace(/^(\/\/|#)\s*/, '').trim())
        .filter(Boolean);

    return {
        file: 'inline comments',
        name,
        description: ['Generated from plain-English inline comments.'],
        tags: ['@comment-driven'],
        background: null,
        scenarios: comments.length
            ? [
                  {
                      name,
                      tags: ['@comment-driven'],
                      description: [],
                      steps: comments.map((comment, index) => ({
                          keyword: /^(assert|verify|check|expect|then)\b/i.test(comment)
                              ? 'Then'
                              : index === 0
                                ? 'Given'
                                : 'And',
                          text: comment,
                          table: [],
                      })),
                  },
              ]
            : [],
    };
}

export function generateDraft(feature, sourceFile) {
    const tags = featureTags(feature);
    const isApi = tags.has('@api');
    const lines = [];
    let totalSteps = 0;
    let mappedSteps = 0;
    let todoSteps = 0;

    const header = `/**
 * AI-GENERATED DRAFT - HUMAN APPROVAL REQUIRED
 * Source: ${sourceFile}
 * Generated: ${nowIso()}
 *
 * The assistant writes drafts only. A tester must review locators, assertions,
 * test data, cleanup and failure handling before this file is executed or
 * committed. Do not treat this output as approved automation.
 */
import { test, expect } from '@fixtures/app.fixtures';
${isApi ? "import type { APIResponse } from '@playwright/test';\n" : ''}import { DEMO_USERS } from '@config/demo';
import { UserFactory } from '@testdata/UserFactory';
${isApi ? "import { normalizeProduct, round2 } from '@api/ShopApi';\n" : ''}`;

    lines.push(header);
    lines.push(`test.describe(${JSON.stringify(feature.name)}, () => {`);

    for (const scenario of feature.scenarios) {
        const scenarioTags = [...new Set([...feature.tags, ...scenario.tags])];
        const title = `${scenario.name}${scenarioTags.length ? ` ${scenarioTags.join(' ')}` : ''}`;
        const ctx = { lastResponse: null, declarations: new Set() };
        const stepBlocks = [];

        for (const step of allSteps(feature, scenario)) {
            totalSteps += 1;
            const code = isApi ? apiStepToCode(step, ctx) : uiStepToCode(step, ctx);
            if (code) {
                mappedSteps += 1;
                stepBlocks.push(formatStep(step, totalSteps, code, step.fromBackground));
            } else {
                todoSteps += 1;
                stepBlocks.push(
                    formatStep(
                        step,
                        totalSteps,
                        `// TODO: map this step to a page object, API call or assertion.\n// Step: ${step.text}`,
                        step.fromBackground,
                    ),
                );
            }
        }

        lines.push('');
        lines.push(`    test(${JSON.stringify(title)}, async ({ loginPage, inventoryPage, cartPage, checkoutPage, api, page }) => {`);
        if (ctx.declarations.size > 0) {
            const declarations = [...ctx.declarations].map((name) => `${name}: APIResponse`).join(', ');
            lines.push(`        let ${declarations};`);
            lines.push('');
        }
        if (stepBlocks.length === 0) {
            lines.push('        // TODO: scenario has no steps.');
        } else {
            lines.push(stepBlocks.join('\n\n'));
        }
        lines.push('    });');
    }

    lines.push('});');
    lines.push('');

    const code = lines.join('\n');
    return {
        file: `${slug(feature.name)}.generated.spec.ts`,
        code,
        summary: {
            feature: feature.name,
            source: sourceFile,
            scenarios: feature.scenarios.length,
            steps: totalSteps,
            mapped: mappedSteps,
            todos: todoSteps,
        },
    };
}

export function buildGenerationIndex(results) {
    const totals = results.reduce(
        (acc, result) => {
            acc.scenarios += result.summary.scenarios;
            acc.steps += result.summary.steps;
            acc.mapped += result.summary.mapped;
            acc.todos += result.summary.todos;
            return acc;
        },
        { scenarios: 0, steps: 0, mapped: 0, todos: 0 },
    );
    const rows = results
        .map(
            (result) =>
                `| ${result.summary.feature} | ${result.summary.scenarios} | ${result.summary.steps} | ${result.summary.mapped} | ${result.summary.todos} | \`${result.file}\` |`,
        )
        .join('\n');
    return `# BDD-to-Playwright Generation Evidence

> Generated by \`poc/agent\`. All outputs are drafts and require tester approval.

| Feature | Scenarios | Steps | Mapped | TODO | Draft |
|---|---:|---:|---:|---:|---|
${rows}
| **Total** | **${totals.scenarios}** | **${totals.steps}** | **${totals.mapped}** | **${totals.todos}** | |

## Human review required

- Verify each mapped step against the real page object API.
- Replace TODOs with intentional actions/assertions.
- Confirm locators follow role/label/test-id priority.
- Confirm assertions are specific and deterministic.
- Confirm synthetic data only, with no real PII or production credentials.
`;
}

