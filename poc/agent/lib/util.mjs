import fs from 'node:fs';
import path from 'node:path';

export function ensureDir(dir) {
    fs.mkdirSync(dir, { recursive: true });
}

export function readText(file) {
    return fs.readFileSync(file, 'utf8');
}

export function writeText(file, content) {
    ensureDir(path.dirname(file));
    fs.writeFileSync(file, content, 'utf8');
    return file;
}

export function parseArgs(argv) {
    const args = { _: [] };
    for (let i = 0; i < argv.length; i += 1) {
        const token = argv[i];
        if (!token.startsWith('--')) {
            args._.push(token);
            continue;
        }
        const key = token.slice(2);
        const next = argv[i + 1];
        if (next === undefined || next.startsWith('--')) {
            args[key] = true;
        } else {
            args[key] = next;
            i += 1;
        }
    }
    return args;
}

export function slug(value) {
    return String(value)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
}

export function stripAnsi(value) {
    return String(value).replace(/\u001b\[[0-9;]*m/g, '');
}

export function truncate(value, max = 240) {
    const text = String(value ?? '');
    return text.length <= max ? text : `${text.slice(0, max - 1)}…`;
}

export function listFiles(dir, predicate = () => true) {
    if (!fs.existsSync(dir)) return [];
    return fs
        .readdirSync(dir, { withFileTypes: true })
        .flatMap((entry) => {
            const full = path.join(dir, entry.name);
            if (entry.isDirectory()) return listFiles(full, predicate);
            return predicate(full) ? [full] : [];
        })
        .sort();
}

export function nowIso() {
    return new Date().toISOString();
}

export function relativeToCwd(file) {
    return path.relative(process.cwd(), file) || file;
}
