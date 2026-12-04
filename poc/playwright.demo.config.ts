import path from 'node:path';
import { defineConfig, devices } from '@playwright/test';

const ROOT = __dirname;
const BASE_URL = process.env.POC_BASE_URL ?? 'http://127.0.0.1:3100';

/**
 * Demo-only config. The tests in ./demo are intentionally brittle so the
 * locator-change / API-contract-change failure can be reproduced on demand.
 */
export default defineConfig({
    testDir: './demo',
    timeout: 20_000,
    expect: { timeout: 5_000 },
    fullyParallel: false,
    workers: 1,
    retries: 0,
    reporter: [
        ['line'],
        ['json', { outputFile: path.resolve(ROOT, 'evidence/demo-results.json') }],
    ],
    outputDir: path.resolve(ROOT, 'evidence/demo-results'),
    use: {
        baseURL: BASE_URL,
        testIdAttribute: 'data-test',
        trace: 'off',
        screenshot: 'off',
        video: 'off',
    },
    webServer: {
        command: 'node mock-app/server.mjs',
        url: `${BASE_URL}/api/health`,
        cwd: ROOT,
        reuseExistingServer: !process.env.CI,
        timeout: 20_000,
    },
    projects: [
        {
            name: 'chromium',
            use: { ...devices['Desktop Chrome'] },
        },
    ],
});
