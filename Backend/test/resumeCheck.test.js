// Documents that are not resumes, but share words with them, must be refused.
// Short and anonymised resumes must still be accepted.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import PDFDocument from 'pdfkit';
import { buildPortfolio } from '../src/services/pipeline.js';
import { config, quiet } from './helpers.js';

/** Draw a title, then lines. A line starting with "#" is a heading. */
function draw([title, ...lines]) {
  const doc = new PDFDocument({ size: 'A4', margin: 50 });
  const chunks = [];
  const done = new Promise((resolve) => doc.on('end', () => resolve(Buffer.concat(chunks))));
  doc.on('data', (chunk) => chunks.push(chunk));
  doc.font('Helvetica-Bold').fontSize(20).text(title);
  for (const line of lines) {
    const heading = line.startsWith('# ');
    doc.font(heading ? 'Helvetica-Bold' : 'Helvetica').fontSize(heading ? 13 : 10);
    doc.text(line.replace(/^# /, ''));
  }
  doc.end();
  return done;
}

const build = async (lines) => buildPortfolio(await draw(lines), { config, logger: quiet });

const OTHER_DOCUMENTS = {
  'job advert': [
    'Backend Developer', 'Contoso Ltd, Pune, India', 'hr@contoso.example.com',
    '# About the role', 'We are looking for a developer to join our team. You will build APIs.',
    '# Responsibilities', '• Design services that your team can run',
    '# Skills', 'Node.js, SQL, Docker',
    '# Qualifications', "Bachelor's degree in Computer Science",
    '# Experience', '3+ years with web services',
    '# How to apply', 'Send your resume to hr@contoso.example.com',
  ],
  assignment: [
    'Resume Builder', 'Campus Assessment', '# Problem Statement', 'Build an application.',
    '# Education', 'Show the education of the user', '# Skills', 'Show technical skills',
    '# Projects', 'Show the projects', '# Submission', 'Candidates should submit a link before 2026.',
  ],
  'research paper': [
    'Learning to Sort Documents', 'Asha Rao, Example University', 'asha@example.edu',
    '# Abstract', 'We study how documents are sorted.', '# Introduction', 'Sorting is an old task.',
    '# Methodology', 'We trained a model in 2024.', '# Conclusion', 'It works.', '# References', '[1] A paper, 2020.',
  ],
  invoice: [
    'Contoso Stores', 'billing@contoso.example.com', '+91 00000 00000', '# Invoice', 'Invoice no. 1042, 12 Mar 2026',
    '# Bill to', 'Asha Rao', 'Keyboard 1 2,000', 'Total 2,000',
  ],
  'cover letter': [
    'Asha Rao', 'asha@example.com | +91 00000 00000', 'Dear hiring manager,',
    'I would like to apply for the developer position at your company. I enjoy building web applications.',
    'Yours sincerely,', 'Asha Rao',
  ],
  syllabus: [
    'Web Engineering', 'Example University, 2026', 'teacher@example.edu', '# Course objectives', 'Learn the web.',
    '# Skills', 'HTML, CSS', '# Projects', 'One group project', '# Evaluation criteria', 'You submit your work in week ten.',
  ],
  'bank statement': ['Example Bank', 'Account of Asha Rao', '+91 00000 00000', '01/03/2026 Opening balance 500', '02/03/2026 Groceries 120'],
  story: ['The Quiet River', 'Once there was a river that ran past the old school.', 'Nobody knew where it went.'],
};

const RESUMES = {
  'no contact details': [
    'Asha Rao', '# Education', 'Example University', 'B.Tech Computer Science, 2022 - 2026', '# Skills', 'Python, SQL',
  ],
  'projects and skills only': [
    'Asha Rao', 'asha@example.com', '# Projects', 'ParkEasy', '• Built a parking map', '# Skills', 'React, Node.js',
  ],
  'work only': [
    'Asha Rao', '+91 00000 00000', '# Experience', 'Data Analyst, Contoso', 'Jan 2024 - Present', '• Wrote weekly reports',
  ],
  'recruiter who writes about candidates and requirements': [
    'Asha Rao', 'asha@example.com', '# Experience', 'Recruiter, Contoso', 'Jan 2024 - Present',
    '• Candidates are screened within two days', '• Wrote job requirements for 20 teams', 'Responsibilities:',
    '• Ran a "know your team" day', '# Education', 'Example University', 'B.A. English, 2020', '# Skills', 'Interviewing, Excel',
  ],
};

describe('resume check', () => {
  for (const [name, lines] of Object.entries(OTHER_DOCUMENTS)) {
    it(`refuses: ${name}`, () => assert.rejects(build(lines), { code: 'NOT_A_RESUME' }));
  }
  for (const [name, lines] of Object.entries(RESUMES)) {
    it(`accepts: ${name}`, async () => assert.equal((await build(lines)).profile.name, 'Asha Rao'));
  }
});
