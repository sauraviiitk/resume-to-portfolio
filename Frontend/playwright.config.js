import { defineConfig } from '@playwright/test';

// Set E2E_URL to test a running deployment, such as the Docker containers.
const deployed = process.env.E2E_URL;

export default defineConfig({
  testDir: 'e2e',
  // With a Gemini key, one upload may take up to 30 seconds.
  timeout: 90_000,
  expect: { timeout: 35_000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: deployed ?? 'http://localhost:5173',
    viewport: { width: 1440, height: 900 },
    screenshot: 'on',
  },
  webServer: deployed
    ? undefined
    : [
        { command: 'npm start', cwd: '../Backend', port: 8000, reuseExistingServer: true },
        { command: 'npm run dev', port: 5173, reuseExistingServer: true },
      ],
});
