import { DEGREE, SCHOOL } from './patterns.js';

const MIN_SCORE = 3;
const OTHER_DOCUMENT_PENALTY = 3;
const OTHER_DOCUMENT_CLUES = 3;

const PROFILE_SITES = /^(GitHub|LinkedIn|LeetCode|Codeforces|CodeChef|HackerRank|Kaggle|Behance|Dribbble)$/;

/** Wording of job adverts, assignments, papers and forms. A resume is not addressed to its reader. */
const OTHER_WORDING =
  /\b(?:you|your|yours|(?:we are|we're) (?:looking|hiring)|(?:ideal|successful) candidate|(?:candidates|applicants|students) (?:must|should|may|will|are)|how to apply|apply now|terms and conditions)\b/gi;
const OTHER_HEADING =
  /^[\d.\s]*(?:abstract|introduction|methodology|conclusions?|bibliography|table of contents|job description|about the (?:role|job|company)|(?:key )?responsibilities|(?:job )?requirements|what we offer|benefits|eligibility|evaluation criteria|submission guidelines|invoice|bill to|syllabus|course (?:objectives|outcomes))\s*:?$/i;

/**
 * Decide whether a PDF is a resume. Section names alone prove little, because
 * job adverts and assignments use them too, so real details are scored.
 */
export function isResume(profile, pdf) {
  return Boolean(profile.name) && score(profile) - penalty(pdf) >= MIN_SCORE;
}

function score({ contact, education, experience, projects, skills }) {
  const hasContact =
    contact.email || contact.phone || contact.links.some((link) => PROFILE_SITES.test(link.label));
  const isSchooling = ({ institution, degree }) =>
    SCHOOL.test(`${institution} ${degree}`) || DEGREE.test(`${institution} ${degree}`);

  let points = 0;
  if (hasContact) points += 1;
  if (skills.length) points += 1;
  if (projects.length) points += 1;
  if (experience.length) points += experience.some((job) => job.dates) ? 2 : 1;
  if (education.some((entry) => isSchooling(entry) || entry.dates || entry.score)) points += 2;
  return points;
}

function penalty({ lines, text }) {
  const wording = text.match(OTHER_WORDING)?.length ?? 0;
  const headings = lines.filter((line) => OTHER_HEADING.test(line.text.trim())).length;
  return wording + headings >= OTHER_DOCUMENT_CLUES ? OTHER_DOCUMENT_PENALTY : 0;
}
