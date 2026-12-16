import { defineConfig } from '@playwright/test';

// Set E2E_URL to test a running deployment, such as the Docker containers.
const deployed = process.env.E2E_URL;

export default defineConfig({
  testDir: 'e2e',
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
