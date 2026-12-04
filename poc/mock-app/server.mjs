/**
 * QA Shop mock application + mock REST API.
 *
 * Zero external dependencies. Everything is synthetic and local so the PoC
 * never needs production credentials, customer data, or private endpoints.
 *
 * UI routes : /login /inventory /cart /checkout /order/:id
 * API routes: /api/health /api/login /api/products /api/cart /api/orders
 *
 * MOCK_VARIANT=v2 (or mock-app/variant.json) simulates an application change:
 *   - UI login data-test attributes are renamed
 *   - API product field "title" becomes "name"
 */
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const VARIANT_FILE = path.join(HERE, 'variant.json');
const HOST = process.env.MOCK_APP_HOST ?? '127.0.0.1';
const DEFAULT_PORT = Number(process.env.MOCK_APP_PORT ?? 3100);

const USERS = [
    { username: 'test_user', password: 'TestPass1!', displayName: 'Taylor Test', locked: false },
    { username: 'locked_user', password: 'TestPass1!', displayName: 'Lena Locked', locked: true },
];

const PRODUCTS = [
    {
        id: 'p-1001',
        title: 'Aurora Backpack',
        price: 29.99,
        currency: 'USD',
        inStock: true,
        description: 'Weather-resistant everyday backpack. Synthetic demo product.',
    },
    {
        id: 'p-1002',
        title: 'Nimbus Bike Light',
        price: 15.5,
        currency: 'USD',
        inStock: true,
        description: 'Rechargeable 400 lumen bike light. Synthetic demo product.',
    },
    {
        id: 'p-1003',
        title: 'Terra Water Bottle',
        price: 9.75,
        currency: 'USD',
        inStock: true,
        description: 'Insulated 750ml bottle. Synthetic demo product.',
    },
    {
        id: 'p-1004',
        title: 'Orbit Notebook',
        price: 6.25,
        currency: 'USD',
        inStock: false,
        description: 'Dotted A5 notebook. Currently out of stock (negative-path demo).',
    },
];

const MAX_ITEM_QUANTITY = 10;
const POSTAL_CODE_RE = /^[A-Za-z0-9]{4,10}$/;

const sessions = new Map();
const tokens = new Map();
const orders = new Map();
let orderSequence = 1000;

const round2 = (value) => Math.round((value + Number.EPSILON) * 100) / 100;
const money = (value) => `$${round2(value).toFixed(2)}`;
const slug = (value) => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

function escapeHtml(value) {
    return String(value ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#39;');
}

function getVariant() {
    if (process.env.MOCK_VARIANT) return process.env.MOCK_VARIANT;
    try {
        const raw = JSON.parse(fs.readFileSync(VARIANT_FILE, 'utf8'));
        return raw.variant === 'v2' ? 'v2' : 'v1';
    } catch {
        return 'v1';
    }
}

function loginTestIds(variant) {
    return variant === 'v2'
        ? { username: 'user-name', password: 'pass-word', submit: 'sign-in-button' }
        : { username: 'username', password: 'password', submit: 'login-button' };
}

function findProduct(productId) {
    return PRODUCTS.find((product) => product.id === productId);
}

function apiProduct(product, variant) {
    const base = {
        id: product.id,
        displayName: product.title,
        price: product.price,
        currency: product.currency,
        inStock: product.inStock,
        description: product.description,
    };
    return variant === 'v2'
        ? { ...base, name: product.title }
        : { ...base, title: product.title };
}

function totals(subtotal) {
    const shipping = subtotal > 0 ? 4.99 : 0;
    const tax = round2(subtotal * 0.08);
    const total = round2(subtotal + shipping + tax);
    return { shipping, tax, total };
}

function cartView(session) {
    const variant = getVariant();
    const items = [];
    let subtotal = 0;
    let itemCount = 0;

    for (const [productId, quantity] of session.cart.entries()) {
        const product = findProduct(productId);
        if (!product) continue;
        const lineTotal = round2(product.price * quantity);
        subtotal = round2(subtotal + lineTotal);
        itemCount += quantity;
        items.push({
            productId,
            quantity,
            unitPrice: product.price,
            lineTotal,
            product: apiProduct(product, variant),
        });
    }

    return {
        items,
        itemCount,
        distinctItemCount: items.length,
        subtotal,
        currency: 'USD',
        maxItemQuantity: MAX_ITEM_QUANTITY,
        ...totals(subtotal),
    };
}

function orderView(order) {
    return {
        orderId: order.orderId,
        status: 'CONFIRMED',
        currency: order.currency,
        items: order.items,
        subtotal: order.subtotal,
        shipping: order.shipping,
        tax: order.tax,
        total: order.total,
        customer: order.customer,
        createdAt: order.createdAt,
    };
}

function createSession(user) {
    const id = crypto.randomUUID();
    sessions.set(id, {
        id,
        user,
        cart: new Map(),
        createdAt: new Date().toISOString(),
    });
    return sessions.get(id);
}

function sessionCookie(sessionId) {
    return `qashop_sid=${sessionId}; Path=/; HttpOnly; SameSite=Lax`;
}

function parseCookies(req) {
    const header = req.headers.cookie ?? '';
    const cookies = {};
    for (const part of header.split(';')) {
        const [rawName, ...rest] = part.trim().split('=');
        if (!rawName) continue;
        cookies[rawName] = decodeURIComponent(rest.join('='));
    }
    return cookies;
}

function getUiSession(req) {
    const sessionId = parseCookies(req).qashop_sid;
    return sessionId ? sessions.get(sessionId) ?? null : null;
}

function getApiSession(req) {
    const header = req.headers.authorization ?? '';
    if (!header.startsWith('Bearer ')) return null;
    const sessionId = tokens.get(header.slice('Bearer '.length).trim());
    return sessionId ? sessions.get(sessionId) ?? null : null;
}

function sendHtml(res, status, body) {
    res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(body);
}

function sendJson(res, status, body) {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(body, null, 2));
}

