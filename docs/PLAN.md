# Resume to Portfolio: requirements and implementation plan

**Deadline:** Thursday 17 December 2026, 11:59 PM, as a Git repository link through the submission form.

## 1. What will make it stand out

The brief says "keep it simple" and lists features that are not required (auth, database, multiple templates, editing). So the aim is to do the required things unusually well, not to add more of them.

| Differentiator | Why a reviewer notices | Criterion |
|---|---|---|
| **Runs with no API key.** Without a key, or when the LLM fails or hits its quota, a rule-based parser takes over | Most LLM-based submissions fail if the reviewer has no key | Functionality 30%, Execution 10% |
| **Grounding check.** Every extracted fact is compared with the PDF text, and anything not found there is dropped | Directly proves "without inventing details", instead of just asking the LLM nicely | Backend 20% |
| **A real static website.** The output is one self-contained HTML file to preview, open or download | The brief asks for a "static portfolio website", not a page inside the app | Functionality 30%, UI 25% |
| **Desktop/mobile preview toggle** on the result page | Shows responsiveness without opening dev tools | UI 25% |
| **One-command start:** `docker compose up --build` | Reviewer sees it working quickly | Execution 10% |
| **CI that tests the running product:** builds the containers, uploads a sample PDF, checks the portfolio | Goes beyond the usual lint-only pipeline | Code quality 15% |

## 2. Requirements checklist

### Functional
- [x] F1 Upload a PDF resume (drag and drop, or file picker)
- [x] F2 Extract relevant information from it
- [x] F3 Organise it into structured profile data
- [x] F4 Automatically generate and display a static portfolio website
- [x] F5 No manual data entry at any step
- [x] F6 Clean, professional, intuitive interface
- [x] F7 Portfolio works on desktop and mobile
- [x] F8 Invalid files and processing failures are handled

### Portfolio sections (each appears only if the resume has the data)
- [x] S1 Name and professional headline
- [x] S2 About Me
- [x] S3 Education
- [x] S4 Work experience and internships
- [x] S5 Technical and professional skills
- [x] S6 Projects
- [x] S7 Certifications and achievements
- [x] S8 Contact information and professional links
- [x] S9 No empty sections and no invented details

### Submission
- [x] D1 Frontend and backend source code
- [x] D2 README: setup, tech stack, API configuration, implementation approach
- [x] D3 Screenshots of the application and a generated portfolio
- [x] D4 No keys committed; `.env.example` provided
- [x] D5 Synthetic resumes only
- [ ] D6 Repository accessible to the Work2Hire team
- [ ] D7 You can explain every part and make a small change live in the interview

### Our additions
- [x] X1 Docker and Docker Compose
- [ ] X2 GitHub Actions CI
- [x] X3 Live deployment: https://foliate-portfolio.onrender.com (the brief says it is optional)

## 3. Architecture

```
Browser (React)
   |  POST /api/portfolios  (PDF)
   v
nginx  -- serves the React build, proxies /api --> Node.js + Express
                                                    1. validate   type, size, pages, password
                                                    2. extract    text + embedded hyperlinks
                                                    3. parse      Gemini, or rule-based fallback
                                                    4. ground     drop facts not in the PDF text
                                                    5. render     Nunjucks -> one HTML file
   <-- { profile, html, meta } ---------------------
Preview in a sandboxed iframe / open in new tab / download
```

### Stack

| Part | Choice | Reason to give in the interview |
|---|---|---|
| Language | JavaScript (ES modules) in both halves | One language across the project |
| Frontend | React, Vite, Tailwind | Stitch exports Tailwind-style HTML, so it converts cleanly |
| Backend | Node.js, Express, Zod | One Zod schema produces the LLM's JSON schema and validates its answer |
| PDF | pdfjs-dist | Mozilla's PDF engine; gives text positions and link targets |
| LLM | Gemini, default `gemini-3.1-flash-lite,gemini-3.5-flash-lite`, set by `GEMINI_MODEL` | Has a free tier and supports schema-constrained JSON |
| Portfolio | Nunjucks template with inline CSS | Auto-escapes resume text; output needs no JavaScript framework |
| Tests | Node's built-in test runner, Vitest, Playwright | Unit tests for logic, one browser test for the full flow |

### Decisions worth being able to defend
1. **No database.** A request is handled in memory and nothing is stored. This is simpler, and resumes are personal data.
2. **The backend renders the portfolio.** Preview and download are the same HTML, so they cannot drift apart.
3. **Links come from PDF annotations.** Resumes often show only the word "GitHub"; the URL is in the link, not the text.
4. **About Me is copied, not written.** It uses the resume's own summary. With no summary, the section is omitted.
5. **What the grounding check does and does not prove.** Every piece of text shown exists in the PDF. It does not prove the parser put it in the right section.
6. **Resume text is untrusted.** It is escaped, only `http`, `https` and `mailto` links are allowed, and the preview iframe is sandboxed.

