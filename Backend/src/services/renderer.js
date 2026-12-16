import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import nunjucks from 'nunjucks';

const templates = fileURLToPath(new URL('../templates', import.meta.url));
// autoescape stops text in a resume from becoming HTML.
const env = new nunjucks.Environment(new nunjucks.FileSystemLoader(templates), {
  autoescape: true,
  trimBlocks: true,
  lstripBlocks: true,
});

// The font is part of the page, so a portfolio needs no network and never waits for one.
const font = readFileSync(
  fileURLToPath(
    import.meta.resolve(
      '@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2',
    ),
  ),
  'base64',
);

const SMALL_SECTIONS = ['certifications', 'achievements', 'activities'];

/** Profile in, one self-contained HTML page out. */
export function renderPortfolio(profile) {
  const sections = [
    ['about', 'About', profile.about],
    ['experience', 'Experience', profile.experience.length],
    ['projects', 'Projects', profile.projects.length],
    ['skills', 'Skills', profile.skills.length],
    ['education', 'Education', profile.education.length],
    ['certifications', 'Certifications', profile.certifications.length],
    ['achievements', 'Achievements', profile.achievements.length],
    ['activities', 'Activities', profile.activities.length],
    ['contact', 'Contact', profile.contact.email || profile.contact.phone || profile.contact.links.length],
  ]
    .filter(([, , hasContent]) => hasContent)
    .map(([id, title]) => ({ id, title, items: profile[id] }));

  // Sections under the resume's own titles go just before the contact details.
  const other = profile.other.map(({ title, items }, index) => ({
    id: `other-${index + 1}`,
    title,
    items,
    isOther: true, // Left out of the menu, which has no room for unknown titles.
  }));
  const end = sections.at(-1)?.id === 'contact' ? sections.length - 1 : sections.length;
  sections.splice(end, 0, ...other);

  // Short lists sit side by side. One without a partner takes the full width.
  const small = sections.filter(({ id, isOther }) => SMALL_SECTIONS.includes(id) || isOther);
  small.slice(0, small.length - (small.length % 2)).forEach((section) => {
    section.half = true;
  });

  const menu = sections.filter(({ isOther }) => !isOther);
  return env.render('portfolio.njk', { profile, sections, menu, font });
}
