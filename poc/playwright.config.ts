import path from 'node:path';
import { defineConfig, devices } from '@playwright/test';

const ROOT = __dirname;
const BASE_URL = process.env.POC_BASE_URL ?? 'http://127.0.0.1:3100';

export default defineConfig({
    testDir: './tests',
    timeout: 30_000,
    expect: { timeout: 7_000 },
    fullyParallel: true,
    retries: process.env.CI ? 1 : 0,
    workers: process.env.CI ? 2 : undefined,
    reporter: [
        ['list'],
        ['html', { outputFolder: path.resolve(ROOT, 'playwright-report'), open: 'never' }],
        ['json', { outputFile: path.resolve(ROOT, 'evidence/playwright-results.json') }],
    ],
    outputDir: path.resolve(ROOT, 'test-results'),
    metadata: {
        poc: 'AI Enablement QA PoC - Option B: QA Coding Assistant',
        mockApp: 'QA Shop (local, synthetic data only)',
    },
    use: {
        baseURL: BASE_URL,
        testIdAttribute: 'data-test',
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure',
        video: 'retain-on-failure',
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
