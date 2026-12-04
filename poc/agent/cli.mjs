#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseFeature } from './lib/features.mjs';
import { buildGenerationIndex, featureFromComments, generateDraft } from './lib/generate.mjs';
import { reviewFile, renderReview } from './lib/review.mjs';
import {
    renderLocatorReport,
    renderRepairReport,
    suggestForMissingSelector,
    suggestLocators,
} from './lib/locators.mjs';
import { buildSyntheticData, renderDataReport } from './lib/data.mjs';
import { renderTriage, triageLog } from './lib/triage.mjs';
import { isLlmEnabled, tryLlm } from './lib/llm.mjs';
import { ensureDir, listFiles, parseArgs, readText, relativeToCwd, writeText } from './lib/util.mjs';

const AGENT_DIR = path.dirname(fileURLToPath(import.meta.url));
const POC_ROOT = path.resolve(AGENT_DIR, '..');

const USAGE = `QA Coding Assistant (offline-first, human-in-the-loop)

Usage:
  node agent/cli.mjs generate --all --out-dir drafts
  node agent/cli.mjs generate --feature features/login.feature --out drafts/login.generated.spec.ts
  node agent/cli.mjs generate --comments samples/comment-driven.intent.txt --out drafts/comment-driven.generated.spec.ts
  node agent/cli.mjs locators --html evidence/snapshots/login-v2.html --intent "login button"
  node agent/cli.mjs locators --url http://127.0.0.1:3100/login --intent username
  node agent/cli.mjs data --kind all --seed 20261204 --out testdata/generated/synthetic-data.json
  node agent/cli.mjs review --file samples/brittle-checkout.spec.ts --out evidence/code-review-before.md
  node agent/cli.mjs triage --log evidence/locator-failure.log --out evidence/locator-triage.md
  node agent/cli.mjs repair --log evidence/locator-failure.log --html evidence/snapshots/login-v2.html --out evidence/locator-repair.md
  node agent/cli.mjs doctor

Options:
  --llm        Enrich review/triage/repair output with an OpenAI-compatible LLM
               (requires AI_API_KEY or OPENAI_API_KEY; offline mode works without it)
  --json       Print review output as JSON instead of Markdown
  --index      Write a BDD generation index (generate command)

Guardrails:
  - Drafts are never executed or committed automatically.
  - Review and triage outputs are recommendations, not approvals.
  - No real credentials, customer data or production endpoints are used.
`;

function resolveInput(file) {
    if (!file) return '';
    const fromCwd = path.resolve(process.cwd(), file);
    if (fs.existsSync(fromCwd)) return fromCwd;
    const fromPoc = path.resolve(POC_ROOT, file);
    return fs.existsSync(fromPoc) ? fromPoc : fromCwd;
}

function resolveOutput(file) {
    if (!file) return '';
    return path.isAbsolute(file) ? file : path.resolve(POC_ROOT, file);
}

function output(markdown, file) {
    if (file) {
        const target = resolveOutput(file);
        writeText(target, markdown);
        console.log(`Wrote ${relativeToCwd(target)}`);
    } else {
        console.log(markdown);
    }
}

async function withLlm(markdown, promptName, user, enabled) {
    if (!enabled) return markdown;
    if (!isLlmEnabled()) {
        return `${markdown}\n## Optional LLM enrichment\n\nLLM mode was requested but no AI_API_KEY/OPENAI_API_KEY is configured. Offline analysis above remains valid.\n`;
    }
    const result = await tryLlm({ promptName, user });
    return `${markdown}\n## Optional LLM enrichment\n\n${result.text || '(no content returned)'}\n\n> LLM output is an unverified recommendation. The tester must validate it.\n`;
}

