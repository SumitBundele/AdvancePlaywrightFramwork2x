import { stripAnsi, truncate } from './util.mjs';

const PATTERNS = [
    {
        id: 'LOCATOR_DRIFT',
        severity: 'high',
        classification: 'Locator drift / UI change',
        regex: /waiting for locator|locator\.(?:fill|click|textContent|isVisible)|Timeout \d+ms exceeded[\s\S]{0,600}waiting for/i,
        rootCause: 'The selector used by the test no longer matches an element in the current page. The most likely cause is a UI change (renamed data-test, moved element, changed structure) or a page state that never reached the expected screen.',
        actions: [
            'Compare the failing selector with the current DOM snapshot.',
            'Prefer getByRole/getByLabel over structural CSS, XPath or data-test-only locators.',
            'Run the locator assistant: node agent/cli.mjs locators --html <snapshot> --intent <name>.',
            'Update the page object in one place, then rerun the single test.',
        ],
        rerun: 'Do not rerun until the locator is corrected; this is deterministic, not flaky.',
        confidence: 'high',
    },
    {
        id: 'STRICT_MODE',
        severity: 'high',
        classification: 'Ambiguous locator',
        regex: /strict mode violation|resolved to \d+ elements/i,
        rootCause: 'The locator resolved to more than one element after a UI or data change. Playwright correctly refuses to guess which element to use.',
        actions: [
            'Scope the locator to a specific card, row or section.',
            'Use filter({ hasText }) or getByRole with an exact accessible name.',
            'Add a uniqueness assertion in the page object if the business rule requires it.',
        ],
        rerun: 'Do not rerun until the locator is made unique.',
        confidence: 'high',
    },
    {
        id: 'API_CONTRACT',
        severity: 'high',
        classification: 'API contract drift',
        regex: /toHaveProperty|Expected path:|does not have (?:a )?property|property ['"]?title|received.*title/i,
        rootCause: 'The API response shape changed (for example title became name). The assertion encoded the old contract, or the consumer needs an adapter for the new contract.',
        actions: [
            'Confirm the new field name with the API owner and update the response schema/contract test.',
            'Use a normaliser (title ?? name) only as a temporary compatibility layer.',
            'Add a schema assertion so future field renames fail in one place.',
            'Update dependent page objects and fixtures that read the old field.',
        ],
        rerun: 'Do not rerun until the contract or adapter is updated.',
        confidence: 'high',
    },
    {
        id: 'CONNECTION_REFUSED',
        severity: 'medium',
        classification: 'Environment / app not running',
        regex: /ERR_CONNECTION_REFUSED|ECONNREFUSED|net::ERR_CONNECTION/i,
        rootCause: 'The browser or API could not reach the target application. The mock app or a dependent service is probably not running.',
        actions: [
            'Start the mock app with npm run mock (or rely on Playwright webServer).',
            'Check the health endpoint /api/health.',
            'Verify POC_BASE_URL points at the running instance.',
        ],
        rerun: 'Rerun once after the environment is confirmed healthy.',
        confidence: 'high',
    },
    {
        id: 'AUTH',
        severity: 'high',
        classification: 'Authentication / authorisation',
        regex: /\b401\b|\b403\b|Unauthorized|INVALID_CREDENTIALS|ACCOUNT_LOCKED/i,
        rootCause: 'The request or session was not authenticated, the credentials are invalid, or the account is locked.',
        actions: [
            'Confirm the test is using the intended synthetic account.',
            'Check whether the token/session fixture is created before the protected call.',
            'Do not bypass authorisation to make the test green; fix the setup or the expectation.',
        ],
        rerun: 'Do not rerun until credentials or the auth fixture are corrected.',
        confidence: 'medium',
    },
    {
        id: 'ASSERTION_MISMATCH',
        severity: 'high',
        classification: 'Assertion mismatch / possible product defect',
        regex: /expect\(received\)|Expected:|Received:|toHaveText|toContainText|toBe\(/i,
        rootCause: 'The application returned a value different from the expected business outcome. This may be a product defect, stale expected data, or an over-specific assertion.',
        actions: [
            'Compare the received value with the acceptance criteria.',
            'Check whether the test data or calculation changed.',
            'If the product is wrong, raise a defect; do not weaken the assertion just to pass.',
        ],
        rerun: 'Investigate before rerunning. Rerun only to confirm the result is reproducible.',
        confidence: 'medium',
    },
    {
        id: 'TEST_TIMEOUT',
        severity: 'medium',
        classification: 'Test timeout / slow path',
        regex: /Test timeout of \d+ms exceeded/i,
        rootCause: 'The test exceeded its overall budget, usually because an action waited on a state that never appeared or the environment is slow.',
        actions: [
            'Find the last successful step in the trace.',
            'Replace broad waits with a specific web-first assertion.',
            'Re-run once to separate a slow environment from a deterministic hang.',
        ],
        rerun: 'Rerun once. If it recurs at the same step, treat it as a product or locator issue.',
        confidence: 'medium',
    },
    {
        id: 'PAGE_CLOSED',
        severity: 'medium',
        classification: 'Lifecycle / teardown issue',
        regex: /Target page, context or browser has been closed/i,
        rootCause: 'The page or context closed before the test finished, often because of a navigation, popup handling or teardown race.',
        actions: [
            'Check for unexpected window.close(), popup handling or early context disposal.',
            'Ensure the test awaits the navigation it starts.',
            'Inspect the trace for a redirect or auth timeout.',
        ],
        rerun: 'Rerun once with the trace enabled.',
        confidence: 'medium',
    },
    {
        id: 'NETWORK_RESET',
        severity: 'medium',
        classification: 'Transient network failure',
        regex: /ECONNRESET|socket hang up|ENOTFOUND|EAI_AGAIN|net::ERR_/i,
        rootCause: 'A network call failed or was reset. This is often environmental, but can also indicate an unstable dependency.',
        actions: [
            'Check the mock app / API logs and health endpoint.',
            'Rerun once to confirm whether the failure is transient.',
            'If it recurs, capture request/response evidence and raise an environment issue.',
        ],
        rerun: 'Rerun once. Quarantine only if the same test keeps flaking.',
        confidence: 'medium',
    },
    {
        id: 'UNKNOWN',
        severity: 'medium',
        classification: 'Unclassified failure',
        regex: /.*/,
        rootCause: 'The log did not match a known failure signature. The assistant cannot make a reliable root-cause claim from the supplied evidence.',
        actions: [
            'Attach the full Playwright trace and the application/server logs.',
            'Identify the last successful test.step and the first failing action.',
            'Provide the DOM snapshot or API response for a more specific analysis.',
        ],
        rerun: 'Do not guess. Gather evidence first, then rerun once.',
        confidence: 'low',
    },
];

export function extractSelector(log) {
    const cleaned = stripAnsi(log);
    const patterns = [
        /locator\((['"`])([\s\S]*?)\1\)/,
        /waiting for (?:locator|selector) \(?(['"`])([\s\S]*?)\1\)?/,
        /getByTestId\((['"`])([\s\S]*?)\1\)/,
    ];
    for (const pattern of patterns) {
        const match = cleaned.match(pattern);
        if (match) return match[2];
    }
    return '';
}

export function extractFileLine(log) {
    const cleaned = stripAnsi(log);
    const atLine = cleaned
        .split(/\r?\n/)
        .find((line) => /^\s*at\s+.+\.(?:ts|js|mjs):\d+:\d+/.test(line));
    const match =
        atLine?.match(/([^\s()]+\.(?:ts|js|mjs)):(\d+):(\d+)/) ??
        cleaned.match(/at .+\((.+?\.(?:ts|js|mjs)):(\d+):(\d+)\)/) ??
        cleaned.match(/([^\s()]+\.(?:ts|js|mjs)):(\d+):(\d+)/);
    if (!match) return '';
    return `${match[1]}:${match[2]}:${match[3]}`;
}

export function triageLog(log) {
    const cleaned = stripAnsi(log);
    const matches = PATTERNS.filter((pattern) => pattern.regex.test(cleaned));
    const primary = matches[0] ?? PATTERNS[PATTERNS.length - 1];
    const evidence = cleaned
        .split(/\r?\n/)
        .filter((line) =>
            /error|timeout|locator|waiting for|expect|received|expected|net::|ECONN|401|403|at .+\.(ts|js|mjs):/i.test(line),
        )
        .slice(0, 30)
        .map((line) => line.trim());

    return {
        classification: primary.classification,
        severity: primary.severity,
        confidence: primary.confidence,
        rootCause: primary.rootCause,
        actions: primary.actions,
        rerun: primary.rerun,
        selector: extractSelector(cleaned),
        fileLine: extractFileLine(cleaned),
        evidence,
        matchedSignatures: matches.map((match) => match.id),
        analysedAt: new Date().toISOString(),
    };
}

export function renderTriage(result, { source = 'Playwright log', llmNote = '' } = {}) {
    const lines = [];
    lines.push('# AI Failure Analysis and Triage');
    lines.push('');
    lines.push(`> Source: ${source}`);
    lines.push(`> Analysed at: ${result.analysedAt}`);
    lines.push('');
    lines.push('## Verdict');
    lines.push('');
    lines.push(`- **Classification:** ${result.classification}`);
    lines.push(`- **Severity:** ${result.severity}`);
    lines.push(`- **Confidence:** ${result.confidence} (based on log signatures, not application telemetry)`);
    lines.push(`- **Matched signatures:** ${result.matchedSignatures.join(', ') || 'none'}`);
    if (result.selector) lines.push(`- **Failing selector:** \`${result.selector}\``);
    if (result.fileLine) lines.push(`- **Likely location:** \`${result.fileLine}\``);
    lines.push('');
    lines.push('## Likely root cause');
    lines.push('');
    lines.push(result.rootCause);
    lines.push('');
    lines.push('## Evidence from the log');
    lines.push('');
    lines.push('```text');
    lines.push(result.evidence.length ? result.evidence.map((line) => truncate(line, 260)).join('\n') : '(no matching evidence lines)');
    lines.push('```');
    lines.push('');
    lines.push('## Recommended actions');
    lines.push('');
    result.actions.forEach((action, index) => lines.push(`${index + 1}. ${action}`));
    lines.push('');
    lines.push('## Rerun decision');
    lines.push('');
    lines.push(result.rerun);
    lines.push('');
    if (llmNote) {
        lines.push('## Optional LLM enrichment');
        lines.push('');
        lines.push(llmNote);
        lines.push('');
    }
    lines.push('## Human validation');
    lines.push('');
    lines.push('- [ ] Tester reproduced the failure locally.');
    lines.push('- [ ] Root cause verified against the DOM / API response / trace.');
    lines.push('- [ ] Recommended fix reviewed before applying.');
    return `${lines.join('\n')}\n`;
}
