/**
 * Demo configuration.
 *
 * Credentials are synthetic and only exist inside the local mock application.
 * They can be overridden with environment variables so they are never treated
 * as real secrets.
 */
export const ROUTES = {
    login: '/login',
    inventory: '/inventory',
    cart: '/cart',
    checkout: '/checkout',
} as const;

export const DEMO_USERS = {
    standard: {
        username: process.env.DEMO_USER ?? 'test_user',
        password: process.env.DEMO_PASS ?? 'TestPass1!',
        displayName: 'Taylor Test',
    },
    locked: {
        username: process.env.DEMO_LOCKED_USER ?? 'locked_user',
        password: process.env.DEMO_PASS ?? 'TestPass1!',
        displayName: 'Lena Locked',
    },
} as const;

export const PRODUCTS = {
    backpack: 'Aurora Backpack',
    bikeLight: 'Nimbus Bike Light',
    waterBottle: 'Terra Water Bottle',
    outOfStock: 'Orbit Notebook',
} as const;

export const DEMO = {
    maxItemQuantity: 10,
    taxRate: 0.08,
    shipping: 4.99,
    currency: 'USD',
} as const;
