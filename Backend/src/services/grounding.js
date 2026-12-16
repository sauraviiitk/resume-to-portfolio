import { findUrls, labelFor, toWebUrl, urlKey } from './links.js';

const compact = (value) => value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}+#]/gu, '');
const words = (value) => value.normalize('NFKC').toLowerCase().match(/[\p{L}\p{N}+#]+/gu) ?? [];

/**
 * Remove everything from a profile that is not in the PDF. This is what
 * enforces "no invented details", whichever parser produced the profile.
 *
 * @returns {{ profile: object, checked: number, dropped: number }}
 */
export function groundProfile(profile, pdf) {
  const source = compact(pdf.text);
  const sourceWords = new Set(words(pdf.text));
  const sourceUrls = new Set([...pdf.links, ...findUrls(pdf.text)].map(urlKey));
  const stats = { checked: 0, dropped: 0 };

  const isInPdf = (value) => {
    const key = compact(value);
    // Very short values such as "C" or "Go" would match inside other words.
    if (key.length <= 3) return words(value).every((word) => sourceWords.has(word));
    return source.includes(key);
  };

  const keep = (value, test = isInPdf) => {
    if (!value) return '';
    stats.checked += 1;
    if (compact(value) && test(value)) return value;
    stats.dropped += 1;
    return '';
  };
  const keepAll = (values) => values.map((value) => keep(value)).filter(Boolean);
  const keepUrl = (value) => {
    const url = toWebUrl(value);
    const known = (u) => sourceUrls.has(urlKey(u)) || source.includes(compact(urlKey(u)));
    return keep(url, known);
  };
  // Labels come from the address, so they cannot be invented either.
  const keepLinks = (links) =>
    links
      .map((link) => keepUrl(link.url))
      .filter(Boolean)
      .map((url) => ({ label: labelFor(url), url }));
  const keepItems = (items) =>
    items
      .map((item) => ({ text: keep(item.text), links: keepLinks(item.links) }))
      .filter((item) => item.text);
  const keepFields = (item, fields) =>
    Object.fromEntries(fields.map((field) => [field, keep(item[field])]));

  const result = {
    name: keep(profile.name),
    headline: keep(profile.headline),
    about: keep(profile.about),
    contact: {
      ...keepFields(profile.contact, ['email', 'phone', 'location']),
      links: keepLinks(profile.contact.links),
    },
    experience: profile.experience
      .map((item) => ({
        ...keepFields(item, ['role', 'company', 'location', 'dates']),
        bullets: keepAll(item.bullets),
      }))
      .filter((item) => item.role || item.company),
    projects: profile.projects
      .map((item) => ({
        ...keepFields(item, ['name', 'tagline', 'dates']),
        bullets: keepAll(item.bullets),
        technologies: keepAll(item.technologies),
        links: keepLinks(item.links),
      }))
      .filter((item) => item.name),
    skills: profile.skills
      .map((item) => ({ group: keep(item.group), items: keepAll(item.items) }))
      .filter((item) => item.items.length),
    education: profile.education
      .map((item) => keepFields(item, ['institution', 'degree', 'dates', 'score']))
      .filter((item) => item.institution || item.degree),
    certifications: profile.certifications
      .map((item) => keepFields(item, ['name', 'issuer', 'date']))
      .filter((item) => item.name),
    achievements: keepItems(profile.achievements),
    activities: keepItems(profile.activities),
    other: profile.other
      .map((section) => ({ title: keep(section.title), items: keepItems(section.items) }))
      .filter((section) => section.title && section.items.length),
  };

  return { profile: result, ...stats };
}
