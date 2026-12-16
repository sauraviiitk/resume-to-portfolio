import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { createGeminiParser } from './services/geminiParser.js';

const config = loadConfig();
const llmParser = config.geminiApiKey ? createGeminiParser(config) : null;

const server = createApp({ config, llmParser }).listen(config.port, () => {
  console.log(`API on port ${config.port}, parser: ${llmParser ? config.geminiModels.join(', ') : 'rules'}`);
});

process.on('SIGTERM', () => server.close());
