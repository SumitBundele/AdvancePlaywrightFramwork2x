import { readText, truncate } from './util.mjs';

const SEVERITY_ORDER = { high: 0, medium: 1, low: 2, info: 3 };
const SEVERITY_PENALTY = { high: 16, medium: 7, low: 3, info: 0 };

const LINE_RULES = [
    {
        id: 'HARD_WAIT',
        severity: 'high',
        pattern: /waitForTimeout\s*\(/,
        title: 'Hard-coded sleep',
        why: 'Fixed sleeps make the suite slower and still flaky because they do not wait for the actual application state.',
        fix: 'Replace with a web-first assertion, a page-object wait for a visible element, or page.waitForURL().',
    },
    {
        id: 'FORCE_CLICK',
        severity: 'high',
        pattern: /force:\s*true/,
        title: 'Forced interaction',
        why: 'Forcing a click hides real user-blocking problems such as overlays, disabled controls or animations.',
        fix: 'Remove force and fix the readiness condition; assert the control is visible and enabled first.',
    },
    {
        id: 'EXTERNAL_URL',
        severity: 'high',
        pattern: /https?:\/\/(?!127\.0\.0\.1|localhost)/,
        title: 'Absolute external URL',
        why: 'Hard-coded external URLs bypass the environment config and can point at unsafe or unstable environments.',
        fix: 'Use a relative path with Playwright baseURL and environment configuration.',
    },
    {
        id: 'HARDCODED_CREDENTIAL',
        severity: 'high',
        pattern: /(?:username|password|passwd|pwd)[^\n]*\.fill\(\s*['"][^'"]+['"]/i,
        title: 'Hard-coded credential in a fill call',
        why: 'Credentials embedded in tests leak into source control and cannot be rotated safely.',
        fix: 'Load synthetic demo credentials from config/environment variables and keep real secrets out of the repo.',
    },
    {
        id: 'WEAK_ASSERT_TRUTHY',
        severity: 'medium',
        pattern: /\.toBeTruthy\(\)/,
        title: 'Weak assertion (toBeTruthy)',
        why: 'toBeTruthy only proves a value exists; it does not prove the correct business outcome.',
        fix: 'Assert the specific expected value, URL, count, text or API field.',
    },
    {
        id: 'WEAK_ASSERT_DEFINED',
        severity: 'medium',
        pattern: /\.toBeDefined\(\)/,
        title: 'Weak assertion (toBeDefined)',
        why: 'toBeDefined allows empty or incorrect values to pass.',
        fix: 'Assert the exact value or contract shape instead.',
    },
    {
        id: 'TRUE_ASSERT',
        severity: 'high',
        pattern: /expect\(\s*true\s*\)\.toBe\(\s*true\s*\)/,
        title: 'Assertion that can never fail',
        why: 'This assertion is a no-op and gives false confidence.',
        fix: 'Replace with a real assertion on application state or an API response.',
    },
    {
        id: 'XPATH',
        severity: 'medium',
        pattern: /xpath=/,
        title: 'XPath locator',
        why: 'XPath is usually tied to DOM structure and breaks on layout changes.',
        fix: 'Prefer getByRole, getByLabel, getByText or a stable data-test attribute.',
    },
    {
        id: 'NTH_INDEX',
        severity: 'medium',
        pattern: /\.nth\(\s*\d+\s*\)/,
        title: 'Index-based locator',
        why: 'An index breaks when products are reordered, added or filtered.',
        fix: 'Locate by accessible name, visible text or a stable test id instead of position.',
    },
    {
        id: 'NETWORK_IDLE',
        severity: 'low',
        pattern: /waitForLoadState\(\s*['"]networkidle/,
        title: 'networkidle wait',
        why: 'networkidle is discouraged for apps with polling or analytics traffic.',
        fix: 'Wait for a specific visible element or a specific response instead.',
    },
    {
        id: 'CONSOLE_LOG',
        severity: 'low',
        pattern: /console\.(log|debug)\s*\(/,
        title: 'Console logging in test code',
        why: 'Console logs are not structured and often stay in the suite after debugging.',
        fix: 'Use the framework logger or remove the debug output.',
    },
    {
        id: 'EMPTY_CATCH',
        severity: 'high',
        pattern: /catch\s*\([^)]*\)\s*\{\s*\}/,
        title: 'Empty catch block',
        why: 'Swallowing errors hides failures and produces misleading green results.',
        fix: 'Handle the error, log it with context, or let it fail the test.',
    },
];

const SEVERITY_ICON = { high: 'HIGH', medium: 'MEDIUM', low: 'LOW', info: 'INFO' };

export function reviewSource(source, file = '<memory>') {
    const lines = String(source).split(/\r?\n/);
    const findings = [];

    for (const rule of LINE_RULES) {
        lines.forEach((line, index) => {
            if (!rule.pattern.test(line)) return;
            findings.push({
                id: rule.id,
                severity: rule.severity,
                line: index + 1,
                title: rule.title,
                why: rule.why,
                fix: rule.fix,
                evidence: truncate(line.trim(), 180),
            });
        });
    }

    const joined = String(source);
    if (/test\s*\(/.test(joined) && !/expect\s*\(/.test(joined)) {
        findings.push({
            id: 'NO_ASSERTIONS',
            severity: 'high',
            line: 0,
            title: 'No assertions in the test file',
            why: 'A test without assertions can pass even when the feature is broken.',
            fix: 'Add at least one specific assertion for the expected user or API outcome.',
            evidence: 'File contains test(...) but no expect(...).',
        });
    }

    if (/test\s*\(/.test(joined) && !/test\.step\s*\(/.test(joined)) {
        findings.push({
            id: 'NO_TEST_STEPS',
            severity: 'low',
            line: 0,
            title: 'No test.step() structure',
            why: 'Without steps, failures and reports are harder to read and triage.',
            fix: 'Wrap meaningful phases in test.step() so the HTML report shows a timeline.',
            evidence: 'File contains test(...) but no test.step(...).',
        });
    }

    const rawLocatorCount = (joined.match(/page\.locator\s*\(/g) ?? []).length;
    if (rawLocatorCount > 8) {
        findings.push({
            id: 'MANY_RAW_LOCATORS',
            severity: 'info',
            line: 0,
            title: 'Many raw page.locator calls',
            why: 'Repeated raw locators are harder to maintain and review than page-object locators.',
            fix: 'Move repeated locators into page objects or a locator map.',
            evidence: `Found ${rawLocatorCount} page.locator(...) calls.`,
        });
    }

    findings.sort((a, b) => {
        const severity = SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity];
        return severity !== 0 ? severity : a.line - b.line;
    });

    const counts = { high: 0, medium: 0, low: 0, info: 0 };
    let score = 100;
    for (const finding of findings) {
        counts[finding.severity] += 1;
        score -= SEVERITY_PENALTY[finding.severity];
    }

    findings.forEach((finding, index) => {
        finding.ref = `F-${String(index + 1).padStart(3, '0')}`;
    });

    return {
        file,
        findings,
        counts,
        score: Math.max(0, score),
        reviewedAt: new Date().toISOString(),
    };
}

export function reviewFile(file) {
    return reviewSource(readText(file), file);
}

export function renderReview(review) {
    const lines = [];
    lines.push(`# AI Code Review - ${review.file}`);
    lines.push('');
    lines.push('> AI-generated review. Treat every finding as a draft recommendation and validate it by a QA Engineer before changing code.');
    lines.push('');
    lines.push('## Summary');
    lines.push('');
    lines.push(`- Findings: **${review.findings.length}** (high: ${review.counts.high}, medium: ${review.counts.medium}, low: ${review.counts.low}, info: ${review.counts.info})`);
    lines.push(`- Maintainability score: **${review.score}/100** (rule-based heuristic, not a quality gate by itself)`);
    lines.push(`- Reviewed at: ${review.reviewedAt}`);
    lines.push('');

    if (review.findings.length === 0) {
        lines.push('No issues were detected by the deterministic rules. A human reviewer should still check business intent and assertions.');
        return `${lines.join('\n')}\n`;
    }

    lines.push('## Findings');
    lines.push('');
    for (const finding of review.findings) {
        const location = finding.line > 0 ? `line ${finding.line}` : 'file-level';
        lines.push(`### ${finding.ref} [${SEVERITY_ICON[finding.severity]}] ${finding.title} (${location})`);
        lines.push('');
        lines.push(`**Evidence:** \`${finding.evidence.replaceAll('`', "'")}\``);
        lines.push('');
        lines.push(`**Why it matters:** ${finding.why}`);
        lines.push('');
        lines.push(`**Suggested fix:** ${finding.fix}`);
        lines.push('');
    }

    lines.push('## Human validation checklist');
    lines.push('');
    lines.push('- [ ] Each finding was reproduced or confirmed by the tester.');
    lines.push('- [ ] Fixes preserve the intended business assertion.');
    lines.push('- [ ] No secrets or real customer data were introduced.');
    lines.push('- [ ] Accepted fixes are tested and reviewed before commit.');
    return `${lines.join('\n')}\n`;
}