function commandGenerate(args) {
    if (args.comments) {
        const file = resolveInput(args.comments);
        if (!file || !fs.existsSync(file)) throw new Error(`Comments file not found: ${args.comments}`);
        const feature = featureFromComments(readText(file), path.basename(file).replace(/\.[^.]+$/, ''));
        const draft = generateDraft(feature, relativeToCwd(file));
        const target = resolveOutput(args.out ?? path.join('drafts', draft.file));
        writeText(target, draft.code);
        console.log(`Draft: ${relativeToCwd(target)} | comments=${feature.scenarios[0]?.steps.length ?? 0}`);
        console.log('\nDRAFT ONLY: human review is required before moving this draft into tests/ or committing it.');
        return;
    }

    const featureArg = args.feature;
    const useAll = args.all || !featureArg;
    const files = useAll
        ? listFiles(path.resolve(POC_ROOT, 'features'), (file) => file.endsWith('.feature'))
        : [resolveInput(featureArg)];

    if (files.length === 0) throw new Error('No .feature files found.');
    if (args.out && files.length > 1) throw new Error('--out is only valid for a single feature. Use --out-dir.');

    const outDir = resolveOutput(args['out-dir'] ?? 'drafts');
    ensureDir(outDir);
    const results = [];

    for (const file of files) {
        if (!fs.existsSync(file)) throw new Error(`Feature file not found: ${file}`);
        const feature = parseFeature(readText(file), relativeToCwd(file));
        const draft = generateDraft(feature, relativeToCwd(file));
        const target = args.out ? resolveOutput(args.out) : path.join(outDir, draft.file);
        writeText(target, draft.code);
        results.push({ ...draft, target: relativeToCwd(target) });
        console.log(
            `Draft: ${relativeToCwd(target)} | scenarios=${draft.summary.scenarios} steps=${draft.summary.steps} mapped=${draft.summary.mapped} todo=${draft.summary.todos}`,
        );
    }

    if (useAll || args.index) {
        const indexPath = path.join(outDir, 'generation-index.md');
        writeText(indexPath, buildGenerationIndex(results));
        console.log(`Index: ${relativeToCwd(indexPath)}`);
    }

    console.log('\nDRAFT ONLY: human review is required before moving any draft into tests/ or committing it.');
}

async function commandReview(args) {
    const file = resolveInput(args.file);
    if (!file || !fs.existsSync(file)) throw new Error('Provide an existing file with --file <path>.');
    const review = reviewFile(file);
    if (args.json) {
        output(JSON.stringify(review, null, 2), args.out);
        return;
    }
    let markdown = renderReview(review);
    if (args.llm) {
        markdown = await withLlm(markdown, 'review', readText(file), true);
    }
    output(markdown, args.out);
}

async function commandLocators(args) {
    let html;
    let source;
    if (args.url) {
        const response = await fetch(args.url);
        if (!response.ok) throw new Error(`Could not fetch ${args.url}: HTTP ${response.status}`);
        html = await response.text();
        source = args.url;
    } else {
        const file = resolveInput(args.html);
        if (!file || !fs.existsSync(file)) throw new Error('Provide --html <snapshot> or --url <page>.');
        html = readText(file);
        source = relativeToCwd(file);
    }

    const rows = suggestLocators(html, args.intent ?? '');
    const markdown = renderLocatorReport(rows, { intent: args.intent ?? '', source });
    output(markdown, args.out);
}

function commandData(args) {
    const kind = args.kind ?? 'all';
    const seed = Number(args.seed ?? 20261204);
    const payload = buildSyntheticData({ kind, seed });
    const outFile = resolveOutput(args.out ?? 'testdata/generated/synthetic-data.json');
    writeText(outFile, JSON.stringify(payload, null, 2));
    const reportFile = resolveOutput(args.report ?? `${outFile.replace(/\.json$/i, '')}.md`);
    writeText(reportFile, renderDataReport(payload, relativeToCwd(outFile)));
    console.log(`Wrote ${relativeToCwd(outFile)}`);
    console.log(`Wrote ${relativeToCwd(reportFile)}`);
    const total = Object.values(payload.cases).reduce((sum, cases) => sum + cases.length, 0);
    console.log(`Synthetic cases: ${total} | seed=${seed} | kinds=${Object.keys(payload.cases).join(', ')}`);
}

