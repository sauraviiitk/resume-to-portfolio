# Foliate: resume to portfolio

Upload a PDF resume and get a finished, responsive portfolio website. There is nothing to type.

**Live demo: https://foliate-portfolio.onrender.com** (after a quiet period, the first visit takes about a minute to load)

![The result screen, with the generated portfolio](docs/screenshots/result-desktop.png)

- **Works without an API key.** Google Gemini organises the resume if you add a key. Without one, a built-in parser does it.
- **Invents nothing.** Every extracted fact is checked against the PDF, and dropped if it is not there.
- **Gives you a real website.** The result is one HTML file to preview, open or download. It works offline.

**Contents:** [Run it](#run-it) · [Screenshots](#screenshots) · [How it works](#how-it-works) · [Edge cases](#edge-cases) · [Problems found and fixed](#problems-found-and-fixed) · [Design](#design) · [Use Gemini](#use-gemini-optional) · [Deploy](#deploy) · [Technology](#technology) · [CI pipeline](#ci-pipeline) · [Development](#development) · [API](#api) · [Known limits](#known-limits)

## Run it

You need [Docker](https://docs.docker.com/get-docker/).

```bash
git clone https://github.com/sauraviiitk/resume-to-portfolio.git
cd resume-to-portfolio
docker compose up --build
```

Open **http://localhost:8080** and choose **Try a sample resume**, or upload one of these:

| File in [samples/](samples/) | Shows |
|---|---|
| `full.pdf` | Every section, with links hidden behind words |
| `sparse.pdf` | Missing sections are left out |
| `two-column.pdf` | A sidebar layout |
| `open-source.pdf` | Long project titles, pull requests and an unusual heading |
| `invalid-*.pdf` | The error messages for scanned, locked and non-resume files |

If port 8080 is busy, set `WEB_PORT=9090` in a `.env` file.

## Screenshots

| 1. Upload | 2. Processing |
|---|---|
| ![Upload screen](docs/screenshots/upload.png) | ![Processing screen](docs/screenshots/processing.png) |
| **3. Preview at phone width** | **If the file is not a resume** |
| ![Mobile preview](docs/screenshots/result-mobile.png) | ![Error for a file that is not a resume](docs/screenshots/not-a-resume.png) |

| Generated portfolio | On a phone |
|---|---|
| <img src="docs/screenshots/portfolio-desktop.png" width="560" alt="Generated portfolio on desktop"> | <img src="docs/screenshots/portfolio-mobile.png" width="200" alt="Generated portfolio on a phone"> |

## How it works

```mermaid
flowchart LR
    A[PDF resume] --> B[Read<br/>text, positions, links]
    B --> C{Gemini key?}
    C -- yes --> D[Gemini parser]
    C -- no --> E[Rule-based parser]
    D -- fails or is busy --> E
    D --> F[Grounding check<br/>is it in the PDF?]
    E --> F
    F -- more than 30% of Gemini's facts fail --> E
    F --> G{Is it a resume?}
    G -- no --> H[Clear error]
    G -- yes --> I[One HTML page]
```

1. **Read.** pdf.js gives the text with its position, font and links. Columns are detected, so a sidebar is not mixed into the main text.
2. **Parse.** Both parsers fill the same [schema](Backend/src/schema.js). The rule-based one works from headings, fonts, positions and dates.
3. **Check the facts.** An LLM can be told not to invent details, but not trusted to obey. [grounding.js](Backend/src/services/grounding.js) compares every value with the PDF. This proves that the text came from the resume, not that it was put in the right section.
4. **Check the document.** [resumeCheck.js](Backend/src/services/resumeCheck.js) scores contact details, schooling, dated work, projects and skills.
5. **Render.** One template creates the page, so the preview and the download are the same file.

**Privacy and security.** Files are processed in memory and not kept. Text from the resume is escaped, only `http` and `https` links are accepted, the portfolio cannot run scripts, and the preview is sandboxed.

**Scaling.** The backend keeps no state, so you can run several copies and nginx spreads uploads between them:

```bash
docker compose up --build --scale backend=3
```

## Edge cases

| Situation | What happens | Tested in |
|---|---|---|
| **Files** | | |
| Scanned, locked or damaged PDF, or another file type | Each gets its own message that says what to do | [parsing](Backend/test/parsing.test.js), [api](Backend/test/api.test.js) |
| Over 5 MB or 10 pages | Refused with the limit | [parsing](Backend/test/parsing.test.js), [api](Backend/test/api.test.js) |
| Job advert, invoice, cover letter, research paper, assignment | Refused as not a resume | [resumeCheck](Backend/test/resumeCheck.test.js) |
| **Layouts** | | |
| Two columns | Read column by column | [parsing](Backend/test/parsing.test.js) |
| Project titles in bold or plain text, with or without bullets, links or full stops | The same three projects are found in 72 generated layouts | [layouts](Backend/test/layouts.test.js) |
| Bullets that wrap, or bullets inside bullets | Joined to the right item | [parsing](Backend/test/parsing.test.js) |
| **Sections** | | |
| Missing sections | Not shown, and not in the menu | [portfolio](Backend/test/portfolio.test.js) |
| "Extra-Curricular & Achievements", "S K I L L S" and similar headings | Recognised | [parsing](Backend/test/parsing.test.js) |
| Open source work | Listed under Achievements, with links named "PR #1204" | [sections](Backend/test/sections.test.js) |
| A heading the parser does not know | Recognised by its style, and kept as its own section | [sections](Backend/test/sections.test.js) |
| **Gemini** | | |
| Model busy, missing or out of quota | The next model is tried, then the rule-based parser | [geminiParser](Backend/test/geminiParser.test.js) |
| No answer within 30 seconds | The rule-based parser takes over | [geminiParser](Backend/test/geminiParser.test.js) |
| Invented or repeated facts | Removed | [portfolio](Backend/test/portfolio.test.js), [geminiParser](Backend/test/geminiParser.test.js) |
| **Use** | | |
| Server stops answering | The page stops waiting after 60 seconds | [App](Frontend/src/App.test.jsx) |
| Too many uploads | Limited to 30 a minute, with a clear message | [website](Backend/test/website.test.js); [nginx.conf](Frontend/nginx.conf) checked by hand |

## Problems found and fixed

The first version worked on the samples, but trying more resumes and files showed these problems:

| Problem | Cause | Fix |
|---|---|---|
| Achievements and activities appeared under Skills | Headings had to match a fixed list exactly | Headings are compared word by word, and Activities is its own section |
| Several projects were merged into one | Long titles such as "Name – tagline \| tech" looked like sentences | Several clues are added up: font, position, dates, links and the next line |
| A file that was not a resume still became a portfolio | One word such as "Skills" was enough | Documents are scored on real evidence |
| Open source work was added to the last project | An unknown heading did not end the section | The parser learns how each resume draws its headings |
| Uploads took 30 seconds when the Gemini quota ran out | The Gemini library retried silently | No retries. A second model is tried instead |
| The preview was sometimes blank at first | The page waited for a web font | The font is inside the HTML file |

`open-source.pdf` covers two of them. The three projects stay separate, and the pull requests have their own place:

<img src="docs/screenshots/open-source.png" width="560" alt="Portfolio with three separate projects, and pull requests under Achievements">

## Design

The screens were designed in Google Stitch, then built in React (the app) and an HTML template (the portfolio). The prompts are in [docs/STITCH_PROMPTS.md](docs/STITCH_PROMPTS.md).

| Stitch design | Built app |
|---|---|
| ![Stitch design of the upload screen](docs/design/app-upload.png) | ![Built upload screen](docs/screenshots/upload.png) |
| ![Stitch design of the result screen](docs/design/app-result.png) | ![Built result screen](docs/screenshots/result-desktop.png) |
| ![Stitch design of the error screen](docs/design/app-error.png) | ![Built error screen](docs/screenshots/error.png) |

<details>
<summary>Stitch designs of the portfolio</summary>

| Desktop | Phone | Short resume |
|---|---|---|
| <img src="docs/design/portfolio-desktop.png" width="380" alt="Stitch design of the portfolio on desktop"> | <img src="docs/design/portfolio-mobile.png" width="160" alt="Stitch design of the portfolio on a phone"> | <img src="docs/design/portfolio-sparse.png" width="300" alt="Stitch design of a portfolio with few sections"> |

</details>

## Use Gemini (optional)

Gemini copes better with unusual layouts.

1. Create a key in [Google AI Studio](https://aistudio.google.com/apikey).
2. Copy `.env.example` to `.env` and fill in `GEMINI_API_KEY`.
3. Run `docker compose up --build` again.

| Variable | Default | Purpose |
|---|---|---|
| `GEMINI_API_KEY` | empty | Turns on the Gemini parser |
| `GEMINI_MODEL` | `gemini-3.1-flash-lite,gemini-3.5-flash-lite` | Models to try, in order |
| `WEB_PORT` | `8080` | Port for the website (Docker only) |

The `meta.parser` field of the [API](#api) response says which parser was used: `llm` or `rules`. If Gemini fails, the reason is in `docker compose logs backend`.

With a key set, the resume's text is sent to Google under [its terms](https://ai.google.dev/gemini-api/terms). Without one, it stays on your machine. Git ignores `.env`, so the key is not committed.

## Deploy

The root [Dockerfile](Dockerfile) puts the website and the API in one container, so any host that runs a Dockerfile works. [render.yaml](render.yaml) sets it up on [Render](https://render.com)'s free plan:

1. Fork this repository.
2. In Render, choose **New → Blueprint** and select the repository.
3. Enter a `GEMINI_API_KEY`, or leave it empty to use the rule-based parser.

Render then deploys every push to `main` that passes CI. The public site accepts 30 uploads a minute in total, which protects the Gemini quota. On the free plan it sleeps after 15 minutes without visitors, and the next visit takes about a minute to load.

## Technology

| Part | Used |
|---|---|
| Frontend | React, Vite, Tailwind CSS |
| Backend | Node.js, Express, Zod, pdf.js, Nunjucks |
| LLM | Google Gemini, with answers limited to a JSON schema |
| Tests | Node test runner, Vitest, Testing Library, Playwright |
| Delivery | Docker Compose, nginx, GitHub Actions |

There is no database, because nothing needs to be stored.

## CI pipeline

GitHub Actions runs [ci.yml](.github/workflows/ci.yml) on every push to `main` and on every pull request.

```mermaid
flowchart LR
    P[Push or pull request] --> B[Backend]
    P --> F[Frontend]
    P --> S[Secret scan]
    B --> E[Browser tests on<br/>the Docker containers]
    F --> E
```

| Job | What it checks |
|---|---|
| **Backend** | ESLint, 174 tests with a coverage report, and known security problems in the packages |
| **Frontend** | ESLint, 8 tests and the production build |
| **Secret scan** | Gitleaks searches the full git history for API keys and passwords |
| **Browser tests** | Builds the containers with Docker Compose, then uploads real PDFs in a browser with 6 Playwright tests. Repeats them on the single container that is deployed |

The browser tests start only if the backend and frontend jobs pass. They run without a Gemini key, which proves that the app works without one.

## Development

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
| `npm run screenshots` | Frontend | Recreate the app screenshots in this README |

```
Backend/
  src/app.js        the API
  src/services/     pdfReader, geminiParser, ruleParser, headings, grounding, resumeCheck, renderer
                    pipeline.js runs them in order
  src/templates/    the portfolio page
  test/
Frontend/
  src/App.jsx       upload, processing, error and result states
  src/components/   one file per screen part
  src/lib/api.js    talks to the backend
  e2e/              browser tests
samples/            synthetic resumes, valid and invalid
docs/               plan, Stitch prompts and designs, screenshots
```

## API

`POST /api/portfolios` takes a multipart form with the PDF in `file` and returns `{ profile, html, meta }`.

```bash
curl -F "file=@samples/full.pdf" http://localhost:8080/api/portfolios
```

Errors look like `{ "error": { "code": "NOT_A_RESUME", "message": "..." } }`. All codes are in [errors.js](Backend/src/errors.js). `GET /api/health` reports whether the service is up.

## Known limits

- Scanned resumes are refused, because there is no text recognition (OCR).
- The rule-based parser knows English section headings only.
- If a resume draws an unknown heading exactly like its project titles, the rule-based parser cannot tell them apart.
- A resume with only a name, contact details and a list of skills is refused as too thin.
- The free Gemini tier has daily limits. When they are used up, the rule-based parser takes over.

---

All people and companies in the samples are fictional. AI tools were used during development: Google Stitch for the design and Claude Code for the implementation.
