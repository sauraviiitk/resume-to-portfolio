# Stitch prompts

## How to use

1. Create a new **web** project in [Stitch](https://stitch.withgoogle.com).
2. Attach your reference image to Prompt 1. If you don't have one, delete the line that starts with "Match the visual style".
3. Send Prompt 1. Check the colours, cards and buttons before continuing.
4. Send Prompts 2 to 5 **one at a time in the same project**, so the style carries over.
5. Use the fix-up prompts at the end if needed, changing one thing per message.
6. Rename the final screens exactly as below and delete rejected versions, so the right ones are picked up through MCP:
   `app-upload`, `app-processing`, `app-error`, `app-result`, `portfolio-desktop`, `portfolio-mobile`, `portfolio-sparse`

If time is short, `app-upload`, `app-result` and `portfolio-desktop` matter most.

---

## Prompt 1: design system and upload screen

```
Design a premium, modern, responsive web app called "Foliate". It turns a PDF resume into a finished portfolio website with no typing. Users are students and early-career engineers applying for jobs. The app has one job: drop in a PDF, get a website.

Match the visual style of the attached reference image: pastel pink and lavender, floating white cards, soft shadows, rounded corners, elegant typography. Take only the style from it, not its content.

DESIGN SYSTEM (use on every screen in this project)
Mood: clean, elegant, spacious and friendly, like a polished startup product. Light theme only.

Colours:
- Page background #F8F5FA
- Cards #FFFFFF
- Border #F0EAF2
- Primary pink #F4A6C1
- Soft pink #FAD1DE
- Light lavender #E9DDF5
- Accent purple #D9A7E8
- Dark text #17121F
- Secondary text #77717F
- Error text #B4234A
Colour rules: pinks and purples are for backgrounds, shapes and highlights, never for text. Secondary text #77717F goes only on white cards. Text on a pastel or gradient area is always #17121F.

Gradients, soft and never saturated:
- Pink to lavender: linear-gradient(120deg, #FAD1DE, #E9DDF5), for large areas
- Pink to purple: linear-gradient(120deg, #F4A6C1, #D9A7E8), for small accents only

Type: Plus Jakarta Sans for everything. Headings bold, large and tight. Body regular weight, 16px minimum. Sentence case.

Cards: white, 24px corner radius, 1px #F0EAF2 border, generous padding of 32px or more, very soft shadow 0 12px 40px rgba(23, 18, 31, 0.06). They feel like they float. Never put a card inside another card.

Buttons: pill-shaped, at least 48px tall.
- Primary: #17121F background, white text
- Secondary: white background, 1px #F0EAF2 border, #17121F text
- Hover: slight lift and scale to 1.02. Keyboard focus: 3px #D9A7E8 ring with a 2px gap and a dark inner outline.

Background decoration: one group of thin flowing wave lines in pink and lavender at low opacity, plus one soft blurred glow. Use it only behind hero areas, never behind body text.

Layout: 1200px maximum width, 8px spacing grid, lots of white space, large rounded section containers with a 32px radius.

Motion: gentle fade-in, small card lift on hover, 200ms transitions. Nothing moves constantly.

SCREEN: app-upload (desktop, 1440px)
- Top bar: "Foliate" wordmark on the left. Nothing else.
- One large rounded hero container with the pink to lavender gradient and the thin wave lines. Inside it, an asymmetrical two-column layout.
- Left column, 5/12 wide:
  - Very large heading: "Your resume, as a website."
  - Text: "Upload a PDF. We read it, organise it and build the page. Anything that isn't in your resume stays out."
- Right column, 7/12 wide: a floating white upload card, the clear focus of the screen. Inside it, a dashed #D9A7E8 drop area at least 320px tall with:
  - a simple document icon on a small pink to purple rounded square
  - "Drop your resume here"
  - Primary button: "Choose PDF"
  - Small text: "PDF only, up to 5 MB"
- Inside the card, below the drop area: a secondary button, "Try a sample resume"
- Below the hero container, one quiet line: "Your file is processed once and never stored."

Show the whole screen without scrolling. Do not add a navigation menu, login, pricing, testimonials, statistics, feature cards, stock photos, emoji, dark sections or a large footer.
```

## Prompt 2: processing and error screens

```
Using the same design system and layout as app-upload, create two more desktop screens. Keep the top bar, the gradient hero container and the left column in exactly the same position. Only the content of the white card changes, so it feels like one card changing state.

SCREEN: app-processing
- File name at the top of the card: "meera-iyer-resume.pdf", with "184 KB" in secondary text.
- Heading: "Building your portfolio"
- A rounded indeterminate progress bar: #F0EAF2 track with a moving pink to purple gradient segment. Do not show a percentage, because the real progress is unknown.
- Text: "Reading the PDF, sorting it into sections and laying out the page. This usually takes a few seconds."
- Secondary button: "Cancel"

SCREEN: app-error
- A small warning icon in #B4234A on a soft pink #FAD1DE circle.
- Heading in dark text: "We couldn't find any text in this PDF"
- Text: "It looks like a scanned image. Export your resume as a PDF from Word, Google Docs or LaTeX, then upload it again."
- Primary button: "Choose another PDF"
- The layout must also fit other messages of one to three lines.
```

## Prompt 3: result screen

```
Using the same design system, create the result screen.

SCREEN: app-result (desktop, 1440px)
- Page background #F8F5FA, with no gradient and no waves here, so the portfolio stands out.
- A floating white pill-shaped toolbar at the top, 72px tall, with a soft shadow:
  - Left: "Foliate" wordmark, then "Meera Iyer" in secondary text
  - Centre: a pill-shaped switch, "Desktop" and "Mobile", with Desktop selected. The selected side has a soft pink #FAD1DE background and dark text.
  - Right: text button "Start over", secondary button "Open in new tab", primary button "Download HTML"
- Below the toolbar, the generated portfolio fills the rest of the screen in a white frame with a 24px radius, 1px border and soft shadow. The portfolio is the hero.
- Do not draw browser window buttons or a laptop or phone picture around the preview.

Also create a 390px wide mobile version of this screen. The toolbar keeps the wordmark and "Download HTML". "Open in new tab" and "Start over" move to a row below. The Desktop/Mobile switch is hidden.
```

## Prompt 4: the generated portfolio

```
Now design the website that Foliate produces. This is the most important screen. It is a separate site: no Foliate toolbar, wordmark or upload controls. Use the same design system: pastel pink and lavender, floating white cards, Plus Jakarta Sans, dark pill buttons.

It is a single-page portfolio for a job seeker, read by a recruiter who has about thirty seconds. It should look professionally designed, with a clear reading order.

SCREEN: portfolio-desktop (1440px wide, full page)
1. Hero: one large rounded container with the pink to lavender gradient and thin wave lines. Inside it: the name at a very large size (about 96px), the headline below it, the location, then a dark pill button "Email me" and white pill buttons "GitHub" and "LinkedIn".
2. A slim white pill-shaped bar of section links below the hero, which stays at the top while scrolling.
3. Sections in this order, with generous space between them. Vary the layouts so the page does not become a stack of identical cards:
   - About: a large paragraph directly on the page background in dark text, no card.
   - Experience: one wide white card. Each job is a row with the date range in a narrow left column, then role, company and bullet points. Rows are separated by a 1px line.
   - Projects: the most visual section, in an asymmetrical grid. The first project is a large card with the pink to lavender gradient, spanning the full width. The others are white cards, two per row. Each has a large project name, a short description, technologies as small lavender #E9DDF5 pills with dark text, and a link.
   - Skills: one white card with grouped rows: the group name on the left, the skills as small soft pink or lavender pills with dark text on the right.
   - Education: one white card with the same date-column rows as Experience.
   - Certifications and achievements: two white cards side by side.
   - Contact: a rounded container with the pink to lavender gradient, the email address in large type as a link, and the phone, GitHub and LinkedIn below.

Use exactly this content:
Name: Meera Iyer
Headline: Full stack developer
Location: Jaipur, India. Email: meera.iyer@example.com. Phone: +91 00000 00000. Links: GitHub, LinkedIn
About: Final-year computer science student who builds web applications end to end. Most interested in developer tools and data-heavy interfaces.
Experience:
- Software engineering intern, Northwind Labs, May 2026 to Jul 2026. "Built an internal reporting dashboard in React and Express." "Reduced report load time from 9 seconds to 2 by adding query caching."
- Web developer, Campus Coding Club, Aug 2024 to Apr 2026. "Maintained the event registration site used by 600 students."
Projects:
- Transit Pulse: Live bus arrival tracker that merges three public data feeds. React, Node.js, Redis
- Ledgerly: Shared expense tracker with automatic settlement suggestions. Python, PostgreSQL
- Gridlock: Multiplayer puzzle game played in the browser. JavaScript, WebSockets
Skills: Languages: Python, JavaScript, Java, SQL. Frameworks: React, Express, Node.js. Tools: Docker, Git, PostgreSQL, Redis
Education: B.Tech, Computer Science, Example Institute of Technology, 2023 to 2027, CGPA 8.7
Certifications: AWS Certified Cloud Practitioner, 2025. Achievements: Winner, State Hackathon 2025

Do not add anything that is not in this content: no profile photo, project images, skill percentages, progress bars, star ratings, statistics, testimonials, contact form, blog, emoji or dark sections.
```

## Prompt 5: mobile and sparse versions

```
Create two variations of portfolio-desktop with the same style.

SCREEN: portfolio-mobile (390px wide, full page)
- One column, 16px side margins, cards with a 20px radius and 24px padding.
- The name scales down to about 44px and never overflows.
- The section links bar is removed.
- Dates sit above the role or degree instead of beside it.
- Hero buttons wrap, and every button and link is at least 44px tall.
- Project, certification and achievement cards stack vertically.

SCREEN: portfolio-sparse (1440px wide)
The same portfolio when the resume contains very little. Show only:
- Name: Daniel Okafor-Wellington. No headline and no location. Email: daniel@example.com
- Education: B.Sc. Mathematics, Example University, 2026
- Skills: Python, Excel, Statistics (no groups)
- Contact, with the email only
There are no About, Experience, Projects, Certifications or Achievements sections, and no placeholder or "not provided" text. The section links list only what exists. The hero shows only the "Email me" button. The page must still look complete and intentional, and the long name must wrap well.
```

---

## Fix-up prompts

- **Too pink or too busy:** `Reduce the gradients. Keep them only on the hero, the first project card and the contact section. Everything else is white cards on #F8F5FA.`
- **Text hard to read:** `Change all text on pink, lavender or gradient areas to #17121F. Never use pink or purple for text.`
- **Cards look flat or heavy:** `Use one card style everywhere: white, 24px radius, 1px #F0EAF2 border, shadow 0 12px 40px rgba(23, 18, 31, 0.06).`
- **Looks like a template:** `Make the layout less uniform: a larger name in the hero, more space between sections, and the first project much bigger than the others. Do not add content.`
- **Screens drifted apart:** select them all, then `Apply the exact colours, font, corner radius, shadows and buttons from app-upload to all selected screens. Do not change the content or layout.`
- **Invented content:** `Remove every word that was not in my prompt.`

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
