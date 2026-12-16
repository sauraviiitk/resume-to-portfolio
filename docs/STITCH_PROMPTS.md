# Stitch prompts

## How to use

1. Create a new **web** project in [Stitch](https://stitch.withgoogle.com).
2. Send Prompt 1. Check the colours and fonts before continuing.
3. Send Prompts 2 to 5 **one at a time in the same project**, so the style carries over.
4. Use the fix-up prompts at the end if needed, changing one thing per message.
5. Rename the final screens exactly as below and delete rejected versions, so the right ones are picked up through MCP:
   `app-upload`, `app-processing`, `app-error`, `app-result`, `portfolio-desktop`, `portfolio-mobile`, `portfolio-sparse`

If time is short, `app-upload`, `app-result` and `portfolio-desktop` matter most.

---

## Prompt 1: design system and upload screen

```
Design a responsive web app called "Foliate". It turns a PDF resume into a finished portfolio website with no typing. Users are students and early-career engineers applying for jobs. The app has one job: drop in a PDF, get a website.

DESIGN SYSTEM (use on every screen in this project)
Colours:
- Background #F3F3F8, a cool pale grey
- Surface #FFFFFF
- Ink #1B1B3A, for headings and body text
- Muted text #5A5A78
- Lines #D9D9E6
- Accent #C93F0C, a burnt orange. Only for the primary button, links and focus rings
- Error #B3123B
Type: "Bricolage Grotesque" for headings, weight 700, tight line height. "Instrument Sans" for everything else, 16px minimum body size. Sentence case everywhere.
Shape: 6px corner radius on buttons and inputs, 10px on large panels. 1px lines instead of shadows. Solid colours only.
Layout: 1120px maximum width, 8px spacing grid, left-aligned text, generous empty space.
Icons: simple 1.5px line icons, used only where they help someone act.

SCREEN: app-upload (desktop, 1440px)
- Top bar: "Foliate" wordmark on the left. Nothing else.
- Two columns. Left column, 5/12 wide:
  - Heading: "Your resume, as a website."
  - Text: "Upload a PDF. We read it, organise it and build the page. Anything that isn't in your resume stays out."
- Right column, 7/12 wide: a large upload panel, the clear focus of the screen. White, dashed 1.5px line, at least 360px tall. Inside it:
  - "Drop your resume here"
  - Primary button: "Choose PDF"
  - Small text: "PDF only, up to 5 MB"
- Below the panel: a text link, "No resume handy? Try a sample"
- Below that, a short privacy line: "Your file is processed once and never stored."

Show the whole screen without scrolling. Do not add a navigation menu, login, pricing, testimonials, statistics, feature cards, stock photos, gradients, emoji or a large footer.
```

## Prompt 2: processing and error screens

```
Using the same design system and layout as app-upload, create two more desktop screens. Keep the top bar and the left column in exactly the same position. Only the right panel changes, so it feels like one panel changing state.

SCREEN: app-processing
- The panel has a solid line instead of dashed.
- File name at the top: "meera-iyer-resume.pdf", with "184 KB" in muted text.
- Heading: "Building your portfolio"
- A thin indeterminate progress bar in the accent colour. Do not show a percentage, because the real progress is unknown.
- Text: "Reading the PDF, sorting it into sections and laying out the page. This usually takes a few seconds."
- Text button: "Cancel"

SCREEN: app-error
- The same panel with an error line colour and a small warning icon.
- Heading: "We couldn't find any text in this PDF"
- Text: "It looks like a scanned image. Export your resume as a PDF from Word, Google Docs or LaTeX, then upload it again."
- Primary button: "Choose another PDF"
- The layout must also fit other messages of one to three lines.
```

## Prompt 3: result screen

```
Using the same design system, create the result screen.

SCREEN: app-result (desktop, 1440px)
- Slim toolbar across the top, 64px tall, white, with a 1px bottom line:
  - Left: "Foliate" wordmark, then "Meera Iyer" in muted text
  - Centre: a two-option switch, "Desktop" and "Mobile", with Desktop selected
  - Right: text button "Start over", secondary button "Open in new tab", primary button "Download HTML"
- Below the toolbar, the generated portfolio fills the rest of the screen inside a simple frame with a 1px line and 10px radius. The portfolio is the hero, so keep everything around it quiet.
- Do not draw browser window buttons or a laptop or phone picture around the preview.

Also create a 390px wide mobile version of this screen. The toolbar keeps the wordmark and "Download HTML". "Open in new tab" and "Start over" move to a row below. The Desktop/Mobile switch is hidden.
```

## Prompt 4: the generated portfolio

```
Now design the website that Foliate produces. This is the most important screen. It is a separate site with its own identity, not part of the app: no Foliate toolbar and no upload controls.

It is a single-page portfolio for a job seeker, read by a recruiter who has about thirty seconds. It should look typeset by a designer, with strong typography instead of decoration. Keep the same two fonts.

Colours: background #FFFFFF, ink #1B1B3A, muted #5A5A78, lines #D9D9E6, accent #C93F0C used sparingly for links and one detail in the header.

SCREEN: portfolio-desktop (1440px wide, full page)
1. Header, full width, ink #1B1B3A background with white text: name at a very large size (about 96px), headline below it, then location, email, phone, GitHub and LinkedIn in one row of plain text links.
2. Below it, a two-column layout: a narrow sticky column on the left with links to each section, and a wide content column on the right, with text lines no longer than 70 characters.
3. Sections in this order, separated by 1px lines and space, not boxes:
   - About: one paragraph, slightly larger text.
   - Experience: date range in a narrow left column, then role, company and bullet points on the right.
   - Projects: the most visual section. Large project names, a one- or two-line description, technologies as plain comma-separated text, and a link. Give the first project more space than the others.
   - Skills: grouped rows, with the group name on the left and the skills as text on the right.
   - Education: same date-column layout as Experience.
   - Certifications and achievements: a simple list with issuer and year.
   - Contact: the email address in large type as a link, with the other links below.

Use exactly this content:
Name: Meera Iyer
Headline: Full stack developer
Location: Jaipur, India. Email: meera.iyer@example.com. Phone: +91 00000 00000. Links: GitHub, LinkedIn
About: Final-year computer science student who builds web applications end to end. Most interested in developer tools and data-heavy interfaces.
Experience:
- Software engineering intern, Northwind Labs, May 2026 to Jul 2026. "Built an internal reporting dashboard in React and FastAPI." "Reduced report load time from 9 seconds to 2 by adding query caching."
- Web developer, Campus Coding Club, Aug 2024 to Apr 2026. "Maintained the event registration site used by 600 students."
Projects:
- Transit Pulse: Live bus arrival tracker that merges three public data feeds. React, Node.js, Redis
- Ledgerly: Shared expense tracker with automatic settlement suggestions. Python, PostgreSQL
- Gridlock: Multiplayer puzzle game played in the browser. TypeScript, WebSockets
Skills: Languages: Python, TypeScript, Java, SQL. Frameworks: React, FastAPI, Node.js. Tools: Docker, Git, PostgreSQL, Redis
Education: B.Tech, Computer Science, Example Institute of Technology, 2023 to 2027, CGPA 8.7
Certifications: AWS Certified Cloud Practitioner, 2025. Achievements: Winner, State Hackathon 2025

Do not add anything that is not in this content: no profile photo, project images, skill percentages, progress bars, star ratings, statistics, testimonials, contact form, blog, "hire me" button, gradients or emoji.
```

## Prompt 5: mobile and sparse versions

```
Create two variations of portfolio-desktop with the same style.

SCREEN: portfolio-mobile (390px wide, full page)
- One column. The name scales down to about 48px and never overflows.
- The sticky section links are removed.
- Dates sit above the role or degree instead of beside it.
- Contact links stack vertically, with tap targets at least 44px tall.

SCREEN: portfolio-sparse (1440px wide)
The same portfolio when the resume contains very little. Show only:
- Name: Daniel Okafor-Wellington. No headline and no location. Email: daniel@example.com
- Education: B.Sc. Mathematics, Example University, 2026
- Skills: Python, Excel, Statistics (no groups)
There are no About, Experience, Projects or Certifications sections, and no placeholder or "not provided" text. The section links list only what exists. The page must still look complete and intentional, and the long name must wrap well.
```

---

## Fix-up prompts

- **Looks generic:** `On portfolio-desktop, remove all cards, boxes and shadows. Create hierarchy only with type size, weight, alignment and 1px lines.`
- **Screens drifted apart:** select them all, then `Apply the exact colours, fonts, corner radius and top bar from app-upload to all selected screens. Do not change the content or layout.`
- **Invented content:** `Remove every word that was not in my prompt.`
- **Weak header:** `Make the name in the portfolio header much larger, so it spans most of the content width. Change nothing else.`
- **Font not available:** `Use Space Grotesk for headings and DM Sans for body text on all screens.`

## Connect Stitch to Claude Code

1. In Stitch settings, create an API key. Do not paste it into chat or commit it.
2. In PowerShell:

   ```powershell
   claude mcp add stitch --transport http https://stitch.googleapis.com/mcp --header "X-Goog-Api-Key: YOUR_KEY" -s user
   ```

   `claude` was not found on this machine's PATH. If PowerShell cannot find it either, install the Claude Code CLI first.
3. Start a new Claude Code session in this folder and run `/mcp`. Stitch should show as connected.
4. Send: `Read docs/PLAN.md. Use the Stitch MCP to fetch the screens in project "<project name>" and build step 3.`

**If MCP will not connect:** export each screen's HTML and a screenshot from Stitch into `docs/stitch/`. That is enough to build from.
