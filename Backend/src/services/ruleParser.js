import { profileSchema } from '../schema.js';
import { sectionFor, splitSections } from './headings.js';
import { findUrls, labelFor, uniqueUrls } from './links.js';

// ---------- Patterns ----------

const MONTH = '(?:jan|feb|mar|apr|may|jun|jul|aug|sept?|oct|nov|dec)[a-z]*\\.?,?';
const POINT = `(?:${MONTH}\\s+'?\\d{2,4}|\\d{1,2}/\\d{4}|(?:19|20)\\d{2})`;
const DATES = new RegExp(
  `\\(?\\b(?:${MONTH}\\s*[-–—]\\s*)?${POINT}` +
    `(?:\\s*(?:[-–—]|to)\\s*(?:${POINT}|present|current|now|ongoing|\\d{2}\\b))?(?![\\w%])\\)?`,
  'i',
);

// Includes the private codes that Word's symbol fonts use for bullets.
const BULLET = /^\s*[•●○▪▫◦‣⁃∙·■□◆◇❖★➢➤►▶✓✔»›*∗o–—\uF0A7\uF0B7\uF0D8\uF076-]\s+/;
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;
const PHONE = /(?:\+\d{1,3}[\s-]?)?(?:\(\d{2,5}\)[\s-]?)?\d[\d\s-]{6,13}\d/;
const LOCATION = /^\p{Lu}[\p{L} .'-]+,\s*\p{Lu}[\p{L} .'-]+$/u;
const ROLE =
  /\b(intern|internship|trainee|engineer|developer|programmer|designer|analyst|scientist|manager|lead|head|architect|consultant|administrator|researcher|assistant|associate|executive|officer|coordinator|member|volunteer|president|secretary|founder|teacher|tutor|student|specialist|writer|freelancer?)\b/i;
const SCHOOL =
  /\b(university|institute|college|school|academy|vidyalaya|polytechnic|iiit|iit|nit|bits)\b/i;
const DEGREE =
  /\b(b\.? ?tech|m\.? ?tech|b\.? ?e|m\.? ?e|b\.? ?sc|m\.? ?sc|b\.? ?com|m\.? ?com|b\.? ?a|m\.? ?a|bca|mca|bba|mba|ph\.? ?d|bachelor\S*|master\S*|diploma|associate|class (?:x|xii|10|12)|(?:10|12)th|higher secondary|senior secondary|secondary|matriculation|intermediate)(?![\p{L}])/iu;
const SCORE =
  /\b(?:c?gpa|percentage|score|grade)\s*[:-]?\s*\d+(?:\.\d+)?(?:\s*\/\s*\d+(?:\.\d+)?)?\s*%?|\b\d{1,2}(?:\.\d+)?\s*\/\s*(?:10|4)(?:\.0+)?\b|\b\d{2,3}(?:\.\d+)?\s*%/i;
const TECH_LINE =
  /^(?:tech(?:nologies|nology)?(?: stack| used)?|tools(?: used)?|stack|built with)\s*[:-]\s*/i;
const LINK_WORD =
  /^(github|gitlab|linkedin|leetcode|portfolio|website|link|live( demo)?|demo|source( code)?|code|repo(sitory)?|view|email|codeforces|kaggle|codechef|hackerrank)$/i;
const TRAILING_LINK_WORDS =
  /(?:[\s|,/]+(?:github|gitlab|live(?: demo)?|demo|website|link|source(?: code)?|code)\b)+\s*$/i;

// ---------- Entry point ----------

/** Organise a resume without an LLM, using its headings, layout and dates. */
export function parseWithRules(pdf) {
  const nameLine = findNameLine(pdf.lines);
  const sections = splitSections(pdf.lines, nameLine);
  const person = readPerson(nameLine, [...sections.header, ...sections.contact]);

  return profileSchema.parse({
    ...person,
    about: paragraph(sections.about) || person.about,
    experience: toEntries(sections.experience).map(readExperience),
    projects: readProjects(sections.projects),
    skills: [...readSkills(sections.skills), ...readLanguages(sections.languages)],
    education: readEducation(sections.education),
    certifications: listItems(sections.certifications).map(readCertification),
    achievements: listItems(sections.achievements),
    activities: listItems(sections.activities),
  });
}