function redirect(res, location, extraHeaders = {}) {
    res.writeHead(302, { Location: location, ...extraHeaders });
    res.end();
}

function readBody(req) {
    return new Promise((resolve, reject) => {
        const chunks = [];
        let size = 0;
        req.on('data', (chunk) => {
            size += chunk.length;
            if (size > 1_000_000) {
                reject(new Error('Request body too large'));
                req.destroy();
                return;
            }
            chunks.push(chunk);
        });
        req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
        req.on('error', reject);
    });
}

async function readJson(req) {
    const raw = await readBody(req);
    if (!raw.trim()) return {};
    return JSON.parse(raw);
}

function formToObject(raw) {
    return Object.fromEntries(new URLSearchParams(raw));
}

function authenticate(usernameRaw, passwordRaw) {
    const username = String(usernameRaw ?? '').trim();
    const password = String(passwordRaw ?? '');
    if (!username) {
        return { ok: false, code: 'USERNAME_REQUIRED', message: 'Username is required.', status: 400 };
    }
    if (!password) {
        return { ok: false, code: 'PASSWORD_REQUIRED', message: 'Password is required.', status: 400 };
    }
    const user = USERS.find((candidate) => candidate.username === username);
    if (!user || user.password !== password) {
        return { ok: false, code: 'INVALID_CREDENTIALS', message: 'Invalid username or password.', status: 401 };
    }
    if (user.locked) {
        return { ok: false, code: 'ACCOUNT_LOCKED', message: 'Account is locked. Contact support.', status: 403 };
    }
    return { ok: true, user };
}

function validateCustomer(customer) {
    const fields = {};
    const firstName = String(customer?.firstName ?? '').trim();
    const lastName = String(customer?.lastName ?? '').trim();
    const postalCode = String(customer?.postalCode ?? '').trim();
    if (!firstName) fields.firstName = 'First name is required.';
    if (!lastName) fields.lastName = 'Last name is required.';
    if (!postalCode) fields.postalCode = 'Postal code is required.';
    else if (!POSTAL_CODE_RE.test(postalCode)) fields.postalCode = 'Postal code must be 4-10 letters or numbers.';
    return {
        valid: Object.keys(fields).length === 0,
        fields,
        value: { firstName, lastName, postalCode },
    };
}

