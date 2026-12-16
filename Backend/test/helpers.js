import { readFileSync } from 'node:fs';
import { loadConfig } from '../src/config.js';
import { profileSchema } from '../src/schema.js';

export const config = loadConfig({});
export const quiet = { warn() {}, error() {} };

export const sample = (name) =>
  readFileSync(new URL(`../../samples/${name}.pdf`, import.meta.url));

export const profile = (fields) => profileSchema.parse(fields);

/** Build the lines a PDF would give, one per string, for parser tests. */
export function pdfOf(...texts) {
  const lines = texts.map((text, index) => ({
    text,
    x: 50,
    right: 50 + text.length * 5,
    size: index === 0 ? 20 : 10,
    page: 1,
    links: [],
  }));
  return { lines, text: texts.join('\n'), links: [] };
}
