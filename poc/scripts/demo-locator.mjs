import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const POC_ROOT = path.resolve(HERE, '..');
const EVIDENCE = path.join(POC_ROOT, 'evidence');
const VARIANT_FILE = path.join(POC_ROOT, 'mock-app', 'variant.json');

function setVariant(variant) {
    fs.writeFileSync(VARIANT_FILE, `${JSON.stringify({ variant }, null, 2)}\n`, 'utf8');
}

function run(command, args, { allowFailure = false } = {}) {
    const result = spawnSync(command, args, {
        cwd: POC_ROOT,
        encoding: 'utf8',
        shell: process.platform === 'win32',
        env: { ...process.env },
    });
    const combined = `${result.stdout ?? ''}${result.stderr ?? ''}`;
    if (result.status !== 0 && !allowFailure) {
        throw new Error(`${command} ${args.join(' ')} failed (${result.status})\n${combined}`);
    }
    return { status: result.status ?? 1, output: combined };
}

function node(args, options) {
    return run(process.execPath, args, options);
}

function write(file, content) {
    fs.writeFileSync(file, content, 'utf8');
    console.log(`Wrote ${path.relative(process.cwd(), file)}`);
}

async function main() {
    fs.mkdirSync(EVIDENCE, { recursive: true });

    // Capture v1/v2 snapshots first. The helper restores v1 when it finishes.
    node(['scripts/capture-snapshots.mjs']);

    setVariant('v2');
    console.log('Mock app switched to v2 (data-test attributes renamed, API title -> name)');

    try {
        const locatorFailure = run(
            'npx',
            ['playwright', 'test', '--config', 'playwright.demo.config.ts', '--grep=@brittle-login', '--reporter=line'],
            { allowFailure: true },
        );
        write(path.join(EVIDENCE, 'locator-failure.log'), `$ npx playwright test --config playwright.demo.config.ts --grep=@brittle-login\n\n${locatorFailure.output}`);
        console.log(`Brittle locator test exit code: ${locatorFailure.status} (expected non-zero)`);

        const apiFailure = run(
            'npx',
            ['playwright', 'test', '--config', 'playwright.demo.config.ts', '--grep=@brittle-api', '--reporter=line'],
            { allowFailure: true },
        );
        write(path.join(EVIDENCE, 'api-contract-failure.log'), `$ npx playwright test --config playwright.demo.config.ts --grep=@brittle-api\n\n${apiFailure.output}`);
        console.log(`Brittle API contract test exit code: ${apiFailure.status} (expected non-zero)`);

        node([
            'agent/cli.mjs',
            'triage',
            '--log',
            'evidence/locator-failure.log',
            '--html',
            'evidence/snapshots/login-v2.html',
            '--out',
            'evidence/locator-triage.md',
        ]);
        node([
            'agent/cli.mjs',
            'repair',
            '--log',
            'evidence/locator-failure.log',
            '--html',
            'evidence/snapshots/login-v2.html',
            '--out',
            'evidence/locator-repair.md',
        ]);
        node([
            'agent/cli.mjs',
            'triage',
            '--log',
            'evidence/api-contract-failure.log',
            '--out',
            'evidence/api-contract-triage.md',
        ]);

        // Prove the main suite still passes under v2 because it uses accessible locators.
        const resilience = run(
            'npx',
            ['playwright', 'test', '--config', 'playwright.config.ts', '--grep', '@regression', '--reporter=line'],
            { allowFailure: true },
        );
        write(path.join(EVIDENCE, 'v2-resilience-run.log'), `$ npx playwright test --config playwright.config.ts --grep "@regression"\n\n${resilience.output}`);
        console.log(`Accessible-locator regression run exit code: ${resilience.status}`);

        console.log('\nLocator demo evidence:');
        for (const file of [
            'evidence/locator-failure.log',
            'evidence/locator-triage.md',
            'evidence/locator-repair.md',
            'evidence/api-contract-failure.log',
            'evidence/api-contract-triage.md',
            'evidence/v2-resilience-run.log',
        ]) {
            console.log(`  - ${file}`);
        }
    } finally {
        setVariant('v1');
        console.log('Mock app restored to v1');
    }
}

main().catch((error) => {
    setVariant('v1');
    console.error(error);
    process.exitCode = 1;
});
