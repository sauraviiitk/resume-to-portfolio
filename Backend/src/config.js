export function loadConfig(env = process.env) {
  return {
    port: Number(env.PORT) || 8000,
    maxFileBytes: 5 * 1024 * 1024,
    maxPages: 10,
    // Set in the single-container image, where there is no nginx.
    websiteDir: env.WEBSITE_DIR || '',
    websiteUploadsPerMinute: 30,
    geminiApiKey: env.GEMINI_API_KEY || '',
    // Tried in order, so a busy model does not stop the upload.
    geminiModels: (env.GEMINI_MODEL || 'gemini-3.1-flash-lite,gemini-3.5-flash-lite')
      .split(',')
      .map((model) => model.trim())
      .filter(Boolean),
    geminiTimeoutMs: 30_000,
  };
}
