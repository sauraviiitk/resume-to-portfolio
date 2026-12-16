import { AppError } from '../errors.js';
import { groundProfile } from './grounding.js';
import { readPdf } from './pdfReader.js';
import { renderPortfolio } from './renderer.js';
import { parseWithRules } from './ruleParser.js';

// If this share of the LLM's answer is not in the PDF, use the rules instead.
const MAX_DROPPED_SHARE = 0.3;

const HINTS = {
  400: 'the API key or the request is not valid (400)',
  401: 'the API key is not valid (401)',
  403: 'this API key has no access to Gemini, check its project and billing in Google AI Studio (403)',
  404: 'GEMINI_MODEL does not exist (404)',
  429: 'the Gemini quota is used up (429)',
};

/** PDF bytes in, finished portfolio out. `llmParser` is optional. */
export async function buildPortfolio(buffer, { config, llmParser, logger = console }) {
  const pdf = await readPdf(buffer, config);
  const { parser, profile, dropped } = await extractProfile(pdf, llmParser, logger);
  if (!isResume(profile)) throw new AppError('NOT_A_RESUME');
  return { profile, html: renderPortfolio(profile), meta: { parser, dropped } };
}

async function extractProfile(pdf, llmParser, logger) {
  if (llmParser) {
    try {
      const result = groundProfile(await llmParser(pdf), pdf);
      const trusted = result.dropped <= result.checked * MAX_DROPPED_SHARE;
      if (trusted && isResume(result.profile)) return { parser: 'llm', ...result };
      logger.warn('LLM result rejected by the grounding check, using the rule-based parser');
    } catch (error) {
      // Do not log the message: it can contain resume text.
      const hint = HINTS[error.status] ?? error.name;
      logger.warn(`LLM parser failed: ${hint}. Using the rule-based parser`);
    }
  }
  return { parser: 'rules', ...groundProfile(parseWithRules(pdf), pdf) };
}

function isResume(profile) {
  const { name, experience, projects, skills, education } = profile;
  return Boolean(name) && [experience, projects, skills, education].some((list) => list.length);
}
