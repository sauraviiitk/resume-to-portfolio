import { getDocument, VerbosityLevel } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { AppError } from '../errors.js';

const MIN_TEXT_LENGTH = 30;
const INVISIBLE = /[\u00AD\u200B-\u200D\u2060\uFEFF]/g;

/**
 * @typedef {object} Line
 * @property {string} text   Wide gaps, such as before a right-aligned date, become a tab.
 * @property {number} x      Left edge.
 * @property {number} right  Right edge.
 * @property {number} size   Font size.
 * @property {string} font   Internal font name. Bold text has a different one.
 * @property {number} page
 * @property {string[]} links  Link targets that sit on this line.
 */

/** @returns {Promise<{ lines: Line[], text: string, links: string[] }>} */
export async function readPdf(buffer, { maxPages }) {
  // The PDF format allows a little junk before the marker.
  if (!buffer.subarray(0, 1024).includes('%PDF-')) throw new AppError('NOT_A_PDF');

  const task = getDocument({
    data: new Uint8Array(buffer),
    verbosity: VerbosityLevel.ERRORS,
    useSystemFonts: false,
  });

  try {
    const doc = await task.promise;
    if (doc.numPages > maxPages) throw new AppError('TOO_MANY_PAGES');

    const lines = [];
    const links = new Set();
    for (let number = 1; number <= doc.numPages; number += 1) {
      const page = await doc.getPage(number);
      const [content, annotations] = await Promise.all([page.getTextContent(), page.getAnnotations()]);
      const pageLinks = annotations.filter((a) => a.url).map((a) => ({ url: a.url, rect: a.rect }));
      pageLinks.forEach((link) => links.add(link.url));
      lines.push(...layoutPage(content.items, pageLinks, number));
    }

    const text = lines.map((line) => line.text).join('\n');
    if (text.replace(/\s/g, '').length < MIN_TEXT_LENGTH) throw new AppError('NO_TEXT_FOUND');
    return { lines, text, links: [...links] };
  } catch (error) {
    if (error instanceof AppError) throw error;
    if (error?.name === 'PasswordException') throw new AppError('PDF_ENCRYPTED');
    throw new AppError('UNREADABLE_PDF');
  } finally {
    await task.destroy();
  }
}

/** Turn positioned text fragments into lines in reading order. */
function layoutPage(items, links, page) {
  const segments = buildSegments(items);
  return splitColumns(segments)
    .flatMap((column) => groupRows(column))
    .map((row) => ({
      text: row.map((s) => s.text).join('\t'),
      x: row[0].x,
      right: row.at(-1).right,
      size: Math.max(...row.map((s) => s.size)),
      font: row[0].font,
      page,
      links: links.filter((link) => row.some((s) => overlaps(s, link.rect))).map((l) => l.url),
    }));
}

/** Join fragments that touch each other into segments of continuous text. */
function buildSegments(items) {
  const fragments = items
    .filter((item) => item.str?.replace(INVISIBLE, '').trim())
    .map((item) => ({
      text: item.str.replace(INVISIBLE, ''),
      font: item.fontName,
      x: item.transform[4],
      y: item.transform[5],
      right: item.transform[4] + item.width,
      size: Math.hypot(item.transform[2], item.transform[3]) || item.height,
    }));

  return groupRows(fragments).flatMap((row) => {
    const segments = [];
    for (const fragment of row) {
      const last = segments.at(-1);
      const gap = last ? fragment.x - last.right : Infinity;
      if (gap > fragment.size * 1.5) {
        segments.push({ ...fragment });
        continue;
      }
      // After a lone bullet, the font that matters is the one of its text.
      if (last.text.trim().length === 1) last.font = fragment.font;
      last.text += (gap > fragment.size * 0.12 ? ' ' : '') + fragment.text;
      last.right = Math.max(last.right, fragment.right);
      last.size = Math.max(last.size, fragment.size);
    }
    return segments.map((s) => ({ ...s, text: s.text.replace(/\s+/g, ' ').trim() }));
  });
}

/** Group boxes that share a baseline, top to bottom, each row left to right. */
function groupRows(boxes) {
  const rows = [];
  for (const box of [...boxes].sort((a, b) => b.y - a.y)) {
    const row = rows.at(-1);
    if (row && Math.abs(row[0].y - box.y) < Math.min(row[0].size, box.size) * 0.4) row.push(box);
    else rows.push([box]);
  }
  return rows.map((row) => row.sort((a, b) => a.x - b.x));
}

/**
 * Detect a two-column page: a vertical gap that almost nothing crosses, with
 * plenty of text on both sides. Right-aligned dates do not qualify because
 * they hold little text. Returns the blocks in reading order.
 */
function splitColumns(segments) {
  const length = (list) => list.reduce((sum, s) => sum + s.text.length, 0);
  const left = Math.min(...segments.map((s) => s.x));
  const right = Math.max(...segments.map((s) => s.right));
  const total = length(segments);
  let best = null;

  for (let share = 0.25; share <= 0.75; share += 0.01) {
    const cut = left + (right - left) * share;
    const before = segments.filter((s) => s.right <= cut);
    const after = segments.filter((s) => s.x >= cut);
    const crossing = segments.filter((s) => s.x < cut && s.right > cut);
    const smaller = Math.min(length(before), length(after));
    if (smaller < total * 0.2 || Math.min(before.length, after.length) < 6) continue;
    if (crossing.length > segments.length * 0.1) continue;
    if (!best || crossing.length < best.crossing.length) best = { before, after, crossing };
  }
  if (!best) return [segments];

  const top = Math.max(...[...best.before, ...best.after].map((s) => s.y));
  return [
    best.crossing.filter((s) => s.y >= top),
    best.before,
    best.after,
    best.crossing.filter((s) => s.y < top),
  ];
}

function overlaps(segment, [x1, y1, x2, y2]) {
  const middle = segment.y + segment.size * 0.3;
  return segment.x < x2 && segment.right > x1 && middle >= y1 && middle <= y2;
}
