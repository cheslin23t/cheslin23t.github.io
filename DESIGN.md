---
version: alpha
colors:
  background: "#ffffff"
  surface: "#f2f5f5"
  text: "#202428"
  muted: "#58626b"
  border: "#cbd1d5"
  accent: "#006d77"
  primary: "#006d77"
typography:
  sans:
    fontFamily: "Manrope, system-ui, sans-serif"
  mono:
    fontFamily: "Plex Mono, ui-monospace, monospace"
rounded:
  control: "5px"
  artifact: "14px"
  header: "18px"
spacing:
  gutter: "4.3vw"
components:
  artifact:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
  caption:
    textColor: "{colors.muted}"
  primaryButton:
    backgroundColor: "{colors.primary}"
  link:
    textColor: "{colors.accent}"
---

## Overview

The canonical website branch is master, also the repository default. Configure GitHub Pages to build the repository root from master with its built-in branch deployment. CNAME remains ches.dev. Merge website updates into master; codex branches are feature/history branches. No separate deployment workflow is required. The migration merged all current website history into master; switching the Pages source in repository Settings → Pages requires a connection with permission to update Pages settings.

Colin Heslin's portfolio presents inspectable software and systems to employers and technical reviewers. Precision comes from typography, proportion, authentic artifacts, and concise evidence. This replaces the navy/gold showcase and the rejected generated-image/project-selector explorations. All four featured projects have the same heading hierarchy and comparable presentation: BadAvo, Printed, JB-X, CPU V2. No project owns the hero. Copy is deliberately short so Colin can replace it with personal build notes.

## Colors

Runtime ownership is static/theme.css: --bg, --surface, --ink, --muted, --line, and --accent map to the frontmatter. Light appearance is white, cool silver, charcoal, and deep teal. System dark appearance uses #141619 / #1e2328 / #eff2f4 / #b2bbc2 / #4b5962 / #9dd6d8, respectively. --on-accent is white in light mode and carbon in dark mode. --active marks state selection. CSS prefers-color-scheme owns appearance, with no persistent override or startup script. Native controls receive color-scheme. The CPU route loads the same tokens after its scoped stylesheet; physical probe colors and recorded data retain their meaning.

## Typography

Manrope is locally hosted at weights 400–700; Plex Mono identifies addresses, commands, and technical metadata. Body text is normal tracking. Headings use deliberate tight tracking. Arrows are real SVG icons to avoid missing font glyphs. Font licenses and asset provenance live under static/assets.

## Layout

The wordmark is ches.dev on the homepage, engineering notes, and CPU walkthrough. A compact introduction and four-link work index lead to four continuous project chapters. The project index is anchor navigation, not a selector hiding other work. Descriptions and artifacts share a consistent grid; individual artifacts are author-supplied app screenshots, an order workflow, a command registry, and a CPU explanation. Full-width chapter bands alternate the base and --section-bg surfaces, separated by visible seams and open gutters. Minor projects form six smaller native disclosures. About and contact finish the page. The three engineering-note routes share the same shell and show “Engineering notes coming soon”; homepage labels are plain text until the notes are ready; /cpu/ preserves the detailed physical walkthrough. Mobile keeps the desktop design intact while stacking content in document flow: a two-column navigation has 44px targets, and the Printed request/review panels stack below 480px. No scroll-jacking, forced full-height sections, or horizontal-only actions.

## Elevation & Depth

The shared toolbar uses each page’s surface and foreground with a single bottom divider. Quick Search uses the same page colors and a solid surface above a dim backdrop. Command rows use a quiet selection fill and a leading accent. Lock icons identify commands that require account access. A short entrance, exit, or filter transition shows where the interface changed. Reduced motion removes those transitions.

Use restrained glass-inspired chrome: a fine highlight, a translucent tint, and a shallow static shadow. Only the bounded navigation header may use backdrop blur (10px); artifact panels never use live blur. The header supports touch and desktop layouts, including iOS Safari with prefixed backdrop-filter. static/appearance.js enables glass when supported unless reduced motion/transparency, forced colors, data saving, or known very limited hardware (at most 2GB RAM or two logical cores) calls for the solid fallback. Missing hardware hints do not exclude Safari. Brief frame sampling during scroll disables blur for the rest of the page visit after sustained slow rendering; it stops when idle or hidden. No benchmark or permanent render loop runs. Disabled JavaScript and unsupported CSS use the solid header. No full-screen filters, animated refraction, or permanent GPU-layer promotion. Static surfaces keep the same contrast and geometry. A small shadow also belongs to authentic app captures. BadAvo Home loads eagerly; About and Settings preload at low priority on the homepage so switching screens reuses downloaded images without competing with the initial screen. BadAvo screenshots keep their full aspect ratio with 18px CSS corners; desktop displays up to 460px tall, and phone layouts stack the image above its controls. Do not generate project visuals or reconstruct fake product screens. No glows, magnetic controls, custom cursors, or decorative parallax.

## Shapes

