import { fileURLToPath } from 'node:url';
import nunjucks from 'nunjucks';

const templates = fileURLToPath(new URL('../templates', import.meta.url));
// autoescape stops text in a resume from becoming HTML.
const env = new nunjucks.Environment(new nunjucks.FileSystemLoader(templates), {
  autoescape: true,
  trimBlocks: true,
  lstripBlocks: true,
});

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
    .map(([id, title]) => ({ id, title }));

  // Short lists sit side by side. One without a partner takes the full width.
  const small = sections.filter(({ id }) => SMALL_SECTIONS.includes(id));
  small.slice(0, small.length - (small.length % 2)).forEach((section) => {
    section.half = true;
  });

  return env.render('portfolio.njk', { profile, sections });
}
