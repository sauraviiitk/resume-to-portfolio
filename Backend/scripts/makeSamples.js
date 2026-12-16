// Generates the synthetic resumes in /samples. Every person here is fictional.
import { createWriteStream, mkdirSync } from 'node:fs';
import { finished } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import PDFDocument from 'pdfkit';

const out = fileURLToPath(new URL('../../samples/', import.meta.url));
mkdirSync(out, { recursive: true });

async function save(name, draw, options = {}) {
  const doc = new PDFDocument({ size: 'A4', margin: 50, info: { Title: name }, ...options });
  const file = createWriteStream(`${out}${name}.pdf`);
  doc.pipe(file);
  draw(doc);
  doc.end();
  await finished(file);
  console.log(`samples/${name}.pdf`);
}

const line = (doc, text, options) => doc.font('Helvetica').fontSize(10).text(text, options);
const bullet = (doc, text) => line(doc, `•  ${text}`);
const heading = (doc, text) =>
  doc.moveDown(0.8).font('Helvetica-Bold').fontSize(12).text(text.toUpperCase()).moveDown(0.2);

function titleRow(doc, left, right) {
  const y = doc.y;
  doc.font('Helvetica-Bold').fontSize(10.5).text(left, 50, y);
  doc.font('Helvetica').text(right, 50, y, { align: 'right' });
}

// 1. Every section, with links hidden behind words.
await save('full', (doc) => {
  doc.font('Helvetica-Bold').fontSize(24).text('Meera Iyer');
  line(doc, 'Full Stack Developer');
  line(doc, 'Jaipur, India  |  meera.iyer@example.com  |  +91 00000 00000');
  line(doc, 'GitHub', { link: 'https://github.com/example-meera' });
  line(doc, 'LinkedIn', { link: 'https://www.linkedin.com/in/example-meera' });

  heading(doc, 'Summary');
  line(
    doc,
    'Final-year computer science student who builds web applications end to end. Most interested in developer tools and data-heavy interfaces.',
  );

  heading(doc, 'Education');
  titleRow(doc, 'Example Institute of Technology', '2023 – 2027');
  line(doc, 'B.Tech, Computer Science  |  CGPA: 8.7/10');
  titleRow(doc, 'Sample Public School', '2023');
  line(doc, 'Class XII  |  94.2%');

  heading(doc, 'Work Experience');
  titleRow(doc, 'Software Engineering Intern', 'May 2026 – Jul 2026');
  line(doc, 'Northwind Labs  |  Bengaluru, India');
  bullet(
    doc,
    'Built an internal reporting dashboard in React and Express, used every week by the operations team to review open orders.',
  );
  bullet(doc, 'Reduced report load time from 9 seconds to 2 by adding query caching.');
  doc.moveDown(0.4);
  titleRow(doc, 'Web Developer', 'Aug 2024 – Apr 2026');
  line(doc, 'Campus Coding Club');
  bullet(doc, 'Maintained the event registration site used by 600 students.');

  heading(doc, 'Projects');
  titleRow(doc, 'Transit Pulse  |  React, Node.js, Redis', 'Jan 2026');
  bullet(doc, 'Live bus arrival tracker that merges three public data feeds.');
  bullet(doc, 'Cached feed responses to keep updates under one second.');
  doc.moveDown(0.4);
  doc
    .font('Helvetica-Bold')
    .fontSize(10.5)
    .text('Ledgerly', { link: 'https://github.com/example-meera/ledgerly' });
  line(doc, 'Tech Stack: Python, PostgreSQL');
  bullet(doc, 'Shared expense tracker with automatic settlement suggestions.');

  heading(doc, 'Technical Skills');
  line(doc, 'Languages: Python, JavaScript, Java, C++, SQL');
  line(doc, 'Frameworks: React, Express, Node.js');
  line(doc, 'Tools: Docker, Git, PostgreSQL, Redis, AWS (EC2, S3)');

  heading(doc, 'Certifications');
  bullet(doc, 'AWS Certified Cloud Practitioner, Amazon Web Services, 2025');

  heading(doc, 'Achievements');
  bullet(doc, 'Winner, State Hackathon 2025');
  bullet(doc, 'Solved 400+ problems on competitive programming platforms');

  heading(doc, 'Extra-Curricular Activities');
  bullet(doc, 'Organised a weekend coding camp for first-year students');
});

