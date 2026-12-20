---
version: alpha
colors:
  background: "#f4f6fa"
  surface: "#ffffff"
  text: "#101d30"
  muted: "#4a5c70"
  border: "#ccd5df"
  accent: "#00665f"
  primary: "#00665f"
typography:
  sans:
    fontFamily: "Manrope, system-ui, sans-serif"
  mono:
    fontFamily: "Plex Mono, ui-monospace, monospace"
rounded:
  control: "11px"
  artifact: "20px"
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

The first view is a working desktop on a mountain landscape. It introduces Colin and gives visitors a choice of four small tools. Each tool should do something useful without signing in. Full workspaces keep their session and permission requirements. The CPU walkthrough has its own renderer and layout.

## Color and materials

The public theme in `static/portfolio.css` extends `static/theme.css` and `static/portfolio-theme.css`. The light scheme uses cool gray, white, ink and teal. Dark uses #090f18, #111b28, #f6f9ff and #7de6d4. The landscape switches at the OS theme boundary. Keep screenshots, the schematic and chosen wallpapers in their native colors.

Use a fine highlight, subtle shadow and limited blur for navigation, the demo window and the dock. Keep dense controls, lists and label backgrounds readable on solid surfaces. `static/appearance.js` gates the enhanced effects. A standard border radius comes first. Supporting browsers can smooth selected corners with CSS superellipses. Controls inside larger surfaces use smaller radii.

## Typography and layout

Use locally served Manrope for reading and controls. Reserve IBM Plex Mono for binary values, code, measurements and short technical labels. The work grid has two columns on wide screens. The artwork stacks with its controls on small phones. The application dock remains within reach on touch screens. Keyboard focus can move among the four apps with arrows or Home and End.

## Projects

Keep the four featured projects and six smaller projects, their original links and their maturity distinctions. Each feature should connect its visual to the actual project.

- CPU V2 uses three small register rows and a route to the measured 3D walkthrough. Only written values become known.
- BadAvo shows the three supplied iPhone screens. Its data explorer demonstrates why photos of the same fruit can cross a split.
- Printed uses one mesh definition for the vase, STL file, layer inspection and handoff to the sample order. The independent Storefront archive keeps its own controls.
- JB-X uses one command registry for help and aliases. Item lookup stops at the query boundary. No current prices are invented.

Keep art sources and limitations in [SOURCES.md](static/assets/SOURCES.md). Check the layouts at phone, tablet and desktop sizes, at text zoom, with reduced effects, and with JavaScript off for public reading and links.

## Implementation

`static/desk` owns the landscape, in-page tools, model, data example, location card and meeting proposal. `static/index.js` owns the screenshot controls, Printed sample form, command registry and small CPU program. `static/keyboard.js` owns Quick Search. The private workspaces retain their individual stylesheets and add shared navigation and focus styles.

## Live services

