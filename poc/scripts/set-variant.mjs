import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const POC_ROOT = path.resolve(HERE, '..');
const variant = process.argv[2] === 'v2' ? 'v2' : 'v1';
const file = path.join(POC_ROOT, 'mock-app', 'variant.json');

fs.writeFileSync(file, `${JSON.stringify({ variant }, null, 2)}\n`, 'utf8');
console.log(`Mock app variant set to ${variant} (${path.relative(process.cwd(), file)})`);