// 2. Very little information: most sections must not appear.
await save('sparse', (doc) => {
  doc.font('Helvetica-Bold').fontSize(22).text('Daniel Okafor-Wellington');
  line(doc, 'daniel@example.com');
  heading(doc, 'Education');
  line(doc, 'B.Sc. Mathematics, Example University, 2026');
  heading(doc, 'Skills');
  line(doc, 'Python, Excel, Statistics');
});

// 3. A sidebar layout, which breaks parsers that read straight across.
await save('two-column', (doc) => {
  const column = (x, width, y, blocks) => {
    doc.x = x;
    doc.y = y;
    for (const [title, ...rows] of blocks) {
      doc.moveDown(0.8).font('Helvetica-Bold').fontSize(12).text(title, { width }).moveDown(0.2);
      for (const row of rows) line(doc, row, { width });
    }
  };
  doc.font('Helvetica-Bold').fontSize(26).text('Arjun Mehta', 220, 50);
  doc.font('Helvetica').fontSize(12).text('Data Analyst', 220, 82);
  column(50, 140, 50, [
    ['Contact', 'arjun.mehta@example.com', '+91 11111 11111', 'Pune, India', 'github.com/example-arjun'],
    ['Skills', 'SQL', 'Python', 'Power BI', 'Excel', 'Tableau'],
    ['Languages', 'English', 'Hindi', 'Marathi'],
  ]);
  column(220, 325, 105, [
    ['Profile', 'Analyst who turns messy operational data into reports that people read and act on.'],
    [
      'Experience',
      'Data Analyst, Contoso Retail | 2024 – Present',
      '•  Automated the weekly sales report, which saved the team four hours a week.',
      '•  Designed stock dashboards for 12 stores.',
      'Analyst Intern, Fabrikam | Jan 2024 – Jun 2024',
      '•  Cleaned and merged survey data from three regions.',
    ],
    ['Projects', 'Rainfall Explorer', '•  Interactive map of 30 years of rainfall records.'],
    ['Education', 'B.Sc. Statistics, Example College, 2021 – 2024'],
  ]);
});

// 4. Long project titles, pull requests with links, and a heading nobody expects.
await save('open-source', (doc) => {
  const github = 'https://github.com/example-ravi';
  const contribution = (text, link) => {
    bullet(doc, text);
    const y = doc.y - 12;
    doc.link(50, y, doc.widthOfString(`•  ${text}`), 12, link);
  };
  doc.font('Helvetica-Bold').fontSize(24).text('Ravi Nair');
  line(doc, 'Backend Developer');
  line(doc, 'Kochi, India  |  ravi.nair@example.com  |  +91 22222 22222');

  heading(doc, 'Education');
  titleRow(doc, 'Example University', '2023 – 2027');
  line(doc, 'B.Tech, Computer Science  |  CGPA: 8.4/10');

  heading(doc, 'Projects');
  for (const [name, stack, text] of [
    ['ParkEasy – Smart Parking Finder', 'React.js, Node.js, Redis', 'Shows free spaces for 40 sample car parks on a live map.'],
    ['Pantry+ – Recipe Planner', 'React Native, Expo', 'Plans a week of meals from the food already at home.'],
    ['Tidewatch – Harbour Alerts', 'Python, Flask, PostgreSQL', 'Sends an alert before a high tide at 12 harbours.'],
  ]) {
    doc.font('Helvetica-Bold').fontSize(10.5).text(`${name} | ${stack}`);
    bullet(doc, text);
    doc.moveDown(0.4);
  }

  heading(doc, 'Open Source Contributions');
  contribution('Contoso CLI (PR #1204, merged): moved the build to TypeScript.', `${github}/contoso-cli/pull/1204`);
  contribution('Fabrikam Charts (PR #87): added 18 unit tests.', `${github}/fabrikam-charts/pull/87`);

  heading(doc, 'Community Impact');
  bullet(doc, 'Taught 40 school students to write their first program');

  heading(doc, 'Skills');
  line(doc, 'Languages: Go, JavaScript, Python');
});

// 5 to 7. Files that must produce a clear error.
await save('invalid-scanned', (doc) => doc.rect(50, 50, 495, 700).fill('#dddddd'));
await save('invalid-encrypted', (doc) => line(doc, 'Locked resume'), { userPassword: 'secret' });
await save('invalid-not-a-resume', (doc) => {
  doc.fontSize(20).text('Banana bread');
  line(doc, 'Mash three ripe bananas. Mix with flour, sugar and butter. Bake at 180 degrees.');
});