// ---------- Name and contact ----------

function readPerson(nameLine, lines) {
  const [name = '', ...besideName] = nameLine ? nameLine.text.split(/[\t|]/) : [];
  const parts = [...besideName, ...lines.flatMap((line) => line.text.split(/[\t|•·]/))]
    .map((part) =>
      part.replace(/^\s*(e-?mail|phone|mobile|tel|location|address)\s*[:-]\s*/i, '').trim(),
    )
    .filter(Boolean);

  const isPlain = (part) =>
    !EMAIL.test(part) && !PHONE.test(part) && !findUrls(part).length && !LINK_WORD.test(part);
  const plain = parts.filter(isPlain);
  const location = plain.find((part) => LOCATION.test(part) && !ROLE.test(part)) ?? '';
  const headline =
    plain.find((part) => part !== location && part.length <= 90 && /\p{L}{3}/u.test(part)) ?? '';

  const everything = parts.join('\n');
  const urls = [...(nameLine ? [nameLine] : []), ...lines].flatMap((line) => [
    ...line.links,
    ...findUrls(line.text),
  ]);

  return {
    name,
    headline,
    about: plain.filter((part) => part.length > 90).join(' '),
    contact: {
      email: everything.match(EMAIL)?.[0] ?? '',
      phone: everything.match(PHONE)?.[0] ?? '',
      location,
      links: uniqueUrls(urls).map((url) => ({ label: labelFor(url), url })),
    },
  };
}

