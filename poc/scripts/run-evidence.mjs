import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const POC_ROOT = path.resolve(HERE, '..');
const EVIDENCE = path.join(POC_ROOT, 'evidence');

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
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content, 'utf8');
    console.log(`Wrote ${path.relative(process.cwd(), file)}`);
}

async function main() {
    fs.mkdirSync(EVIDENCE, { recursive: true });
    const failures = [];
    const artifacts = [];

    console.log('\n[1/7] Running the Playwright suite...');
    const tests = run('npx', ['playwright', 'test', '--config', 'playwright.config.ts'], { allowFailure: true });
    write(path.join(EVIDENCE, 'test-run.txt'), tests.output);
    artifacts.push('evidence/test-run.txt', 'evidence/playwright-results.json', 'playwright-report/index.html');
    if (tests.status !== 0) failures.push('Playwright suite');

    console.log('\n[2/7] Generating BDD -> Playwright drafts...');
    const generation = node(['agent/cli.mjs', 'generate', '--all', '--out-dir', 'drafts', '--index']);
    const comments = node([
        'agent/cli.mjs',
        'generate',
        '--comments',
        'samples/comment-driven.intent.txt',
        '--out',
        'drafts/comment-driven.generated.spec.ts',
    ]);
    write(path.join(EVIDENCE, 'bdd-generation.txt'), `${generation.output}\n${comments.output}`);
    artifacts.push('evidence/bdd-generation.txt', 'drafts/generation-index.md', 'drafts/comment-driven.generated.spec.ts');

    console.log('\n[3/7] Reviewing the intentionally brittle sample...');
    node(['agent/cli.mjs', 'review', '--file', 'samples/brittle-checkout.spec.ts', '--out', 'evidence/code-review-before.md']);
    node(['agent/cli.mjs', 'review', '--file', 'src/pages/InventoryPage.ts', '--out', 'evidence/code-review-page-object.md']);
    artifacts.push('evidence/code-review-before.md', 'evidence/code-review-page-object.md');

    console.log('\n[4/7] Generating synthetic test data...');
    const data = node([
        'agent/cli.mjs',
        'data',
        '--kind',
        'all',
        '--seed',
        '20261204',
        '--out',
        'testdata/generated/synthetic-data.json',
    ]);
    write(path.join(EVIDENCE, 'synthetic-data.txt'), data.output);
    artifacts.push('testdata/generated/synthetic-data.json', 'testdata/generated/synthetic-data.md');

    console.log('\n[5/7] Capturing v1/v2 page and API snapshots...');
    const snapshots = node(['scripts/capture-snapshots.mjs']);
    write(path.join(EVIDENCE, 'snapshots.txt'), snapshots.output);
    artifacts.push('evidence/snapshots/login-v1.html', 'evidence/snapshots/login-v2.html', 'evidence/snapshots/products-v1.json', 'evidence/snapshots/products-v2.json');

    console.log('\n[6/7] Running the locator-change / API-contract demo...');
    const demo = node(['scripts/demo-locator.mjs'], { allowFailure: true });
    write(path.join(EVIDENCE, 'locator-demo.txt'), demo.output);
    artifacts.push(
        'evidence/locator-failure.log',
        'evidence/locator-triage.md',
        'evidence/locator-repair.md',
        'evidence/api-contract-failure.log',
        'evidence/api-contract-triage.md',
        'evidence/v2-resilience-run.log',
    );
    if (demo.status !== 0) failures.push('Locator demo orchestration');

    console.log('\n[7/7] Writing the evidence index...');
    const doctor = node(['agent/cli.mjs', 'doctor'], { allowFailure: true });
    write(path.join(EVIDENCE, 'doctor.txt'), doctor.output);

    const index = `# Evidence Index

Generated: ${new Date().toISOString()}

| Artifact | Purpose |
|---|---|
| \`evidence/test-run.txt\` | Full local Playwright run output |
| \`evidence/playwright-results.json\` | Machine-readable Playwright results |
| \`playwright-report/index.html\` | HTML report (open with \`npm run report\`) |
| \`evidence/bdd-generation.txt\` | BDD-to-code generation summary |
| \`drafts/*.generated.spec.ts\` | Three+ generated Playwright drafts |
| \`drafts/generation-index.md\` | Scenario/step mapping table |
| \`evidence/code-review-before.md\` | AI review of the brittle sample |
| \`evidence/code-review-page-object.md\` | AI review of a production page object |
| \`testdata/generated/synthetic-data.json\` | Seeded synthetic positive/negative/boundary/invalid data |
| \`evidence/snapshots/login-v1.html\` | Login DOM before the simulated UI change |
| \`evidence/snapshots/login-v2.html\` | Login DOM after the simulated UI change |
| \`evidence/snapshots/products-v1.json\` | Product API contract before the change |
| \`evidence/snapshots/products-v2.json\` | Product API contract after the change |
| \`evidence/locator-failure.log\` | Reproduced locator failure |
| \`evidence/locator-triage.md\` | AI failure analysis and rerun decision |
| \`evidence/locator-repair.md\` | AI locator repair recommendations |
| \`evidence/api-contract-failure.log\` | Reproduced API contract failure |
| \`evidence/api-contract-triage.md\` | AI API contract triage |
| \`evidence/v2-resilience-run.log\` | Main suite regression run under v2 (accessible locators survive) |
| \`evidence/doctor.txt\` | Environment / assistant self-check |

## Guardrail

All AI output in this folder is a draft recommendation. The QA Engineer must review and approve it before any code is committed or executed.
`;
    write(path.join(EVIDENCE, 'EVIDENCE_INDEX.md'), index);

    console.log('\nEvidence generation finished.');
    if (failures.length > 0) {
        console.error(`Failures: ${failures.join(', ')}`);
        process.exitCode = 1;
    } else {
        console.log('All evidence steps completed without harness errors.');
    }
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
