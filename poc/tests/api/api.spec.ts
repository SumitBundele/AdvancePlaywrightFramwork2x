import { test, expect } from '../../src/fixtures/app.fixtures';
import { normalizeProduct, round2 } from '../../src/api/ShopApi';
import { DEMO } from '../../src/config/demo';

test.describe('Mock API @api', () => {
    test('positive: login and product catalogue contract @positive @smoke @p0', async ({ api, users }) => {
        await api.authenticate(users.standard.username, users.standard.password);

        const response = await api.getProducts();
        expect(response.status()).toBe(200);
        const body = (await response.json()) as { products: ReturnType<typeof normalizeProduct>[] };

        expect(body.products.length).toBeGreaterThanOrEqual(3);
        for (const product of body.products) {
            const normalised = normalizeProduct(product);
            expect(normalised.id).toMatch(/^p-\d+$/);
            expect(normalised.title.length).toBeGreaterThan(0);
            expect(normalised.price).toBeGreaterThan(0);
            expect(normalised.currency).toBe(DEMO.currency);
            expect(typeof normalised.inStock).toBe('boolean');
        }
    });

    test('negative: invalid credentials and protected cart return 401 @negative @security @p1', async ({
        api,
        users,
    }) => {
        const login = await api.login(users.standard.username, 'wrong-password');
        expect(login.status()).toBe(401);
        expect((await login.json()).error).toBe('INVALID_CREDENTIALS');

        const cart = await api.getCart();
        expect(cart.status()).toBe(401);
        expect((await cart.json()).error).toBe('UNAUTHORIZED');
    });

    test('boundary: quantity limits accept 10 and reject 0 or 11 @boundary @p1', async ({ api, users }) => {
        await api.authenticate(users.standard.username, users.standard.password);

        const tooMany = await api.addItem('p-1001', 11);
        expect(tooMany.status()).toBe(400);
        expect((await tooMany.json()).error).toBe('INVALID_QUANTITY');

        const zero = await api.addItem('p-1001', 0);
        expect(zero.status()).toBe(400);
        expect((await zero.json()).error).toBe('INVALID_QUANTITY');

        const max = await api.addItem('p-1001', 10);
        expect(max.status()).toBe(201);
        expect((await max.json()).itemCount).toBe(10);

        const overLimit = await api.addItem('p-1001', 1);
        expect(overLimit.status()).toBe(400);
        expect((await overLimit.json()).error).toBe('CART_QUANTITY_LIMIT');
    });

    test('negative: out-of-stock product cannot be added @negative @p2', async ({ api, users }) => {
        await api.authenticate(users.standard.username, users.standard.password);
        const response = await api.addItem('p-1004', 1);

        expect(response.status()).toBe(409);
        expect((await response.json()).error).toBe('OUT_OF_STOCK');
    });

    test('regression: order total equals subtotal + shipping + tax @regression @p1', async ({
        api,
        users,
        userFactory,
    }) => {
        await api.authenticate(users.standard.username, users.standard.password);
        const added = await api.addItem('p-1001', 2);
        expect(added.status()).toBe(201);

        const cartResponse = await api.getCart();
        const cart = await cartResponse.json();
        expect(cart.itemCount).toBe(2);

        const customer = userFactory.customer('positive');
        const orderResponse = await api.createOrder(customer);
        expect(orderResponse.status()).toBe(201);
        const order = await orderResponse.json();

        const expectedTotal = round2(cart.subtotal + cart.shipping + cart.tax);
        expect(order.subtotal).toBe(cart.subtotal);
        expect(order.total).toBe(expectedTotal);
        expect(order.orderId).toMatch(/^ORD-\d+$/);

        const fetched = await api.getOrder(order.orderId);
        expect(fetched.status()).toBe(200);
        expect((await fetched.json()).total).toBe(expectedTotal);

        const emptied = await api.getCart();
        expect((await emptied.json()).itemCount).toBe(0);
    });

    test('negative: invalid postal code is rejected by the API @negative @p1', async ({
        api,
        users,
        userFactory,
    }) => {
        await api.authenticate(users.standard.username, users.standard.password);
        await api.addItem('p-1002', 1);

        const response = await api.createOrder({
            ...userFactory.customer('negative'),
            postalCode: 'A1',
        });

        expect(response.status()).toBe(400);
        const body = await response.json();
        expect(body.error).toBe('VALIDATION_ERROR');
        expect(body.fields.postalCode).toMatch(/4-10/i);
    });
});