async function commandTriage(args) {
    const logFile = resolveInput(args.log);
    if (!logFile || !fs.existsSync(logFile)) throw new Error('Provide an existing log with --log <path>.');
    const log = readText(logFile);
    const result = triageLog(log);
    let markdown = renderTriage(result, { source: path.basename(logFile) });

    if (args.html) {
        const htmlFile = resolveInput(args.html);
        if (fs.existsSync(htmlFile)) {
            const repair = suggestForMissingSelector(readText(htmlFile), result.selector);
            markdown += `\n## Locator repair hint\n\n${renderRepairReport(repair)}`;
        }
    }

    if (args.llm) {
        markdown = await withLlm(markdown, 'triage', `LOG:\n${log}`, true);
    }

    output(markdown, args.out);
}

async function commandRepair(args) {
    const logFile = resolveInput(args.log);
    const htmlFile = resolveInput(args.html);
    if (!htmlFile || !fs.existsSync(htmlFile)) throw new Error('Provide --html <snapshot> for repair suggestions.');
    const log = logFile && fs.existsSync(logFile) ? readText(logFile) : '';
    const result = triageLog(log);
    const selector = args.selector ?? result.selector;
    if (!selector) throw new Error('Could not extract a selector. Pass --selector "..." or provide a fuller log.');

    const repair = suggestForMissingSelector(readText(htmlFile), selector);
    let markdown = renderRepairReport(repair);
    if (args.llm) {
        markdown = await withLlm(
            markdown,
            'locators',
            `FAILING SELECTOR:\n${selector}\n\nHTML SNAPSHOT:\n${readText(htmlFile)}`,
            true,
        );
    }
    output(markdown, args.out);
}

function commandDoctor() {
    const checks = [
        ['Node.js', process.version],
        ['Working directory', process.cwd()],
        ['PoC root', POC_ROOT],
        ['Playwright dependency', fs.existsSync(path.resolve(POC_ROOT, '../node_modules/@playwright/test')) || fs.existsSync(path.resolve(POC_ROOT, 'node_modules/@playwright/test')) ? 'found' : 'missing (run npm install at repo root or in poc/)'],
        ['Mock app', fs.existsSync(path.join(POC_ROOT, 'mock-app/server.mjs')) ? 'found' : 'missing'],
        ['Feature files', String(listFiles(path.join(POC_ROOT, 'features'), (file) => file.endsWith('.feature')).length)],
        ['Test specs', String(listFiles(path.join(POC_ROOT, 'tests'), (file) => file.endsWith('.spec.ts')).length)],
        ['Mock variant', readVariant()],
        ['LLM mode', isLlmEnabled() ? 'enabled (external API key detected)' : 'offline deterministic mode'],
    ];
    console.log('# QA Coding Assistant - doctor\n');
    for (const [name, value] of checks) console.log(`- ${name}: ${value}`);
    console.log('\nNext: npm run poc:test (repo root) or npm test (inside poc/).');
}

function readVariant() {
    try {
        const raw = JSON.parse(readText(path.join(POC_ROOT, 'mock-app/variant.json')));
        return raw.variant ?? 'v1';
    } catch {
        return 'v1';
    }
}

async function main() {
    const args = parseArgs(process.argv.slice(2));
    const command = args._[0] ?? 'help';

    if (command === 'help' || args.help) {
        console.log(USAGE);
        return;
    }
    if (command === 'generate') return commandGenerate(args);
    if (command === 'review') return commandReview(args);
    if (command === 'locators') return commandLocators(args);
    if (command === 'data') return commandData(args);
    if (command === 'triage') return commandTriage(args);
    if (command === 'repair') return commandRepair(args);
    if (command === 'doctor') return commandDoctor();

    console.error(`Unknown command: ${command}\n`);
    console.log(USAGE);
    process.exitCode = 1;
}

main().catch((error) => {
    console.error(`Assistant error: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
});
