import { fileURLToPath } from 'node:url';
import nunjucks from 'nunjucks';

const templates = fileURLToPath(new URL('../templates', import.meta.url));
// autoescape stops text in a resume from becoming HTML.
const env = new nunjucks.Environment(new nunjucks.FileSystemLoader(templates), {
  autoescape: true,
  trimBlocks: true,
  lstripBlocks: true,
});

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
    ['contact', 'Contact', profile.contact.email || profile.contact.phone || profile.contact.links.length],
  ]
    .filter(([, , hasContent]) => hasContent)
    .map(([id, title]) => ({ id, title }));

  return env.render('portfolio.njk', { profile, sections });
}
