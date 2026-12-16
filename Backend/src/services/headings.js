/** Names used for each section, without words such as "technical" or "key". */
const SECTION_NAMES = {
  about: ['about', 'about me', 'summary', 'profile', 'objective', 'career objective'],
  experience: [
    'experience',
    'employment',
    'employment history',
    'work history',
    'internship',
    'internships',
    'internship experience',
    'position of responsibility',
    'positions of responsibility',
    'leadership experience',
    'volunteer experience',
  ],
  projects: ['project', 'projects', 'project work', 'project experience'],
  skills: ['skill', 'skills', 'skill set', 'competencies', 'technologies', 'tools', 'tech stack', 'technical stack', 'abilities'],
  education: [
    'education',
    'education details',
    'educational background',
    'educational qualification',
    'educational qualifications',
    'academics',
    'academic background',
    'academic details',
    'academic qualifications',
    'qualifications',
  ],
  certifications: ['certification', 'certifications', 'certificates', 'licenses', 'courses', 'training', 'trainings'],
  achievements: [
    'achievement',
    'achievements',
    'award',
    'awards',
    'honor',
    'honors',
    'honour',
    'honours',
    'accomplishments',
    'recognition',
    'recognitions',
    'hackathons',
    'competitions',
    'publications',
  ],
  activities: [
    'activities',
    'extracurricular',
    'extracurriculars',
    'extracurricular activities',
    'cocurricular',
    'cocurriculars',
    'cocurricular activities',
    'volunteering',
    'volunteer work',
    'leadership',
    'clubs',
    'societies',
  ],
  languages: ['languages', 'language', 'spoken languages', 'languages known'],
  contact: ['contact', 'contact me', 'contact info', 'contact information', 'contact details', 'links', 'profiles', 'personal details', 'personal information'],
  ignored: ['interests', 'hobbies', 'references', 'reference', 'declaration', 'coursework'],
};

const SECTION_BY_NAME = new Map(
  Object.entries(SECTION_NAMES).flatMap(([section, names]) => names.map((name) => [name, section])),
);

/** Words that may stand before a section name without changing its meaning. */
const FILLER =
  /\b(professional|work|personal|academic|technical|scholastic|key|core|relevant|career|executive|industry|featured|selected|major|notable|other|additional|my)\b/g;

/** These are also ordinary skills or labels, so they must look like a heading too. */
const AMBIGUOUS = new Set([
  'courses', 'interests', 'language', 'languages', 'leadership', 'links', 'profiles',
  'technologies', 'tools', 'training', 'volunteering',
]);

/** Sections made of short items, where a larger line can only be a heading. */
const LIST_SECTIONS = new Set(['skills', 'languages', 'certifications', 'achievements', 'activities']);
const SIDE_SECTIONS = new Set(['certifications', 'achievements', 'activities']);

/**
 * Find the section that a heading names, or null. Combined headings work too:
 * every part of "Extracurricular & Achievements" must be a known name.
 */
export function sectionFor(text, standsOut = true) {
  let name = text.replace(/[\t:_]+/g, ' ').trim();
  // "S K I L L S" -> "SKILLS"
  if (/^(\p{L} ){3,}\p{L}$/u.test(name)) name = name.replaceAll(' ', '');
  if (!name || name.length > 60) return null;

  const parts = name
    .toLowerCase()
    .replace(/\b(extra|co)[\s-]+(?=curricular)/g, '$1')
    .split(/\s*(?:[,&/|+]|\band\b)\s*/)
    .map((part) => part.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .map((part) => (SECTION_BY_NAME.has(part) ? part : part.replace(FILLER, '').trim()))
    .filter(Boolean); // "Technical and professional skills" leaves one part.

  const sections = parts.map((part) => SECTION_BY_NAME.get(part));
  if (!sections.length || sections.some((section) => !section)) return null;
  if (!standsOut && parts.every((part) => AMBIGUOUS.has(part))) return null;
  if (sections.includes('achievements') && sections.every((s) => SIDE_SECTIONS.has(s))) {
    return 'achievements';
  }
  return sections.find((section) => section !== 'ignored') ?? 'ignored';
}

/** Sort the lines of a resume into sections. Lines before the first heading are the header. */
export function splitSections(lines, nameLine) {
  const sections = { header: [], ...Object.fromEntries(Object.keys(SECTION_NAMES).map((s) => [s, []])) };
  const bodySize = mostUsedSize(lines);
  const isLarge = (line) => line.size > bodySize + 0.8;
  const headingSizes = [];
  let current = 'header';
  let inlineHeading = false;

  lines.forEach((line, index) => {
    // With a sidebar, the name comes after the sidebar's sections.
    if (line === nameLine) {
      current = 'header';
      return;
    }

    const isCapitals = line.text === line.text.toUpperCase();
    const hasOwnFont = line.font !== lines[index + 1]?.font;
    const section = sectionFor(line.text, isCapitals || isLarge(line) || hasOwnFont);
    if (section) {
      current = section;
      inlineHeading = false;
      headingSizes.push(line.size);
      return;
    }

    // "Achievements: won a prize" written as a row of the skills section.
    const [, label, rest] = line.text.match(/^\W*([^:]{3,45}):\s*(.+)$/) ?? [];
    const labelSection = label ? sectionFor(label) : null;
    if ((current === 'skills' || inlineHeading) && SIDE_SECTIONS.has(labelSection)) {
      current = labelSection;
      inlineHeading = true;
      sections[current].push({ ...line, text: rest });
      return;
    }
    if (inlineHeading && label) {
      current = 'skills';
      inlineHeading = false;
    }

    // An unknown heading still ends a list. Otherwise its text would be added to it.
    const looksLikeHeading =
      isLarge(line) &&
      /^[\p{L} ,&/-]{3,45}$/u.test(line.text) &&
      headingSizes.some((size) => Math.abs(size - line.size) < 0.3);
    if (LIST_SECTIONS.has(current) && looksLikeHeading) {
      current = 'ignored';
      return;
    }
    sections[current].push(line);
  });
  return sections;
}

/** The font size that holds the most text. */
function mostUsedSize(lines) {
  const totals = new Map();
  for (const { size, text } of lines) {
    const key = Math.round(size * 2) / 2;
    totals.set(key, (totals.get(key) ?? 0) + text.length);
  }
  return [...totals].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0;
}
