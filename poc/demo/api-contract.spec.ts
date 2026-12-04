import { test, expect } from '@playwright/test';

/**
 * INTENTIONALLY BRITTLE DEMO TEST.
 *
 * The mock API returns `title` in v1 and `name` in v2 to simulate a backend
 * contract change. This test asserts the old field directly.
 */
test('DEMO: brittle API contract expects the old title field @brittle @brittle-api @api', async ({ request }) => {
    const response = await request.get('/api/products');
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body.products[0]).toHaveProperty('title');
});
