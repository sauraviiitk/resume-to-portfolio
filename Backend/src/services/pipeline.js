import { AppError } from '../errors.js';
import { groundProfile } from './grounding.js';
import { readPdf } from './pdfReader.js';
import { renderPortfolio } from './renderer.js';
import { parseWithRules } from './ruleParser.js';

// If this share of the LLM's answer is not in the PDF, use the rules instead.
const MAX_DROPPED_SHARE = 0.3;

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
      // Log the kind of failure only: messages can contain resume text.
      logger.warn(`LLM parser failed (${error.name}), using the rule-based parser`);
    }
  }
  return { parser: 'rules', ...groundProfile(parseWithRules(pdf), pdf) };
}

function isResume(profile) {
  const { name, experience, projects, skills, education } = profile;
  return Boolean(name) && [experience, projects, skills, education].some((list) => list.length);
}
