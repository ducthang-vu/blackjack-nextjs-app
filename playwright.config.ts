import { defineConfig, devices } from '@playwright/test'

const PORT = 3100

/**
 * End-to-end tests against the production build (`npm run build` first).
 * Every test runs on a desktop and a phone viewport.
 */
export default defineConfig({
    testDir: 'e2e',
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: 0,
    workers: process.env.CI ? 2 : undefined,
    reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
    use: {
        baseURL: `http://localhost:${PORT}`,
        // Traces are costly to record for every test; run with --trace on to debug a failure.
        trace: 'off',
        screenshot: 'only-on-failure',
    },
    webServer: {
        command: `npx next start -p ${PORT}`,
        url: `http://localhost:${PORT}`,
        reuseExistingServer: !process.env.CI,
        timeout: 60_000,
    },
    projects: [
        { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 900 } } },
        { name: 'phone', use: { ...devices['iPhone 13'], browserName: 'chromium' } },
    ],
})
