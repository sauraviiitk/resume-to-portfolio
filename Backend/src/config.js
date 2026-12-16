export function loadConfig(env = process.env) {
  return {
    port: Number(env.PORT) || 8000,
    maxFileBytes: 5 * 1024 * 1024,
    maxPages: 10,
    geminiApiKey: env.GEMINI_API_KEY || '',
    geminiModel: env.GEMINI_MODEL || 'gemini-4-hydrogen',
    geminiTimeoutMs: 30_000,
  };
}