/** The name is normally the largest text on the first page. */
function findNameLine(lines) {
  const looksLikeName = (line) => {
    const text = line.text.split(/[\t|]/)[0].trim();
    return (
      /^[\p{L}\p{M} .'’-]{2,60}$/u.test(text) &&
      text.split(/\s+/).length <= 6 &&
      !sectionFor(text) &&
      !/^(resume|curriculum vitae|cv)$/i.test(text)
    );
  };
  const candidates = lines.filter((line) => line.page === 1 && looksLikeName(line));
  const largest = Math.max(...candidates.map((line) => line.size));
  return candidates.find((line) => line.size >= largest - 0.5) ?? null;
}

// ---------- Entries: a title block followed by details ----------

/**
 * Group lines into entries: a title block, then its details. Resumes mark
 * titles in different ways, so several weak clues are added up instead of
 * trusting one rule.
 */
function toEntries(sectionLines, { oneTitlePerEntry = false } = {}) {
  const lines = flattenNestedBullets(sectionLines);
  if (!lines.length) return [];
  const layout = describeLayout(lines);
  const entries = [];
  let entry = null;

  lines.forEach((line, index) => {
    const previous = lines[index - 1];
    if (entry && isDetail(line, previous, lines[index + 1], entry, layout)) {
      addDetail(entry, line, previous, layout);
    } else {
      const { titles, details } = entry ?? {};
      const startsNew =
        !entry ||
        details.length > 0 ||
        (DATES.test(line.text) && titles.some((title) => DATES.test(title))) ||
        (oneTitlePerEntry && looksLikeSecondTitle(line, previous, layout));
      if (startsNew) {
        entry = { titles: [], details: [], links: [] };
        entries.push(entry);
      }
      entry.titles.push(line.text);
    }
    entry.links.push(...line.links, ...findUrls(line.text));
  });
  return entries;
}

/** What titles and details look like in this section. */
function describeLayout(lines) {
  const [first] = lines;
  const bullets = lines.filter((line) => BULLET.test(line.text));
  const details = bullets.length ? bullets : lines.slice(1);
  const lengthByFont = new Map();
  for (const { font, text } of details) {
    lengthByFont.set(font, (lengthByFont.get(font) ?? 0) + text.length);
  }
  const [detailFont] = [...lengthByFont].sort((a, b) => b[1] - a[1])[0] ?? [];
  return {
    titleX: first.x,
    titleFont: first.font,
    fontsDiffer: detailFont !== undefined && first.font !== detailFont,
    hasBullets: bullets.length > 0,
    detailRight: Math.max(...details.map((line) => line.right), 0),
  };
}

/** True if the text reached the right edge, so it probably goes on below. */
const fillsLine = (line, layout) =>
  line.text.length > 35 &&
  line.right - layout.titleX > (layout.detailRight - layout.titleX) * 0.8;

function isDetail(line, previous, next, entry, layout) {
  const { text } = line;
  if (BULLET.test(text)) return true;

  const { titleX, titleFont, fontsDiffer, hasBullets } = layout;
  const hasDates = DATES.test(text);
  const hasColumns = /\t|\s\|\s/.test(text);
  const isSentence = text.length > 70 && !hasColumns && !hasDates;
  const isIndented = line.x > titleX + 2.5;
  const hasTitleFont = fontsDiffer && line.font === titleFont;

  // Still in the title block: company, location or technologies.
  if (!entry.details.length) return !hasTitleFont && (isSentence || (isIndented && !hasBullets));

  const previousIsOpen = fillsLine(previous, layout) && !/[.!?:;]$/.test(previous.text);
  const nextIsBullet = Boolean(next && BULLET.test(next.text));
  const nextIsIndented = Boolean(next && !hasBullets && next.x > line.x + 2.5);

  let title = 0;
  if (fontsDiffer) title += hasTitleFont ? 3 : -2;
  if (hasDates) title += 2;
  if (hasColumns) title += 2;
  if (line.links.length) title += 1;
  if ((nextIsBullet || nextIsIndented) && !previousIsOpen) title += 2;
  if (Math.abs(line.x - titleX) <= 2.5) title += 1;
  if (isIndented) title -= 2;
  if (previousIsOpen) title -= 2;
  if (isSentence || /[.;]$/.test(text)) title -= 2;
  if (/^\p{Ll}/u.test(text)) title -= 4;
  return title <= 0;
}

/** Two title lines in a row, each naming its own project. */
function looksLikeSecondTitle(line, previous, { fontsDiffer, titleFont }) {
  if (TECH_LINE.test(line.text) || looksLikeList(line.text)) return false;
  if (fontsDiffer) return line.font === titleFont;
  const namesProject = /\s[–—|-]\s/;
  return namesProject.test(line.text) && namesProject.test(previous.text);
}

function addDetail(entry, line, previous, layout) {
  const text = line.text.replace(BULLET, '').replace(/\t/g, ' ').trim();
  const isWrapped =
    entry.details.length > 0 &&
    !BULLET.test(line.text) &&
    (layout.hasBullets ||
      /^\p{Ll}/u.test(text) ||
      (fillsLine(previous, layout) && !/[.!?]$/.test(previous.text)));
  if (isWrapped) entry.details.push(`${entry.details.pop()} ${text}`);
  else entry.details.push(text);
}

/**
 * Some resumes put a bullet on the titles and a different or deeper bullet on
 * the details. Remove the outer bullets, so both styles look the same.
 */
function flattenNestedBullets(lines) {
  const glyph = (line) => line.text.match(BULLET)?.[0].trim();
  const [first] = lines;
  if (!first || !glyph(first)) return lines;
  const isInner = (line) =>
    glyph(line) && (glyph(line) !== glyph(first) || line.x > first.x + 6);
  if (!lines.some(isInner)) return lines;
  return lines.map((line) =>
    glyph(line) && !isInner(line) ? { ...line, text: line.text.replace(BULLET, '') } : line,
  );
}

const trimPunctuation = (text) => text.replace(/^[\s,–—-]+|[\s,–—(-]+$/g, '').trim();

/** Take the dates out of a title block. Their place becomes a column break. */
function takeDates(titles) {
  let dates = '';
  const rest = titles.map((title) => {
    const match = !dates && title.match(DATES);
    if (!match) return title;
    dates = match[0].replace(/^\(|\)$/g, '').trim();
    return title.replace(match[0], '\t');
  });
  return { dates, titles: rest };
}

/** Split a title block into its dates and its other parts. */
function readTitles(block) {
  const { dates, titles } = takeDates(block);
  const parts = titles
    .flatMap((title) => title.split(/[\t|•·]|\s[–—-]\s/))
    .map(trimPunctuation)
    .filter((part) => part && !LINK_WORD.test(part));
  return { dates, parts };
}

// ---------- Experience ----------

function readExperience(entry) {
  const { dates, parts: titleParts } = readTitles(entry.titles);
  const parts =
    titleParts.length === 1 ? titleParts[0].split(/,\s+|\s+at\s+|\s+@\s+/) : titleParts;

  const isPlace = (part, index) =>
    index > 0 && (LOCATION.test(part) || /^(remote|hybrid)$/i.test(part));
  const location = parts.length > 2 ? (parts.find(isPlace) ?? '') : '';
  const names = parts.filter((part) => part !== location);
  const role = names.find((part) => ROLE.test(part)) ?? names[0] ?? '';
  const company = names.find((part) => part !== role) ?? '';
  return { role, company, location, dates, bullets: entry.details };
}

// ---------- Projects ----------

function readProjects(lines) {
  const isPlainList =
    lines.length > 0 &&
    BULLET.test(lines[0].text) &&
    flattenNestedBullets(lines) === lines;
  if (isPlainList) {
    // Every project is one bullet: "Chat App: real-time messaging".
    return bulletGroups(lines).map(({ text, links }) => {
      const [name, description] = splitName(text);
      return { name, bullets: description ? [description] : [], links: projectLinks(links) };
    });
  }
  return toEntries(lines, { oneTitlePerEntry: true }).map(readProject);
}

/** "ParkEasy – Smart Parking | React, Redis   GitHub" -> name, tagline, technologies. */
function readProject(entry) {
  const { dates, titles } = takeDates(entry.titles);
  const [head = '', ...columns] = titles
    .flatMap((title) => title.replace(TRAILING_LINK_WORDS, '').split(/[\t|•·]/))
    .map(trimPunctuation)
    .filter((part) => part && !LINK_WORD.test(part) && !isUrl(part));

  const [name, ...taglines] = splitName(head);
  const technologies = [];
  const bullets = [];
  for (const text of [...columns, ...entry.details]) {
    const isColumn = columns.includes(text);
    if (TECH_LINE.test(text)) technologies.push(...splitList(text.replace(TECH_LINE, '')));
    else if (isColumn && !technologies.length && (looksLikeList(text) || isShort(text))) {
      technologies.push(...splitList(text));
    } else if (isColumn && !taglines[0] && text.length <= 80) taglines[0] = text;
    else bullets.push(text);
  }
  return { name, tagline: taglines[0] ?? '', dates, bullets, technologies, links: projectLinks(entry.links) };
}

/** Split "Name – description" or "Name: description". */
function splitName(text) {
  const match = text.match(/^(.{2,60}?)(?::|\s[–—-])\s+(.+)$/);
  return match ? [match[1].trim(), match[2].trim()] : [text.replace(/:$/, ''), ''];
}

const projectLinks = (links) => uniqueUrls(links).map((url) => ({ label: labelFor(url), url }));

const isUrl = (text) => /^\S+$/.test(text) && findUrls(text).length > 0;
const isShort = (text) => text.split(/\s+/).length <= 2;

/** Short comma-separated items, such as "React, Node.js, Redis". */
function looksLikeList(text) {
  const items = splitList(text);
  return (
    items.length > 1 && items.every((item) => item.split(/\s+/).length <= 3) && !text.endsWith('.')
  );
}

// ---------- Skills ----------

function readSkills(lines) {
  const groups = [];
  for (const line of lines) {
    const text = line.text.replace(BULLET, '').replace(/\t/g, ', ').trim();
    const match = text.match(/^([^:,]{2,45})\s*:,?\s*(.*)$/);
    const last = groups.at(-1);
    if (match) groups.push({ group: match[1].trim(), text: match[2] });
    else if (last) last.text += last.group ? ` ${text}` : `, ${text}`;
    else groups.push({ group: '', text });
  }
  return groups.map(({ group, text }) => ({ group, items: splitList(text) }));
}

function readLanguages(lines) {
  const items = readSkills(lines).flatMap((group) => group.items);
  return items.length ? [{ group: 'Languages', items }] : [];
}

/** Split on separators, but not inside brackets: "AWS (EC2, S3)" is one item. */
function splitList(text) {
  return text
    .split(/[,;|•·](?![^()]*\))/)
    .map((item) => item.trim().replace(/\.$/, ''))
    .filter(Boolean);
}

// ---------- Education ----------

function readEducation(lines) {
  const entries = [];
  let current = null;
  for (const line of lines) {
    const text = line.text.replace(BULLET, '');
    const score = text.match(SCORE)?.[0] ?? '';
    const { dates, parts } = readTitles([score ? text.replace(score, '\t') : text]);
    const found = { institution: '', degree: '', dates, score };
    for (const part of parts.flatMap(splitSchoolFromDegree)) {
      const field = SCHOOL.test(part) ? 'institution' : DEGREE.test(part) ? 'degree' : null;
      if (field) found[field] ||= part;
    }

    const isNew =
      (found.institution && current?.institution) || (found.degree && current?.degree);
    if (!current || isNew) {
      if (!found.institution && !found.degree) continue;
      current = { institution: '', degree: '', dates: '', score: '' };
      entries.push(current);
    }
    for (const field of Object.keys(current)) current[field] ||= found[field];
  }
  return entries;
}

/** "B.Tech, Computer Science, Example Institute" -> degree and school. */
function splitSchoolFromDegree(part) {
  const pieces = part.split(/,\s+/);
  const school = pieces.findIndex((piece) => SCHOOL.test(piece));
  const degree = pieces.findIndex((piece) => DEGREE.test(piece));
  if (school === -1 || degree === -1 || school === degree) return [part];
  const cut = Math.max(school, degree);
  return [pieces.slice(0, cut).join(', '), pieces.slice(cut).join(', ')];
}

// ---------- Lists ----------

function paragraph(lines) {
  return lines
    .map((line) => line.text.replace(BULLET, '').replace(/\t/g, ' '))
    .join(' ')
    .trim();
}

/** Join wrapped lines back onto the bullet they belong to. */
function bulletGroups(lines) {
  const groups = [];
  const hasBullets = lines.some((line) => BULLET.test(line.text));
  const widest = Math.max(...lines.map((line) => line.right - line.x));
  let previousIsFull = false;
  for (const line of lines) {
    const text = line.text.replace(BULLET, '').replace(/\t/g, ' ').trim();
    const continues = previousIsFull || /^[\p{Ll}\d(]/u.test(text);
    previousIsFull = line.right - line.x > widest * 0.8;
    const links = [...line.links, ...findUrls(line.text)];
    if (!groups.length || !hasBullets || BULLET.test(line.text) || !continues) {
      groups.push({ text, links });
    } else {
      groups.at(-1).text += ` ${text}`;
      groups.at(-1).links.push(...links);
    }
  }
  return groups;
}

const listItems = (lines) => bulletGroups(lines).map(({ text }) => text);

function readCertification(text) {
  const date = text.match(DATES)?.[0] ?? '';
  const [name = '', issuer = ''] = text
    .replace(date, '')
    .split(/\s[–—|-]\s|,\s+|\s+by\s+/)
    .map(trimPunctuation)
    .filter(Boolean);
  return { name, issuer, date: date.replace(/^\(|\)$/g, '') };
}
