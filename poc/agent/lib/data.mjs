function createRng(seed) {
    let state = seed >>> 0;
    return () => {
        state = (state * 1664525 + 1013904223) >>> 0;
        return state / 2 ** 32;
    };
}

function pick(rng, values) {
    return values[Math.floor(rng() * values.length)];
}

function alphanumeric(rng, length) {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    return Array.from({ length }, () => alphabet[Math.floor(rng() * alphabet.length)]).join('');
}

const FIRST_NAMES = ['Avery', 'Jordan', 'Riley', 'Casey', 'Morgan', 'Taylor', 'Quinn', 'Rowan', 'Sage', 'Drew', 'Ellis', 'Hayden'];
const LAST_NAMES = ['Stone', 'Bennett', 'Hale', 'Foster', 'Reed', 'Parker', 'Ellis', 'Brooks', 'Shaw', 'Lane', 'Quinn', 'Mason'];
const PRODUCTS = [
    'Aurora Backpack',
    'Nimbus Bike Light',
    'Terra Water Bottle',
    'Orbit Notebook',
];

function syntheticEmail(rng, firstName, lastName) {
    return `${firstName}.${lastName}.${alphanumeric(rng, 4)}`.toLowerCase().replace(/[^a-z0-9.]/g, '') + '@example.test';
}

function checkoutCases(rng) {
    const cases = [];

    for (let i = 0; i < 3; i += 1) {
        const firstName = pick(rng, FIRST_NAMES);
        const lastName = pick(rng, LAST_NAMES);
        cases.push({
            caseId: `CHK-POS-${String(i + 1).padStart(2, '0')}`,
            category: 'positive',
            firstName,
            lastName,
            postalCode: alphanumeric(rng, 5),
            email: syntheticEmail(rng, firstName, lastName),
            notes: 'Valid synthetic customer for happy-path checkout.',
        });
    }

    [
        { postalCode: 'AB12', notes: 'Minimum accepted postal-code length.' },
        { postalCode: alphanumeric(rng, 10), notes: 'Maximum accepted postal-code length.' },
    ].forEach((item, index) => {
        cases.push({
            caseId: `CHK-BND-${String(index + 1).padStart(2, '0')}`,
            category: 'boundary',
            firstName: 'A',
            lastName: 'Z',
            postalCode: item.postalCode,
            email: `boundary.${index + 1}@example.test`,
            notes: item.notes,
        });
    });

    [
        { firstName: '', lastName: 'Stone', postalCode: 'AB12', notes: 'Missing first name.' },
        { firstName: 'Avery', lastName: '', postalCode: 'AB12', notes: 'Missing last name.' },
        { firstName: 'Avery', lastName: 'Stone', postalCode: '', notes: 'Missing postal code.' },
        { firstName: 'Avery', lastName: 'Stone', postalCode: 'AB1', notes: 'Postal code shorter than 4 characters.' },
        { firstName: 'Avery', lastName: 'Stone', postalCode: alphanumeric(rng, 11), notes: 'Postal code longer than 10 characters.' },
        { firstName: 'Avery', lastName: 'Stone', postalCode: 'AB-12', notes: 'Postal code contains a disallowed character.' },
        { firstName: '<script>alert(1)</script>', lastName: "O'Brien", postalCode: 'AB12', notes: 'Special characters to validate output escaping.' },
    ].forEach((item, index) => {
        cases.push({
            caseId: `CHK-NEG-${String(index + 1).padStart(2, '0')}`,
            category: 'negative',
            email: 'negative@example.test',
            ...item,
        });
    });

    return cases.map((item) => ({ ...item, synthetic: true }));
}

function loginCases(rng) {
    return [
        {
            caseId: 'LOG-POS-01',
            category: 'positive',
            username: 'test_user',
            password: 'TestPass1!',
            expected: 'inventory',
            synthetic: true,
        },
        {
            caseId: 'LOG-NEG-01',
            category: 'negative',
            username: 'test_user',
            password: 'wrong-password',
            expected: 'Invalid username or password.',
            synthetic: true,
        },
        {
            caseId: 'LOG-BND-01',
            category: 'boundary',
            username: 'test_user',
            password: 'T3st!abc',
            expected: 'invalid credentials (8-character boundary password)',
            synthetic: true,
        },
        {
            caseId: 'LOG-INV-01',
            category: 'invalid',
            username: '',
            password: alphanumeric(rng, 12),
            expected: 'Username is required.',
            synthetic: true,
        },
        {
            caseId: 'LOG-INV-02',
            category: 'invalid',
            username: '   ',
            password: alphanumeric(rng, 12),
            expected: 'Username is required.',
            synthetic: true,
        },
        {
            caseId: 'LOG-NEG-02',
            category: 'negative',
            username: 'locked_user',
            password: 'TestPass1!',
            expected: 'Account is locked.',
            synthetic: true,
        },
    ];
}

function cartCases(rng) {
    return [1, 10, 11, 0, -1].map((quantity, index) => ({
        caseId: `CART-BND-${String(index + 1).padStart(2, '0')}`,
        category: quantity === 1 || quantity === 10 ? 'positive' : 'boundary',
        product: pick(rng, PRODUCTS),
        quantity,
        expected: quantity >= 1 && quantity <= 10 ? 'accepted' : 'rejected (1..10)',
        synthetic: true,
    }));
}

export function buildSyntheticData({ kind = 'all', seed = 20261204 } = {}) {
    const rng = createRng(seed);
    const payload = {
        generatedAt: new Date().toISOString(),
        seed,
        synthetic: true,
        notice: 'Synthetic data only. No real customer, employee or production data is used.',
        cases: {},
    };

    if (kind === 'checkout' || kind === 'all') payload.cases.checkout = checkoutCases(rng);
    if (kind === 'login' || kind === 'all') payload.cases.login = loginCases(rng);
    if (kind === 'cart' || kind === 'all') payload.cases.cart = cartCases(rng);

    if (Object.keys(payload.cases).length === 0) {
        throw new Error(`Unknown data kind "${kind}". Use checkout, login, cart or all.`);
    }

    return payload;
}

export function renderDataReport(payload, file) {
    const lines = [];
    lines.push('# Synthetic Test Data');
    lines.push('');
    lines.push(`> File: \`${file}\``);
    lines.push(`> Seed: ${payload.seed}`);
    lines.push('');
    lines.push(payload.notice);
    lines.push('');
    lines.push('## Coverage');
    lines.push('');
    lines.push('| Dataset | Cases | Positive | Negative | Boundary | Invalid |');
    lines.push('|---|---:|---:|---:|---:|---:|');
    for (const [name, cases] of Object.entries(payload.cases)) {
        const count = (category) => cases.filter((item) => item.category === category).length;
        lines.push(`| ${name} | ${cases.length} | ${count('positive')} | ${count('negative')} | ${count('boundary')} | ${count('invalid')} |`);
    }
    lines.push('');
    lines.push('## Guardrails');
    lines.push('');
    lines.push('- Data is generated with a seeded PRNG, not copied from any real person.');
    lines.push('- Emails use the reserved `.test` domain.');
    lines.push('- The tester must confirm that boundary values match the current business rules.');
    return `${lines.join('\n')}\n`;
}
