import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from '../mock-app/server.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const POC_ROOT = path.resolve(HERE, '..');
const SNAPSHOT_DIR = path.join(POC_ROOT, 'evidence', 'snapshots');
const VARIANT_FILE = path.join(POC_ROOT, 'mock-app', 'variant.json');

function setVariant(variant) {
    fs.writeFileSync(VARIANT_FILE, `${JSON.stringify({ variant }, null, 2)}\n`, 'utf8');
}

async function main() {
    fs.mkdirSync(SNAPSHOT_DIR, { recursive: true });
    setVariant('v1');
    const { server, url } = await startServer(0);
    try {
        for (const variant of ['v1', 'v2']) {
            setVariant(variant);
            const login = await fetch(`${url}/login`);
            const loginHtml = await login.text();
            fs.writeFileSync(path.join(SNAPSHOT_DIR, `login-${variant}.html`), loginHtml, 'utf8');

            const products = await fetch(`${url}/api/products`);
            const productsJson = await products.text();
            fs.writeFileSync(path.join(SNAPSHOT_DIR, `products-${variant}.json`), productsJson, 'utf8');

            console.log(`Captured ${variant}: login page + product API response`);
        }
    } finally {
        setVariant('v1');
        await new Promise((resolve) => server.close(resolve));
    }
    console.log(`Snapshots written to ${path.relative(process.cwd(), SNAPSHOT_DIR)}`);
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