**Privacy note for the README:** with a key set, resume text is sent to Google, whose free and paid tiers have different data-use terms. Without a key, nothing leaves the machine.

### API

`POST /api/portfolios` takes a multipart `file`. `GET /api/health` is used by Docker and CI. Errors share one shape: `{ "error": { "code", "message" } }`.

| Case | Status | Code |
|---|---|---|
| No file in the request | 400 | `NO_FILE` |
| Not a PDF (checked by content, not extension) | 415 | `NOT_A_PDF` |
| Over 5 MB | 413 | `FILE_TOO_LARGE` |
| Corrupt or empty | 422 | `UNREADABLE_PDF` |
| Password protected | 422 | `PDF_ENCRYPTED` |
| Scanned image with no text | 422 | `NO_TEXT_FOUND` |
| Over 10 pages | 422 | `TOO_MANY_PAGES` |
| Text does not look like a resume | 422 | `NOT_A_RESUME` |
| LLM timeout, quota or bad output | 200 | Uses the fallback and reports it in `meta.parser` |
| Anything unexpected | 500 | `INTERNAL_ERROR`, with no stack trace shown |

## 4. Project structure

```
Backend/
  src/
    server.js            starts the server
    app.js               Express app, upload route, error handling
    config.js            environment settings
    errors.js            error codes and messages
    schema.js            Zod schema for a profile
    services/
      pipeline.js        runs the steps in order
      pdfReader.js       validate and extract
      geminiParser.js    LLM parser
      ruleParser.js      fallback parser
      headings.js        finds the sections of a resume
      grounding.js       fact check against the PDF text
      renderer.js        profile -> HTML
    templates/portfolio.njk
  scripts/makeSamples.js generates the synthetic resumes
  test/
  Dockerfile
Frontend/
  src/
    components/        Dropzone, Processing, ErrorPanel, PortfolioPreview
    lib/api.js
    App.jsx
  e2e/
  Dockerfile  nginx.conf
samples/               synthetic resumes
docs/                  plan, Stitch prompts, screenshots
.github/workflows/ci.yml
docker-compose.yml  .env.example  README.md
```

## 5. Docker

- **Backend image:** slim Node.js, non-root user, health check on `/api/health`.
- **Frontend image:** two stages, Node to build and nginx to serve.
- **Compose:** the frontend waits for a healthy backend. Only port 8080 is published. `.env` is optional, so a fresh clone starts without any setup.

## 6. CI pipeline

Runs on every push and pull request, with no secrets, because it uses the rule-based parser.

| Job | Steps |
|---|---|
| backend | ESLint, `node --test` with coverage |
| frontend | ESLint, Vitest, production build |
| secrets | Gitleaks scan over the git history |
| e2e (after backend and frontend pass) | Build images, `docker compose up --wait`, Playwright uploads a sample and checks the portfolio at desktop and mobile widths, upload screenshots and logs |

## 7. Test resumes (all synthetic)

| File | Checks |
|---|---|
| Complete student resume | All eight sections |
| Sparse resume (name, education, skills) | Missing sections do not appear |
| Two-column resume | Reading order |
| Resume with embedded links | GitHub and LinkedIn URLs recovered |
| Scanned, encrypted, corrupt, renamed `.txt` | Each error message |

## 8. Build order

| # | Step | Who | Done when |
|---|---|---|---|
| 1 | Generate screens from [STITCH_PROMPTS.md](STITCH_PROMPTS.md), connect Stitch MCP, get a Gemini key | You | Screens approved, `/mcp` shows Stitch connected |
| 2 | Sample resumes, backend pipeline, tests (can run alongside step 1) | Claude | Every sample gives the expected result without a key |
| 3 | React app and portfolio template from the Stitch screens | Claude | Upload to download works in the browser |
| 4 | Gemini parser checked with a real key | Both | Samples pass with the key, and still pass when it is removed |
| 5 | Docker and Compose | Claude | Fresh clone starts with one command |
| 6 | CI, then push to GitHub | Both | All jobs green |
| 7 | README and screenshots | Claude | Every box in section 2 is ticked |
| 8 | Code walkthrough, practise one small change, submit | You | Form submitted |

**If time runs short, cut in this order:** live deployment, Playwright (replace with a curl check), two-column polish. Never cut the fallback parser, error handling or README.

## 9. Likely interview changes to practise

- Add a "Languages" section: `schema.js`, the two parsers, the template.
- Change the size limit: `config.js`.
- Add a dark colour scheme: CSS variables in the template.
- Swap the LLM provider: replace `geminiParser.js` only.