5px control, 14px artifact, and 18px desktop header corners. The favicon uses a crisp vector c-and-dot mark, with a matching 64px PNG fallback. A filled Explore the CPU in 3D link and a short destination description make the separate /cpu/ route explicit. The Printed view selector uses a 12px outer and 8px inner radius. Open text remains unboxed. Dividers encode section and workflow boundaries.

## Components

static/index.css owns content layout and shared controls; static/index.js progressively enhances the homepage. All essential content and links work without JavaScript. Demo controls remain disabled until handlers are installed. Printed loads the original published project at https://ches.dev/3D-Printing-Order-Management/index.html?embed=1 inside a sandboxed iframe. No local storefront copy or replacement form logic is maintained in this repository. Touch devices start with the iframe inert and pointer events passing to the portfolio, so swipes continue down the page. Use Printed explicitly enables frame interaction; Resume page scrolling, a touch outside the frame, or leaving the viewport restores scroll-through behavior. Desktop pointer interaction remains immediate. Native Storefront / Order workflow buttons switch the preview without reloading the storefront iframe or discarding its in-memory form state. At tablet/desktop widths a shared CSS grid row reserves both panel sizes, so switching cannot move the next chapter; the inactive panel is visibility-hidden and inaccessible. Phones retain natural panel height. The workflow panel explains HTML/Bootstrap inputs, JavaScript conditional fields, Python/Flask validation, and parameterized MySQL storage. Admin approval is not part of Colin’s presented workflow. The original project owns embed mode: it skips the initial dialog, preserves the original customer fields, keeps navigation within the frame, and disables its particle loop. Submission gives inline archive status without sending orders or payments. Original visual styling and assets remain project-owned. JB-X demonstrates verified command help and aliases without third-party API requests. CPU uses the compact recorded program at addresses 1,2,3, preserving A58B/3C4B/48C1. Registers begin unknown until written; playback finishes after ADD without implying hardware HALT. Pause when offscreen or hidden. Keep full model/recording on /cpu/; do not rewrite hardware source data. Native details provide keyboard-operable minor-project disclosure. Clipboard failure has inline recovery. The system pointer, visible focus, 44px controls, semantic statuses, natural scrolling, and reduced-motion behavior apply throughout.

## Do's and Don'ts

- Preserve all four featured projects and six smaller projects, original destinations, and maturity distinctions.
- Use real captures, measured data, source-linked explanations, and honest local demo labels.
- Do not invent accuracy, speed, adoption, current market values, or personal engineering decisions.
- Keep light/dark content and geometry identical and image colors authentic.
- Verify 320px, phone, tablet, desktop, text zoom, no-JavaScript, and reduced motion.
- Keep engineering notes explicitly marked Coming soon until ready; do not present unfinished notes as published content.

## Live services

