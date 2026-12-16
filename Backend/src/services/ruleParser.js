import { profileSchema } from '../schema.js';
import { findUrls, labelFor, uniqueUrls } from './links.js';

// ---------- Patterns ----------

const HEADINGS = {
  about:
    /^(about( me)?|(professional |career |executive )?(summary|profile)|(career )?objective)$/,
  experience:
    /^((work|professional|relevant|industry) )?(experience|employment|internships?|work history)( history)?( (and|&) (internships?|training))?$|^internship experience$|^positions? of responsibility$|^leadership( experience)?$|^volunteer(ing)?( experience)?$/,
  projects:
    /^((personal|academic|key|featured|selected|major|technical|notable) )?projects?( work| experience)?$/,
  skills:
    /^((technical|core|key|professional|relevant) )?skills?( (and|&) (tools|technologies|interests|abilities))?$|^technical (and|&) professional skills$|^technologies$|^(core )?competencies$|^tech(nical)? stack$/,
  education:
    /^education(al)?( (background|qualifications?|details))?$|^academics?( (background|qualifications?|details))?$|^qualifications$/,
  certifications:
    /^((professional )?certifications?|certificates?|licenses (and|&) certifications?|courses (and|&) certifications?|certifications? (and|&) (courses|training))$/,
  achievements:
    /^((key|academic) )?(achievements?|awards?|honou?rs?|accomplishments?)( (and|&) (achievements?|awards?|honou?rs?|activities|certifications?))?$|^certifications? (and|&) (achievements?|awards?)$|^extra-?curriculars?( activities)?$|^publications?$/,
  languages: /^(spoken )?languages?$/,
  contact:
    /^(contact( (me|info|information|details))?|links|profiles|personal (details|information))$/,
  ignored:
    /^(interests?|hobbies|hobbies (and|&) interests|references?|declaration|(relevant )?coursework)$/,
};

const MONTH = '(?:jan|feb|mar|apr|may|jun|jul|aug|sept?|oct|nov|dec)[a-z]*\\.?,?';
const POINT = `(?:${MONTH}\\s+'?\\d{2,4}|\\d{1,2}/\\d{4}|(?:19|20)\\d{2})`;
const DATES = new RegExp(
  `\\(?\\b(?:${MONTH}\\s*[-–—]\\s*)?${POINT}` +
    `(?:\\s*(?:[-–—]|to)\\s*(?:${POINT}|present|current|now|ongoing|\\d{2}\\b))?(?![\\w%])\\)?`,
  'i',
);

const BULLET = /^\s*[•●▪▫◦‣∙·■□➢➤►✓*o–—-]\s+/;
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

// ---------- Entry point ----------

/** Organise a resume without an LLM, using its headings, layout and dates. */
export function parseWithRules(pdf) {
  const nameLine = findNameLine(pdf.lines);
  const { header, sections } = splitSections(pdf.lines, nameLine);
  const person = readPerson(nameLine, [...header, ...sections.contact]);

  return profileSchema.parse({
    ...person,
    about: paragraph(sections.about) || person.about,
    experience: toEntries(sections.experience).map(readExperience),
    projects: readProjects(sections.projects),
    skills: [...readSkills(sections.skills), ...readLanguages(sections.languages)],
    education: readEducation(sections.education),
    certifications: listItems(sections.certifications).map(readCertification),
    achievements: listItems(sections.achievements),
  });
}

// ---------- Sections ----------

function headingOf(line) {
  let text = line.text.replace(/[\t:_]+/g, ' ').trim();
  // "S K I L L S" -> "SKILLS"
  if (/^(\p{L} ){3,}\p{L}$/u.test(text)) text = text.replaceAll(' ', '');
  if (text.length > 45) return null;
  const key = text.toLowerCase().replace(/\s+/g, ' ');
  return Object.keys(HEADINGS).find((name) => HEADINGS[name].test(key)) ?? null;
}

function splitSections(lines, nameLine) {
  const sections = Object.fromEntries(Object.keys(HEADINGS).map((name) => [name, []]));
  const header = [];
  let current = header;
  for (const line of lines) {
    const heading = headingOf(line);
    // With a sidebar, the name comes after the sidebar's sections.
    if (line === nameLine) current = header;
    else if (heading) current = sections[heading];
    else current.push(line);
  }
  return { header, sections };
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
      !headingOf(line) &&
      !/^(resume|curriculum vitae|cv)$/i.test(text)
    );
  };
  const candidates = lines.filter((line) => line.page === 1 && looksLikeName(line));
  const largest = Math.max(...candidates.map((line) => line.size));
  return candidates.find((line) => line.size >= largest - 0.5) ?? null;
}

