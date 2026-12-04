import { APIRequestContext, APIResponse } from '@playwright/test';

export interface Customer {
    firstName: string;
    lastName: string;
    postalCode: string;
}

export interface ApiProduct {
    id: string;
    /** v1 field. */
    title?: string;
    /** v2 field, used to simulate a contract change. */
    name?: string;
    displayName: string;
    price: number;
    currency: string;
    inStock: boolean;
    description: string;
}

export interface CartView {
    items: Array<{
        productId: string;
        quantity: number;
        unitPrice: number;
        lineTotal: number;
        product: ApiProduct;
    }>;
    itemCount: number;
    distinctItemCount: number;
    subtotal: number;
    shipping: number;
    tax: number;
    total: number;
    currency: string;
    maxItemQuantity: number;
}

export interface OrderView {
    orderId: string;
    status: string;
    currency: string;
    items: Array<{
        productId: string;
        title: string;
        quantity: number;
        unitPrice: number;
        lineTotal: number;
    }>;
    subtotal: number;
    shipping: number;
    tax: number;
    total: number;
    customer: Customer;
    createdAt: string;
}

/**
 * Small API client around Playwright's APIRequestContext.
 * The caller owns the token, so negative-path tests can call protected
 * endpoints without authentication on purpose.
 */
export class ShopApi {
    private token: string | null = null;

    constructor(private readonly request: APIRequestContext) {}

    get isAuthenticated(): boolean {
        return this.token !== null;
    }

    private authHeaders(): Record<string, string> {
        return this.token ? { Authorization: `Bearer ${this.token}` } : {};
    }

    async login(username: string, password: string): Promise<APIResponse> {
        return this.request.post('/api/login', { data: { username, password } });
    }

    async authenticate(username: string, password: string): Promise<string> {
        const response = await this.login(username, password);
        if (response.status() !== 200) {
            throw new Error(`Login failed with HTTP ${response.status()}: ${await response.text()}`);
        }
        const body = (await response.json()) as { token: string };
        this.token = body.token;
        return body.token;
    }

    async getProducts(): Promise<APIResponse> {
        return this.request.get('/api/products');
    }

    async getProduct(productId: string): Promise<APIResponse> {
        return this.request.get(`/api/products/${productId}`);
    }

    async getCart(): Promise<APIResponse> {
        return this.request.get('/api/cart', { headers: this.authHeaders() });
    }

    async addItem(productId: string, quantity = 1): Promise<APIResponse> {
        return this.request.post('/api/cart/items', {
            headers: this.authHeaders(),
            data: { productId, quantity },
        });
    }

    async removeItem(productId: string): Promise<APIResponse> {
        return this.request.delete(`/api/cart/items/${productId}`, { headers: this.authHeaders() });
    }

    async createOrder(customer: Customer): Promise<APIResponse> {
        return this.request.post('/api/orders', {
            headers: this.authHeaders(),
            data: { customer },
        });
    }

    async getOrder(orderId: string): Promise<APIResponse> {
        return this.request.get(`/api/orders/${orderId}`, { headers: this.authHeaders() });
    }
}

/** Normalises the v1 `title` / v2 `name` product contract for resilient tests. */
export function normalizeProduct(product: ApiProduct): ApiProduct & { title: string } {
    return { ...product, title: product.title ?? product.name ?? product.displayName };
}

export function round2(value: number): number {
    return Math.round((value + Number.EPSILON) * 100) / 100;
}
