# Foliate: resume to portfolio

Upload a PDF resume and get a finished, responsive portfolio website. There is nothing to type.

![The upload screen](docs/screenshots/upload.png)

## Run it

You need [Docker](https://docs.docker.com/get-docker/). No API key is required.

```bash
docker compose up --build
```

Open **http://localhost:8080** and choose **Try a sample resume**, or upload one from [samples/](samples/).

If port 8080 is busy, set `WEB_PORT=9090` in a `.env` file.

## What it does

- Reads PDF resumes, including two-column layouts and links hidden behind words such as "GitHub".
- Organises them into About, Experience, Projects, Skills, Education, Certifications, Achievements, Activities and Contact.
- **Leaves out anything it cannot find.** Missing sections do not appear, and nothing is invented.
- Produces one self-contained HTML file to preview at desktop and mobile widths, open in a tab, or download.
- Explains what went wrong with scanned, password-protected, damaged, oversized and non-resume files.

| Generated portfolio | On a phone |
|---|---|
| <img src="docs/screenshots/portfolio-desktop.png" width="560" alt="Generated portfolio on desktop"> | <img src="docs/screenshots/portfolio-mobile.png" width="200" alt="Generated portfolio on mobile"> |

<details>
<summary>More screenshots</summary>

![Result screen](docs/screenshots/result-desktop.png)
![Mobile preview](docs/screenshots/result-mobile.png)
![Processing](docs/screenshots/processing.png)
![Error message](docs/screenshots/error.png)

</details>

## How it works

```
Browser (React) -> nginx -> POST /api/portfolios (Express)
                              1. read     check the file, extract text and links
                              2. parse    Gemini, or the rule-based parser
                              3. ground   drop anything that is not in the PDF
                              4. render   profile -> one HTML page
```

**Two parsers.** With a Gemini key, the LLM organises the resume. Without one, or if Gemini fails, times out or runs out of quota, a rule-based parser uses the resume's headings, layout and dates. The app works either way.

**Grounding check.** An LLM can be told not to invent details, but not trusted to obey. Every extracted value is compared with the text and links in the PDF, and removed if it is not there. If more than 30% of the LLM's answer fails, the whole answer is discarded and the rule-based parser is used. This proves that the text came from the resume. It does not prove that it was put in the right section.

**One renderer.** The backend creates the portfolio from a template, so the preview and the download are the same file.

**Resumes are untrusted input.** Text is escaped, only `http` and `https` profile links are accepted, the page's security policy blocks scripts, and the preview runs in a sandboxed iframe.

**No database.** Files are processed in memory and not kept.

**Scaling.** The backend keeps no state, so you can run several copies and nginx spreads requests between them. Uploads are limited to 30 a minute per visitor.

```bash
docker compose up --build --scale backend=3
```

**Layouts.** Resumes mark project and job titles in many ways, so the rule-based parser adds up several clues (font, position, dates, columns, links, the next line). [layouts.test.js](Backend/test/layouts.test.js) draws the same three projects in 72 layouts and expects the same result from each.

**Is it a resume?** Section names alone prove little, because job adverts and assignments use them too. [resumeCheck.js](Backend/src/services/resumeCheck.js) scores contact details, schooling, dated work, projects and skills, and subtracts points for wording such as "you will" or "how to apply". Other documents get a clear error instead of a portfolio.

**Sections.** Open source work, publications and coding profiles appear under Achievements with their links, so a pull request shows as "PR #5081". A heading the parser does not know is recognised by its style and keeps its own title, so its text cannot end up inside the last project. [sections.test.js](Backend/test/sections.test.js) covers this.

### Known limits

- A resume with only a name, contact details and a list of skills is refused as too thin.
- Scanned resumes are rejected, because there is no text recognition (OCR).
- The rule-based parser recognises English section headings. Unusual layouts work better with a Gemini key.
- The portfolio loads its font from Google Fonts and falls back to a system font offline.

## Use Gemini (optional)

1. Create a key in [Google AI Studio](https://aistudio.google.com/apikey).
2. Copy `.env.example` to `.env` and fill in `GEMINI_API_KEY`.
3. Run `docker compose up --build` again.

| Variable | Default | Purpose |
|---|---|---|
| `GEMINI_API_KEY` | empty | Turns on the Gemini parser |
| `GEMINI_MODEL` | `gemini-3.1-flash-lite,gemini-3.5-flash-lite` | Models to try, in order. The next one is used when a model is busy or out of quota |
| `WEB_PORT` | `8080` | Port for the website (Docker only) |

With a key set, resume text is sent to Google under [its terms](https://ai.google.dev/gemini-api/terms). Without one, resumes stay on your machine. `.env` is ignored by git.

## Technology

| Part | Used |
|---|---|
| Frontend | React, Vite, Tailwind CSS |
| Backend | Node.js, Express, Zod, pdf.js, Nunjucks |
| LLM | Google Gemini with schema-constrained JSON output |
| Tests | Node test runner, Vitest, Testing Library, Playwright |
| Delivery | Docker Compose, nginx, GitHub Actions |

## Develop without Docker

You need Node.js 22.13 or newer.

```bash
cd Backend && npm install && npm run dev     # http://localhost:8000
cd Frontend && npm install && npm run dev    # http://localhost:5173, in a second terminal
```

| Command | Where | Purpose |
|---|---|---|
| `npm test` | both | Unit and API tests |
| `npm run lint` | both | ESLint |
| `npm run samples` | Backend | Recreate the sample PDFs |
| `npx playwright install chromium` | Frontend | Needed once before the browser tests |
| `npm run e2e` | Frontend | Browser tests (set `E2E_URL=http://localhost:8080` to test Docker) |
| `npm run screenshots` | Frontend | Recreate the images in this README |

CI runs lint and the unit tests, scans the git history for secrets, then builds the containers and runs the browser tests against them.

## API

`POST /api/portfolios` takes a multipart form with the PDF in `file` and returns `{ profile, html, meta }`.

```bash
curl -F "file=@samples/full.pdf" http://localhost:8080/api/portfolios
```

Errors look like `{ "error": { "code": "PDF_ENCRYPTED", "message": "..." } }`. All codes are in [Backend/src/errors.js](Backend/src/errors.js).

## Project structure

```
Backend/
  src/services/     pdfReader, geminiParser, ruleParser, headings, resumeCheck, grounding, renderer, pipeline
  src/templates/    the portfolio page
  scripts/          creates the sample resumes
  test/
Frontend/
  src/components/   one file per screen state
  src/lib/api.js    talks to the backend
  e2e/              browser tests
samples/            synthetic resumes, valid and invalid
docs/               plan, design prompts, screenshots
```

All people and companies in the samples are fictional. AI tools were used during development: Google Stitch for the design and Claude Code for the implementation.