// ---------- Entries: a title block followed by details ----------

/**
 * Group lines into entries. A line is a detail if it has a bullet, is
 * indented, is a long sentence, or continues the sentence above it. A title
 * line that follows details starts the next entry.
 */
function toEntries(lines) {
  const margin = Math.min(...lines.map((line) => line.x));
  const width = Math.max(...lines.map((line) => line.right)) - margin;
  const entries = [];
  let entry = null;

  for (const [index, line] of lines.entries()) {
    const bulleted = BULLET.test(line.text);
    const hasDates = DATES.test(line.text);
    const hasDetails = Boolean(entry?.details.length);
    const isLong = line.text.length > 70 && !line.text.includes('\t');
    const isIndented = line.x > margin + 4;
    const beforeBullet = BULLET.test(lines[index + 1]?.text ?? '');
    const continues =
      entry?.sentenceOpen && (/^[\p{Ll}\d(]/u.test(line.text) || (!hasDates && !beforeBullet));
    const isProse = isLong && !hasDates;

    if (entry && (bulleted || isIndented || isProse || continues)) {
      addDetail(entry, line.text, bulleted);
      const fillsWidth = line.right - margin > width * 0.8;
      entry.sentenceOpen = fillsWidth && !/[.!?]$/.test(line.text);
    } else {
      const secondDates = hasDates && entry?.titles.some((title) => DATES.test(title));
      if (!entry || hasDetails || secondDates) {
        entry = { titles: [], details: [], links: [], hasBullets: false, sentenceOpen: false };
        entries.push(entry);
      }
      entry.titles.push(line.text);
    }
    entry.links.push(...line.links, ...findUrls(line.text));
  }
  return entries;
}

function addDetail(entry, text, bulleted) {
  const clean = text.replace(BULLET, '').replace(/\t/g, ' ').trim();
  const previous = entry.details.at(-1);
  const startsNew = bulleted || !previous || (!entry.hasBullets && /[.!?]$/.test(previous));
  if (startsNew) entry.details.push(clean);
  else entry.details[entry.details.length - 1] = `${previous} ${clean}`;
  entry.hasBullets ||= bulleted;
}

const trimPunctuation = (text) => text.replace(/^[\s,–—-]+|[\s,–—(-]+$/g, '').trim();

/** Split a title block into its dates and its other parts. */
function readTitles(titles) {
  let dates = '';
  const parts = titles.flatMap((title) => {
    let rest = title;
    const match = !dates && title.match(DATES);
    if (match) {
      dates = match[0].replace(/^\(|\)$/g, '').trim();
      rest = title.replace(match[0], '\t');
    }
    return rest
      .split(/[\t|•·]|\s[–—-]\s/)
      .map(trimPunctuation)
      .filter((part) => part && !LINK_WORD.test(part));
  });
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
  // Some resumes list projects as bullets, with no title lines.
  if (lines.length && BULLET.test(lines[0].text)) {
    return bulletGroups(lines).map(({ text, links }) => {
      const match = text.match(/^(.{2,60}?)(?::|\s[–—-])\s+(.*)$/);
      const [name, description] = match ? [match[1], match[2]] : [text, ''];
      return { name, bullets: description ? [description] : [], url: firstUrl(links) };
    });
  }
  return toEntries(lines).map(readProject);
}

function readProject(entry) {
  const isTech = (text) => TECH_LINE.test(text);
  const technologies = [...entry.titles.slice(1), ...entry.details]
    .filter(isTech)
    .flatMap((text) => splitList(text.replace(TECH_LINE, '')));

  const titles = entry.titles.filter((title, index) => index === 0 || !isTech(title));
  const { dates, parts } = readTitles(titles);
  const [name = '', ...others] = parts;
  const descriptions = [];
  for (const part of others.filter((text) => !findUrls(text).length)) {
    if (!technologies.length && looksLikeList(part)) technologies.push(...splitList(part));
    else descriptions.push(part);
  }
  return {
    name: name.replace(/:$/, ''),
    dates,
    bullets: [...descriptions, ...entry.details.filter((detail) => !isTech(detail))],
    technologies,
    url: firstUrl(entry.links),
  };
}

const firstUrl = (links) => uniqueUrls(links)[0] ?? '';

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
  for (const line of lines) {
    const text = line.text.replace(BULLET, '').replace(/\t/g, ' ').trim();
    const links = [...line.links, ...findUrls(line.text)];
    if (!groups.length || !hasBullets || BULLET.test(line.text)) {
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