function layout({ title, session, body, variant }) {
    const cart = session ? cartView(session) : null;
    const badge = cart && cart.itemCount > 0
        ? `<span class="badge" data-test="shopping-cart-badge">${cart.itemCount}</span>`
        : '';
    const nav = session
        ? `<nav class="nav">
                <a href="/inventory">Inventory</a>
                <a href="/cart" data-test="shopping-cart-link">Cart ${badge}</a>
                <span class="who">${escapeHtml(session.user.displayName)}</span>
                <form method="post" action="/logout"><button class="link" type="submit">Sign out</button></form>
           </nav>`
        : '';
    return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)} | QA Shop</title>
  <style>
    :root { color-scheme: light; --ink:#17202a; --muted:#5d6d7e; --brand:#0f766e; --line:#d5dbdb; --bg:#f7f9f9; }
    * { box-sizing: border-box; }
    body { margin:0; font-family: Segoe UI, Arial, sans-serif; color:var(--ink); background:var(--bg); }
    .topbar { display:flex; align-items:center; justify-content:space-between; gap:16px; padding:14px 24px; background:#fff; border-bottom:1px solid var(--line); }
    .brand { font-weight:800; color:var(--brand); text-decoration:none; letter-spacing:.3px; }
    .nav { display:flex; align-items:center; gap:18px; flex-wrap:wrap; }
    .nav a { color:var(--ink); text-decoration:none; font-weight:600; }
    .nav a:hover { color:var(--brand); }
    .who { color:var(--muted); font-size:14px; }
    .badge { display:inline-grid; place-items:center; min-width:20px; height:20px; padding:0 6px; border-radius:999px; background:var(--brand); color:#fff; font-size:12px; margin-left:4px; }
    main { width:min(980px, calc(100% - 32px)); margin:28px auto 70px; }
    h1 { margin:0 0 6px; font-size:28px; }
    h2 { margin:0 0 14px; font-size:20px; }
    .sub { color:var(--muted); margin:0 0 24px; }
    .card { background:#fff; border:1px solid var(--line); border-radius:12px; padding:22px; margin-bottom:16px; box-shadow:0 1px 2px rgba(0,0,0,.03); }
    .grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(210px,1fr)); gap:14px; }
    .product { display:flex; flex-direction:column; gap:10px; height:100%; }
    .product h3 { margin:0; font-size:17px; }
    .muted { color:var(--muted); font-size:14px; }
    .price { font-weight:800; font-size:18px; }
    .row { display:flex; align-items:center; justify-content:space-between; gap:14px; flex-wrap:wrap; }
    label { display:block; font-weight:600; font-size:14px; margin:0 0 6px; }
    input { width:100%; padding:10px 12px; border:1px solid #aeb6bf; border-radius:8px; font:inherit; background:#fff; }
    input:focus { outline:2px solid #99f6e4; border-color:var(--brand); }
    button, .btn { display:inline-flex; align-items:center; justify-content:center; gap:8px; border:0; border-radius:8px; padding:10px 16px; background:var(--brand); color:#fff; font:inherit; font-weight:700; cursor:pointer; text-decoration:none; }
    button.secondary, .btn.secondary { background:#e8f6f4; color:var(--brand); }
    button.link { background:none; color:var(--brand); padding:0; font-weight:600; }
    button:disabled { opacity:.55; cursor:not-allowed; }
    .field { margin-bottom:14px; }
    .alert { padding:12px 14px; border-radius:9px; background:#fdecea; border:1px solid #f5b7b1; color:#922b21; margin-bottom:16px; font-weight:600; }
    .notice { padding:12px 14px; border-radius:9px; background:#e8f6f4; border:1px solid #a7dfd8; color:#0b534c; margin-bottom:16px; font-weight:600; }
    .cart-line { display:grid; grid-template-columns:2fr 110px 110px 104px; gap:12px; align-items:center; padding:12px 0; border-bottom:1px solid var(--line); }
    .cart-line:last-child { border-bottom:0; }
    .totals { margin-top:18px; margin-left:auto; width:min(330px,100%); }
    .totals div { display:flex; justify-content:space-between; padding:4px 0; }
    .totals .grand { border-top:1px solid var(--line); margin-top:8px; padding-top:10px; font-weight:800; font-size:18px; }
    .hint { margin-top:18px; padding:12px; background:#fef9e7; border:1px solid #f7dc6f; border-radius:8px; font-size:14px; }
    .actions { display:flex; gap:10px; flex-wrap:wrap; margin-top:18px; }
    .success { font-size:42px; font-weight:900; color:var(--brand); margin:0 0 8px; }
    code { background:#eef2f3; padding:2px 6px; border-radius:5px; }
    @media (max-width:640px) { .cart-line { grid-template-columns:1fr; } .totals { width:100%; } }
  </style>
</head>
<body>
  <header class="topbar">
    <a class="brand" href="${session ? '/inventory' : '/login'}">QA Shop</a>
    ${nav}
  </header>
  <main>${body}</main>
  <script>document.documentElement.dataset.variant = ${JSON.stringify(variant)};</script>
</body>
</html>`;
}

function renderLogin({ error = '', username = '', variant }) {
    const ids = loginTestIds(variant);
    const body = `
    <section class="card" style="max-width:460px;margin:8vh auto 0">
      <h1>QA Shop Login</h1>
      <p class="sub">Synthetic demo store for the AI QA Coding Assistant PoC.</p>
      ${error ? `<div class="alert" role="alert" data-test="error">${escapeHtml(error)}</div>` : ''}
      <form method="post" action="/login" novalidate>
        <div class="field">
          <label for="username">Username</label>
          <input id="username" name="username" type="text" autocomplete="username"
                 value="${escapeHtml(username)}" data-test="${ids.username}">
        </div>
        <div class="field">
          <label for="password">Password</label>
          <input id="password" name="password" type="password" autocomplete="current-password"
                 data-test="${ids.password}">
        </div>
        <button type="submit" data-test="${ids.submit}">Sign in</button>
      </form>
      <p class="hint" data-test="login-credentials">
        Demo accounts: <code>test_user / TestPass1!</code> and <code>locked_user / TestPass1!</code>
      </p>
    </section>`;
    return layout({ title: 'Sign in', session: null, body, variant });
}

function renderInventory(session, { error = '', notice = '' } = {}) {
    const variant = getVariant();
    const cart = cartView(session);
    const cards = PRODUCTS.map((product) => {
        const inCart = session.cart.get(product.id) ?? 0;
        const action = product.inStock
            ? `<form method="post" action="/cart/add">
                 <input type="hidden" name="productId" value="${product.id}">
                 <button type="submit" data-test="add-to-cart-${slug(product.title)}">Add to cart</button>
               </form>`
            : `<button type="button" disabled>Out of stock</button>`;
        return `<article class="card product" data-test="inventory-item">
            <h3 data-test="inventory-item-name">${escapeHtml(product.title)}</h3>
            <p class="muted">${escapeHtml(product.description)}</p>
            <div class="row">
              <span class="price" data-test="inventory-item-price">${money(product.price)}</span>
              <span class="muted">${inCart > 0 ? `In cart: ${inCart}` : '&nbsp;'}</span>
            </div>
            ${action}
          </article>`;
    }).join('');
    const body = `
      <div class="row">
        <div>
          <h1>Products</h1>
          <p class="sub">${cart.itemCount} item(s) in your cart. Max ${MAX_ITEM_QUANTITY} per product.</p>
        </div>
        <a class="btn secondary" href="/cart" data-test="view-cart-link">View cart</a>
      </div>
      ${error ? `<div class="alert" role="alert" data-test="error">${escapeHtml(error)}</div>` : ''}
      ${notice ? `<div class="notice" role="status" data-test="notice">${escapeHtml(notice)}</div>` : ''}
      <div class="grid" data-test="inventory-list">${cards}</div>`;
    return layout({ title: 'Products', session, body, variant });
}

function renderCart(session, { error = '', notice = '' } = {}) {
    const variant = getVariant();
    const cart = cartView(session);
    const rows = cart.items.map((item) => {
        const name = item.product.title ?? item.product.name;
        const id = `qty-${item.productId}`;
        return `<div class="cart-line" data-test="cart-item">
            <div>
              <strong data-test="inventory-item-name">${escapeHtml(name)}</strong>
              <div class="muted">Unit ${money(item.unitPrice)}</div>
            </div>
            <form method="post" action="/cart/update" class="row" style="gap:6px">
              <input type="hidden" name="productId" value="${item.productId}">
              <label for="${id}" style="margin:0">Quantity for ${escapeHtml(name)}</label>
              <input id="${id}" name="quantity" type="number" min="0" step="1" value="${item.quantity}" style="width:78px">
              <button type="submit" class="secondary">Update</button>
            </form>
            <div class="price">${money(item.lineTotal)}</div>
            <form method="post" action="/cart/remove">
              <input type="hidden" name="productId" value="${item.productId}">
              <button type="submit" class="secondary" data-test="remove-${slug(name)}">Remove</button>
            </form>
          </div>`;
    }).join('');

    const body = `
      <h1>Your Cart</h1>
      <p class="sub">Review items before checkout.</p>
      ${error ? `<div class="alert" role="alert" data-test="error">${escapeHtml(error)}</div>` : ''}
      ${notice ? `<div class="notice" role="status" data-test="notice">${escapeHtml(notice)}</div>` : ''}
      <section class="card" data-test="cart-list">
        ${cart.items.length === 0
            ? '<p data-test="empty-cart">Your cart is empty.</p>'
            : rows}
      </section>
      ${cart.items.length > 0 ? `
      <section class="card totals" aria-label="Order summary">
        <div><span>Subtotal</span><strong data-test="cart-subtotal">${money(cart.subtotal)}</strong></div>
        <div><span>Shipping</span><strong>${money(cart.shipping)}</strong></div>
        <div><span>Tax (8%)</span><strong>${money(cart.tax)}</strong></div>
        <div class="grand"><span>Total</span><strong data-test="cart-total">${money(cart.total)}</strong></div>
      </section>` : ''}
      <div class="actions">
        <a class="btn secondary" href="/inventory" data-test="continue-shopping">Continue shopping</a>
        <a class="btn" href="/checkout" data-test="checkout">Checkout</a>
      </div>`;
    return layout({ title: 'Your Cart', session, body, variant });
}

function renderCheckout(session, { error = '', values = {} } = {}) {
    const variant = getVariant();
    const cart = cartView(session);
    const body = `
      <h1>Checkout</h1>
      <p class="sub">Synthetic data only. No real customer information is required.</p>
      ${error ? `<div class="alert" role="alert" data-test="error">${escapeHtml(error)}</div>` : ''}
      <div class="grid" style="align-items:start">
        <section class="card">
          <h2>Customer details</h2>
          <form method="post" action="/checkout" novalidate>
            <div class="field">
              <label for="firstName">First name</label>
              <input id="firstName" name="firstName" type="text" value="${escapeHtml(values.firstName ?? '')}" data-test="firstName">
            </div>
            <div class="field">
              <label for="lastName">Last name</label>
              <input id="lastName" name="lastName" type="text" value="${escapeHtml(values.lastName ?? '')}" data-test="lastName">
            </div>
            <div class="field">
              <label for="postalCode">Postal code</label>
              <input id="postalCode" name="postalCode" type="text" value="${escapeHtml(values.postalCode ?? '')}" data-test="postalCode">
            </div>
            <button type="submit" data-test="checkout-submit">Place order</button>
          </form>
        </section>
        <section class="card" aria-label="Order summary">
          <h2>Order summary</h2>
          ${cart.items.map((item) => {
            const name = item.product.title ?? item.product.name;
            return `<div class="row"><span>${escapeHtml(name)} x ${item.quantity}</span><strong>${money(item.lineTotal)}</strong></div>`;
          }).join('')}
          <div class="totals" style="width:100%">
            <div><span>Subtotal</span><strong>${money(cart.subtotal)}</strong></div>
            <div><span>Shipping</span><strong>${money(cart.shipping)}</strong></div>
            <div><span>Tax (8%)</span><strong>${money(cart.tax)}</strong></div>
            <div class="grand"><span>Total</span><strong>${money(cart.total)}</strong></div>
          </div>
        </section>
      </div>`;
    return layout({ title: 'Checkout', session, body, variant });
}

function renderConfirmation(session, order) {
    const variant = getVariant();
    const body = `
      <section class="card" data-test="order-confirmation">
        <p class="success">Thank you for your order</p>
        <p class="sub">Order <strong data-test="order-id">${escapeHtml(order.orderId)}</strong> has been confirmed.</p>
        <div class="row"><span>Order total</span><strong class="price" data-test="order-total">${money(order.total)}</strong></div>
        <div class="row"><span>Ship to</span><strong>${escapeHtml(order.customer.firstName)} ${escapeHtml(order.customer.lastName)}</strong></div>
        <div class="row"><span>Postal code</span><strong>${escapeHtml(order.customer.postalCode)}</strong></div>
        <div class="actions"><a class="btn" href="/inventory" data-test="back-to-products">Back to products</a></div>
      </section>`;
    return layout({ title: 'Order confirmed', session, body, variant });
}

function renderNotFound(session) {
    const body = `<section class="card"><h1>Page not found</h1><p class="sub">The requested page does not exist.</p><a class="btn" href="/inventory">Back to products</a></section>`;
    return layout({ title: 'Not found', session, body, variant: getVariant() });
}

async function handleUi(req, res, url) {
    const pathname = url.pathname;
    const session = getUiSession(req);

    if (pathname === '/') {
        return redirect(res, session ? '/inventory' : '/login');
    }

    if (pathname === '/login' && req.method === 'GET') {
        if (session) return redirect(res, '/inventory');
        return sendHtml(res, 200, renderLogin({ variant: getVariant() }));
    }

    if (pathname === '/login' && req.method === 'POST') {
        const form = formToObject(await readBody(req));
        const result = authenticate(form.username, form.password);
        if (!result.ok) {
            return sendHtml(res, 200, renderLogin({ error: result.message, username: form.username, variant: getVariant() }));
        }
        const created = createSession(result.user);
        return redirect(res, '/inventory', { 'Set-Cookie': sessionCookie(created.id) });
    }

    if (pathname === '/logout' && req.method === 'POST') {
        const cookieSession = getUiSession(req);
        if (cookieSession) sessions.delete(cookieSession.id);
        return redirect(res, '/login', { 'Set-Cookie': 'qashop_sid=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax' });
    }

    if (pathname === '/inventory' && req.method === 'GET') {
        if (!session) return redirect(res, '/login');
        return sendHtml(res, 200, renderInventory(session, {
            error: url.searchParams.get('error') ?? '',
            notice: url.searchParams.get('notice') ?? '',
        }));
    }

    if (pathname === '/cart' && req.method === 'GET') {
        if (!session) return redirect(res, '/login');
        return sendHtml(res, 200, renderCart(session, { notice: url.searchParams.get('notice') ?? '' }));
    }

    if (pathname === '/cart/add' && req.method === 'POST') {
        if (!session) return redirect(res, '/login');
        const form = formToObject(await readBody(req));
        const product = findProduct(form.productId);
        if (!product) return redirect(res, '/inventory?error=Product%20not%20found.');
        if (!product.inStock) return redirect(res, '/inventory?error=Product%20is%20out%20of%20stock.');
        const current = session.cart.get(product.id) ?? 0;
        if (current + 1 > MAX_ITEM_QUANTITY) {
            return redirect(res, `/inventory?error=${encodeURIComponent(`Maximum ${MAX_ITEM_QUANTITY} units per product.`)}`);
        }
        session.cart.set(product.id, current + 1);
        return redirect(res, '/inventory');
    }

    if (pathname === '/cart/update' && req.method === 'POST') {
        if (!session) return redirect(res, '/login');
        const form = formToObject(await readBody(req));
        const productId = form.productId;
        const quantity = Number(form.quantity);
        if (!Number.isInteger(quantity) || quantity < 0) {
            return sendHtml(res, 200, renderCart(session, { error: 'Quantity must be a whole number of 0 or more.' }));
        }
        if (quantity > MAX_ITEM_QUANTITY) {
            return sendHtml(res, 200, renderCart(session, { error: `Maximum ${MAX_ITEM_QUANTITY} units per product.` }));
        }
        if (!findProduct(productId)) {
            return sendHtml(res, 200, renderCart(session, { error: 'Product not found.' }));
        }
        if (quantity === 0) session.cart.delete(productId);
        else session.cart.set(productId, quantity);
        return redirect(res, '/cart');
    }

    if (pathname === '/cart/remove' && req.method === 'POST') {
        if (!session) return redirect(res, '/login');
        const form = formToObject(await readBody(req));
        session.cart.delete(form.productId);
        return redirect(res, '/cart');
    }

    if (pathname === '/checkout' && req.method === 'GET') {
        if (!session) return redirect(res, '/login');
        if (session.cart.size === 0) {
            return sendHtml(res, 200, renderCart(session, { error: 'Your cart is empty. Add a product before checking out.' }));
        }
        return sendHtml(res, 200, renderCheckout(session));
    }

    if (pathname === '/checkout' && req.method === 'POST') {
        if (!session) return redirect(res, '/login');
        if (session.cart.size === 0) {
            return sendHtml(res, 200, renderCart(session, { error: 'Your cart is empty. Add a product before checking out.' }));
        }
        const form = formToObject(await readBody(req));
        const validation = validateCustomer(form);
        if (!validation.valid) {
            const message = Object.values(validation.fields).join(' ');
            return sendHtml(res, 200, renderCheckout(session, { error: message, values: validation.value }));
        }
        const cart = cartView(session);
        const order = {
            orderId: `ORD-${++orderSequence}`,
            sessionId: session.id,
            items: cart.items.map((item) => ({
                productId: item.productId,
                title: item.product.title ?? item.product.name,
                quantity: item.quantity,
                unitPrice: item.unitPrice,
                lineTotal: item.lineTotal,
            })),
            subtotal: cart.subtotal,
            shipping: cart.shipping,
            tax: cart.tax,
            total: cart.total,
            currency: cart.currency,
            customer: validation.value,
            createdAt: new Date().toISOString(),
        };
        orders.set(order.orderId, order);
        session.cart.clear();
        return redirect(res, `/order/${order.orderId}`);
    }

    if (pathname.startsWith('/order/') && req.method === 'GET') {
        if (!session) return redirect(res, '/login');
        const order = orders.get(pathname.split('/').pop());
        if (!order || order.sessionId !== session.id) return sendHtml(res, 404, renderNotFound(session));
        return sendHtml(res, 200, renderConfirmation(session, order));
    }

    return sendHtml(res, 404, renderNotFound(session));
}

async function handleApi(req, res, url) {
    const pathname = url.pathname;
    const variant = getVariant();

    if (pathname === '/api/health' && req.method === 'GET') {
        return sendJson(res, 200, { status: 'ok', service: 'qa-shop-mock', variant, productCount: PRODUCTS.length });
    }

    if (pathname === '/api/login' && req.method === 'POST') {
        let body;
        try {
            body = await readJson(req);
        } catch {
            return sendJson(res, 400, { error: 'INVALID_JSON', message: 'Request body must be valid JSON.' });
        }
        const result = authenticate(body.username, body.password);
        if (!result.ok) {
            return sendJson(res, result.status, { error: result.code, message: result.message });
        }
        const session = createSession(result.user);
        const token = crypto.randomUUID();
        tokens.set(token, session.id);
        return sendJson(res, 200, {
            token,
            tokenType: 'Bearer',
            expiresIn: 3600,
            user: { username: result.user.username, displayName: result.user.displayName },
        });
    }

    if (pathname === '/api/products' && req.method === 'GET') {
        return sendJson(res, 200, {
            variant,
            count: PRODUCTS.length,
            products: PRODUCTS.map((product) => apiProduct(product, variant)),
        });
    }

    if (pathname.startsWith('/api/products/') && req.method === 'GET') {
        const product = findProduct(pathname.split('/').pop());
        if (!product) return sendJson(res, 404, { error: 'PRODUCT_NOT_FOUND', message: 'Product not found.' });
        return sendJson(res, 200, apiProduct(product, variant));
    }

    if (pathname === '/api/cart' && req.method === 'GET') {
        const session = getApiSession(req);
        if (!session) return sendJson(res, 401, { error: 'UNAUTHORIZED', message: 'Bearer token required.' });
        return sendJson(res, 200, cartView(session));
    }

    if (pathname === '/api/cart/items' && req.method === 'POST') {
        const session = getApiSession(req);
        if (!session) return sendJson(res, 401, { error: 'UNAUTHORIZED', message: 'Bearer token required.' });
        let body;
        try {
            body = await readJson(req);
        } catch {
            return sendJson(res, 400, { error: 'INVALID_JSON', message: 'Request body must be valid JSON.' });
        }
        const product = findProduct(body.productId);
        if (!product) return sendJson(res, 404, { error: 'PRODUCT_NOT_FOUND', message: 'Product not found.' });
        if (!product.inStock) return sendJson(res, 409, { error: 'OUT_OF_STOCK', message: 'Product is out of stock.' });
        const quantity = body.quantity === undefined ? 1 : Number(body.quantity);
        if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_ITEM_QUANTITY) {
            return sendJson(res, 400, {
                error: 'INVALID_QUANTITY',
                message: `Quantity must be an integer between 1 and ${MAX_ITEM_QUANTITY}.`,
                min: 1,
                max: MAX_ITEM_QUANTITY,
            });
        }
        const current = session.cart.get(product.id) ?? 0;
        if (current + quantity > MAX_ITEM_QUANTITY) {
            return sendJson(res, 400, {
                error: 'CART_QUANTITY_LIMIT',
                message: `Maximum ${MAX_ITEM_QUANTITY} units per product.`,
                current,
                max: MAX_ITEM_QUANTITY,
            });
        }
        session.cart.set(product.id, current + quantity);
        return sendJson(res, 201, cartView(session));
    }

    if (pathname.startsWith('/api/cart/items/') && req.method === 'DELETE') {
        const session = getApiSession(req);
        if (!session) return sendJson(res, 401, { error: 'UNAUTHORIZED', message: 'Bearer token required.' });
        const productId = pathname.split('/').pop();
        if (!session.cart.has(productId)) {
            return sendJson(res, 404, { error: 'CART_ITEM_NOT_FOUND', message: 'Item is not in the cart.' });
        }
        session.cart.delete(productId);
        return sendJson(res, 200, cartView(session));
    }

    if (pathname === '/api/orders' && req.method === 'POST') {
        const session = getApiSession(req);
        if (!session) return sendJson(res, 401, { error: 'UNAUTHORIZED', message: 'Bearer token required.' });
        if (session.cart.size === 0) {
            return sendJson(res, 400, { error: 'EMPTY_CART', message: 'Cannot create an order from an empty cart.' });
        }
        let body;
        try {
            body = await readJson(req);
        } catch {
            return sendJson(res, 400, { error: 'INVALID_JSON', message: 'Request body must be valid JSON.' });
        }
        const validation = validateCustomer(body.customer ?? body);
        if (!validation.valid) {
            return sendJson(res, 400, { error: 'VALIDATION_ERROR', message: 'Customer details are invalid.', fields: validation.fields });
        }
        const cart = cartView(session);
        const order = {
            orderId: `ORD-${++orderSequence}`,
            sessionId: session.id,
            items: cart.items.map((item) => ({
                productId: item.productId,
                title: item.product.title ?? item.product.name,
                quantity: item.quantity,
                unitPrice: item.unitPrice,
                lineTotal: item.lineTotal,
            })),
            subtotal: cart.subtotal,
            shipping: cart.shipping,
            tax: cart.tax,
            total: cart.total,
            currency: cart.currency,
            customer: validation.value,
            createdAt: new Date().toISOString(),
        };
        orders.set(order.orderId, order);
        session.cart.clear();
        return sendJson(res, 201, orderView(order));
    }

    if (pathname.startsWith('/api/orders/') && req.method === 'GET') {
        const session = getApiSession(req);
        if (!session) return sendJson(res, 401, { error: 'UNAUTHORIZED', message: 'Bearer token required.' });
        const order = orders.get(pathname.split('/').pop());
        if (!order || order.sessionId !== session.id) {
            return sendJson(res, 404, { error: 'ORDER_NOT_FOUND', message: 'Order not found.' });
        }
        return sendJson(res, 200, orderView(order));
    }

    return sendJson(res, 404, { error: 'NOT_FOUND', message: 'API route not found.' });
}

async function handler(req, res) {
    const url = new URL(req.url ?? '/', `http://${req.headers.host ?? `${HOST}:${DEFAULT_PORT}`}`);
    try {
        if (url.pathname.startsWith('/api/')) return await handleApi(req, res, url);
        return await handleUi(req, res, url);
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        if (url.pathname.startsWith('/api/')) {
            return sendJson(res, 500, { error: 'INTERNAL_ERROR', message });
        }
        return sendHtml(res, 500, `<h1>Internal error</h1><pre>${escapeHtml(message)}</pre>`);
    }
}

export function startServer(port = DEFAULT_PORT, host = HOST) {
    const server = http.createServer(handler);
    return new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(port, host, () => {
            const address = server.address();
            const actualPort = typeof address === 'object' && address ? address.port : port;
            resolve({ server, port: actualPort, url: `http://${host}:${actualPort}` });
        });
    });
}

const isMain = process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;
if (isMain) {
    startServer()
        .then(({ url }) => {
            console.log(`[mock-app] QA Shop listening on ${url}`);
            console.log(`[mock-app] variant=${getVariant()}  health=${url}/api/health`);
        })
        .catch((error) => {
            console.error('[mock-app] failed to start', error);
            process.exitCode = 1;
        });
}