The homepage adds a compact Live services section between Other projects and About. It reports only services returned by the public Service Status API; no featured-project availability is inferred from Minecraft or unrelated services. Web and Minecraft groups use two columns on desktop and one on phones. Additional categories appear automatically. Rows use labeled static dots, names and check times, with safe public links when supplied. Runtime status tokens belong to static/theme.css: --status-online (#167047 light / #7bd5aa dark) --status-warning (#85520a light / #efbd70 dark), and --status-disabled (#a82332 light / #ff8896 dark). Disabled uses red, including when labeled last known. Offline, unknown, and other last-known values use the existing muted token.

static/services.js owns read-only fetching and rendering. Poll every 30 seconds only while the section and tab are visible, never less than 10 seconds apart, with one request at a time and an eight-second timeout. Rows are keyed by API id and sorted by category/name, independent of response order. Respect stale even on HTTP 200. Errors retain last-known values with an outdated notice; no data means Status unavailable. A snapshot older than 60 seconds is marked outdated when revisited. Unrecognized states are Unknown and inactive. Status changes use one polite message; routine timestamps do not announce repeatedly. The public list requires no authentication or persistent client cache. Disabled is an operator-set reporting state.

## Calendar availability

The intro has a quiet dot-and-label anchor to a calendar summary above the contact email. This is calendar availability, never a claim about hiring or response time. Events marked public or private affect the API; unmarked events are ignored, and private takes precedence when both markers exist. This filtering mechanism stays out of visitor-facing copy. Fresh busy data with an event may show the approved event title, an all-day label, and its end time. Busy responses without an event show only “Busy” and the email action; never display or infer private event details or timing from nextChangeAt. Keep nextChangeAt for internal refresh scheduling; free data may show the next change as “Free until”. Dates include the visitor’s local timezone. Keep the email action explicit. Reuse --status-online for free, --status-warning for busy, and --muted for unknown; dots are static and always paired with text. No additional glass, animation, dependencies, or persistent calendar storage.

static/availability.js owns one read-only request stream for both surfaces, polling every 30 seconds only while either is onscreen and the tab is visible, at least 10 seconds apart. Requests time out after eight seconds and are cancelled when hidden. Respect stale on HTTP 200, unknown values, malformed data, and failures with a neutral unavailable/outdated state; never retain a green free indicator after failure. Expired next-change/event-end boundaries clear the status immediately and trigger revalidation. Snapshots expire after 65 seconds in memory or 90 seconds from API generation. The contact status label and weekly schedule messages use polite live regions. Event titles use textContent. No-JavaScript visitors retain the email action.

The calendar summary includes seven day columns from yesterday through five days ahead, with time running from midnight down each track in the API calendar timezone. All seven columns fit desktop and phone without horizontal scrolling. Teal highlights today and identifies public events, the red accent marks the current time, and patterned amber marks unnamed busy time. Public events and timing-only private blocks are drawn individually, with overlapping entries in separate lanes. All-day public events sit above the time grid. A visible public-event list below the grid keeps full titles and times readable even when blocks are short or columns are narrow. The date buttons disclose exact occupied ranges. The week uses the same read-only snapshot and reports its own loading and unavailable state.

## Central account navigation

The portfolio remains public. static/account.js progressively enhances the account controls in the shared header on all maintained pages. static/account.css reuses theme.css tokens and 44px controls; responsive navigation wraps in normal flow without changing content sections. Sign in works without JavaScript through the central login endpoint. No client secrets or identity tokens are stored in this repository or browser storage. Session and logout calls use the credentialed, origin-restricted api.ches.dev/site-auth backend. Dashboard opens the library for server-confirmed eligible accounts. Admin is a separate link that requires central administration permission. During account failures, preserve portfolio navigation and show a small inline status; hide Dashboard until revalidated.

## Private calendar and server-off behavior

/calendar/ is a public static shell whose private data comes only from the session-authenticated API. The server enforces calendar:manage independently of dashboard access. Calendar links appear only with the explicit capability. The page redirects unauthenticated visitors to central login with a fixed calendar return destination; it shows a permission-denied state for signed-in users without access. Backend/network failures show an offline state, never a login loop.

The editor uses styled native dialog elements, app-owned validation, native calendar/time/select controls, and the existing theme tokens. Save preserves form input on errors, uses an idempotency key for new events, and uses ETags for conflict detection. Repeating events have occurrence/series controls. All-day end dates are inclusive in the form and exclusive in iCalendar. Unsaved editor content stays in memory only and is discarded only after confirmation. No private events are persisted to localStorage, IndexedDB or a service worker, and writes are never silently queued offline.

The public portfolio remains functional when the local host is off. Account navigation becomes unavailable with an inline status; the private calendar page remains a useful offline shell. Public service/availability summaries retain their established unavailable/stale states.

## Calendar workspace

Sports uses a dedicated light-blue accent in the calendar selector and event tiles. Its read-only event dialog renders the full subscription title, date and time, location, and notes as text. The public availability view keeps the same anonymous busy blocks.

The private calendar follows Apple Human Interface Guidelines as a rule of thumb: clear hierarchy, familiar segmented view controls, generous actionable targets, system typography, and restrained color. This is a focused workspace; its header retains the wordmark and account controls with a Portfolio destination. The route uses the existing light/dark theme tokens, rounded workspace and dialog surfaces, and no additional glass or animation. System type belongs to `.calendar-page`; the public portfolio keeps Manrope. The calendar sidebar holds a native month jump and labeled calendar checkboxes. Day/week use a complete 24-hour timeline with 64px hours, separate all-day events, a current-time marker, and side-by-side overlapping events. Month shows a six-week grid; selecting a date opens its day. Desktop starts in week, phones in day; week remains available with horizontal scrolling for readable columns. The timeline alone owns bounded vertical scrolling; the document stays naturally scrollable.

Calendar colors are presentation-only, assigned consistently from the API calendar order: blue #007aaf, purple #9850a4, green #327c4a, orange #b05c20, rose #bd4054, indigo #5365b7. `calendar/calendar.js` owns this palette and supplies `--event-color` and `--calendar-color`; `calendar/calendar.css` derives event surfaces using the active `--bg`. Text uses `--ink`, never color alone to distinguish a calendar; checkbox labels and event accessible names include the calendar name. `--calendar-now` is #c33f4b in light and #ff8e98 in dark. Each calendar's existing authorized event endpoint is read for the visible range, including month-grid boundary days. Events and calendar visibility stay in page memory. Loading blocks navigation, request generations reject stale responses, failed refreshes clear events and disable writes, and retry restores the workspace. Event selection reuses the existing native editor and preserves permission, recurrence, ETag, idempotency and dirty-cancel behavior.

The event editor keeps its heading and actions visible around one scrollable form. The title leads into grouped scheduling, availability, repeat and reminder, and notes controls. Day and week headers share a scrollport and column tracks with the timeline so the dates align at every scrollbar width. The Portfolio link stays visible at phone widths.

## Service status controls

The Tools disclosure uses the shared account header and 44px targets. Service status follows the portfolio’s theme and typography, with one row per monitored service grouped by category. Each row pairs a text label with the action that changes its public reporting mode. The workspace’s Disabled label uses the existing warning token.
