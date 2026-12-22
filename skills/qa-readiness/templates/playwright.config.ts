// qa-template-version: 3 (own port and report file per run)
import { defineConfig, devices } from '@playwright/test';

// Desktop runs in installed Google Chrome when available (PW_CHANNEL=chrome, set by qa-browser.mjs):
// open-source Chromium builds may lack H.264, which an external video hero needs. The procedural hero needs WebGL:
// the launch args below let headless Chrome fall back to software GL (SwiftShader) when no GPU is present,
// so the scene still draws. Software GL is slow, which is why the tests disable the scene's performance guard.
// QA_PORT: qa-browser.mjs passes a free one. An existing server is never reused: it could be serving another site.
const port = Number(process.env.QA_PORT ?? 4173);
const channel = process.env.PW_CHANNEL || undefined;
const launchOptions = { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] };

export default defineConfig({
  testDir: './tests',
  timeout: 180_000,
  workers: 1,
  retries: 0,
  reporter: [['list'], ['json', { outputFile: process.env.QA_REPORT ?? '.portfolio/qa/playwright.json' }]],
  use: { baseURL: `http://localhost:${port}`, trace: 'off', launchOptions },
  webServer: { command: `npx serve out -l ${port} --no-clipboard`, url: `http://localhost:${port}`, reuseExistingServer: false, timeout: 60_000 },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, channel, launchOptions } },
    { name: 'mobile', use: { ...devices['Pixel 7'], launchOptions } },
  ],
});