Live services sits beside the project archive on wide screens and underneath it on phones. It reports only services returned by the public Service Status API; no featured-project availability is inferred from Minecraft or unrelated services. Category rows share a compact summary and optional check times. Additional categories appear automatically. Rows use labeled static dots, names and check times, with safe public links when supplied. Runtime status tokens belong to static/theme.css: --status-online (#167047 light / #7bd5aa dark) --status-warning (#85520a light / #efbd70 dark), and --status-disabled (#a82332 light / #ff8896 dark). Disabled uses red, including when labeled last known. Offline, unknown, and other last-known values use the existing muted token.

static/services.js owns read-only fetching and rendering. Poll every 30 seconds only while the section and tab are visible, never less than 10 seconds apart, with one request at a time and an eight-second timeout. Rows are keyed by API id and sorted by category/name, independent of response order. Respect stale even on HTTP 200. Errors retain last-known values with an outdated notice; no data means Status unavailable. A snapshot older than 60 seconds is marked outdated when revisited. Unrecognized states are Unknown and inactive. Status changes use one polite message; routine timestamps do not announce repeatedly. The public list requires no authentication or persistent client cache. Disabled is an operator-set reporting state.

## Calendar availability

The introduction links to the schedule below the contact details. This is calendar availability, never a claim about hiring or response time. Events marked public or private affect the API; unmarked events are ignored, and private takes precedence when both markers exist. This filtering mechanism stays out of visitor-facing copy. Fresh busy data with an event may show the approved event title, an all-day label, and its end time. Busy responses without an event show only “Busy” and the email action; never display or infer private event details or timing from nextChangeAt. Keep nextChangeAt for internal refresh scheduling; free data may show the next change as “Free until”. Dates include the visitor’s local timezone. Keep the email action explicit. Reuse --status-online for free, --status-warning for busy, and --muted for unknown; dots are static and always paired with text. No additional glass, animation, dependencies, or persistent calendar storage.

static/availability.js owns one read-only request stream for both surfaces, polling every 30 seconds only while either is onscreen and the tab is visible, at least 10 seconds apart. Requests time out after eight seconds and are cancelled when hidden. Respect stale on HTTP 200, unknown values, malformed data, and failures with a neutral unavailable/outdated state; never retain a green free indicator after failure. Expired next-change/event-end boundaries clear the status immediately and trigger revalidation. Snapshots expire after 65 seconds in memory or 90 seconds from API generation. The contact status label and weekly schedule messages use polite live regions. Event titles use textContent. No-JavaScript visitors retain the email action.

The calendar summary includes seven day columns from yesterday through five days ahead, with time running from midnight down each track in the API calendar timezone. All seven columns fit desktop and phone without horizontal scrolling. Teal highlights today and identifies public events, the red accent marks the current time, and patterned amber marks unnamed busy time. Public events and timing-only private blocks are drawn individually, with overlapping entries in separate lanes. All-day public events sit above the time grid. A visible public-event list below the grid keeps full titles and times readable even when blocks are short or columns are narrow. The date buttons disclose exact occupied ranges. The week uses the same read-only snapshot and reports its own loading and unavailable state.

## Central account navigation

The portfolio remains public. static/account.js progressively enhances the account controls in the shared header on all maintained pages. The account menu lists tools from the authorized session. The narrow header uses a collapsible navigation menu. Sign in works without JavaScript through the central login endpoint. No client secrets or identity tokens are stored in this repository or browser storage. Session and logout calls use the credentialed, origin-restricted api.ches.dev/site-auth backend. Dashboard opens the library for server-confirmed eligible accounts. Admin is a separate link that requires central administration permission. During account failures, preserve portfolio navigation and show a small inline status; hide Dashboard until revalidated.

## Private calendar and server-off behavior

/calendar/ is a public static shell whose private data comes only from the session-authenticated API. The server enforces calendar:manage independently of dashboard access. Calendar links appear only with the explicit capability. The page redirects unauthenticated visitors to central login with a fixed calendar return destination; it shows a permission-denied state for signed-in users without access. Backend/network failures show an offline state, never a login loop.

The editor uses styled native dialog elements, app-owned validation, native calendar/time/select controls, and the existing theme tokens. Save preserves form input on errors, uses an idempotency key for new events, and uses ETags for conflict detection. Repeating events have occurrence/series controls. All-day end dates are inclusive in the form and exclusive in iCalendar. Unsaved editor content stays in memory only and is discarded only after confirmation. No private events are persisted to localStorage, IndexedDB or a service worker, and writes are never silently queued offline.

The public portfolio remains functional when the local host is off. Account navigation becomes unavailable with an inline status; the private calendar page remains a useful offline shell. Public service/availability summaries retain their established unavailable/stale states.

## Calendar workspace

The small month navigator has arrow-key date selection. Agenda searches two weeks. Choosing a free time or dragging a range on the day or week grid opens an unsaved draft.

Sports uses a dedicated light-blue accent in the calendar selector and event tiles. Its read-only event dialog renders the full subscription title, date and time, location, and notes as text. The public availability view keeps the same anonymous busy blocks.

The private calendar follows Apple Human Interface Guidelines as a rule of thumb: clear hierarchy, familiar segmented view controls, generous actionable targets, system typography, and restrained color. This is a focused workspace; its header retains the wordmark and account controls with a Portfolio destination. The route uses the existing light/dark theme tokens, rounded workspace and dialog surfaces, and no additional glass or animation. System type belongs to `.calendar-page`; the public portfolio keeps Manrope. The calendar sidebar holds a native month jump and labeled calendar checkboxes. Day/week use a complete 24-hour timeline with 64px hours, separate all-day events, a current-time marker, and side-by-side overlapping events. Month shows a six-week grid; selecting a date opens its day. Desktop starts in week, phones in day; week remains available with horizontal scrolling for readable columns. The timeline alone owns bounded vertical scrolling; the document stays naturally scrollable.

Calendar colors are presentation-only, assigned consistently from the API calendar order: blue #007aaf, purple #9850a4, green #327c4a, orange #b05c20, rose #bd4054, indigo #5365b7. `calendar/calendar.js` owns this palette and supplies `--event-color` and `--calendar-color`; `calendar/calendar.css` derives event surfaces using the active `--bg`. Text uses `--ink`, never color alone to distinguish a calendar; checkbox labels and event accessible names include the calendar name. `--calendar-now` is #c33f4b in light and #ff8e98 in dark. Each calendar's existing authorized event endpoint is read for the visible range, including month-grid boundary days. Events and calendar visibility stay in page memory. Loading blocks navigation, request generations reject stale responses, failed refreshes clear events and disable writes, and retry restores the workspace. Event selection reuses the existing native editor and preserves permission, recurrence, ETag, idempotency and dirty-cancel behavior.

The event editor keeps its heading and actions visible around one scrollable form. The title leads into grouped scheduling, availability, repeat and reminder, and notes controls. Day and week headers share a scrollport and column tracks with the timeline so the dates align at every scrollbar width. The Portfolio link stays visible at phone widths.

## Service status controls

The Tools disclosure uses the shared account header. Service status follows the portfolio’s theme and typography, with one row per monitored service grouped by category. Each row pairs a text label with the action that changes its public reporting mode. The workspace’s Disabled label uses the existing warning token.
