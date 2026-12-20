# Browser support and checks

The public portfolio, private Calendar and Service status, Drop, Convert, Links, Booking, invitation page and shared collections use browser features directly. This is an implementation inventory. Individual browser support and automated results have limits.

## Appearance and responsive layout

| Feature | What to check |
| --- | --- |
| HTML `color-scheme` metadata and CSS `color-scheme` | Declare light and dark support before the first render. The browser can draw native form fields, menus and scrollbars in the appropriate scheme. |
| `prefers-color-scheme` and media-specific `theme-color` | Change the OS theme without reloading. Page colors, browser chrome in supporting browsers and the default landscape follow it. A selected wallpaper lasts for the tab. The project art keeps its original colors. |
| `prefers-reduced-motion` | Reduce cosmetic transitions and turn globe recentering into a direct change. The technical demonstrations still respond to user input. |
| `prefers-reduced-transparency`, `prefers-contrast`, `forced-colors` | Opaque surface fallbacks, stronger focus and control boundaries, system colors and text labels. Browser support for reduced transparency varies. |
| `@supports`, `backdrop-filter`, `corner-shape: superellipse()` | Use supported glass and continuous curves over a usable solid surface and conventional rounded corners. The portfolio can reduce effects on slow devices, under Save Data or after repeated slow scroll frames. |
| Viewport metadata, safe-area insets, Grid, Flexbox, container and media queries, `clamp()`, `svh` and `dvh` | Keep zoom enabled. Check wide and narrow layouts and short screens. Calendar timelines and crowded date strips scroll within their own regions. |
| Local WOFF2, font display fallback, responsive images, explicit dimensions, WebP, deferred image decoding and loading | Fonts and artwork are local. The device requests a default scene appropriate to its color scheme. The large illustrations have separate reduced previews. |
| Print CSS | Print a confirmed booking with its date and time zone. The controls and header artwork are suppressed. Browser-added print headers are user-controlled and can include the page URL. |

## Input and accessibility

- Semantic landmarks, heading levels, labels, skip links, native inputs, selects and buttons. The calendar keeps browser date and time controls and a separate keyboard-accessible date grid.
- Native modal dialogs with an accessible name, Escape and focus handling. Quick Search supports keyboard navigation, categories, recent commands, pinning and a configurable shortcut. Private commands follow the session.
- Visible keyboard focus, programmatic names for icon-only controls, `aria-current`, `aria-pressed`, disclosure states, live status messages and explicit errors. Busy states and health labels remain readable without relying on a hue.
- Pointer capture, touch swipes, paste and drag-and-drop. Buttons or keyboard actions cover image navigation, model rotation, the globe, calendar drafts and file operations. Shift-click extends a file selection. Within the file list, Ctrl/Command+A selects up to 100 displayed files.
- User-initiated Clipboard and Web Share operations where supported, with explicit file downloads and copy controls. The browser or OS can deny access.
- A public visitor can read descriptions and follow links without starting the interactive demos. JavaScript is required for the workspaces, live data, offline HTML bundle and experiments.

## Device capabilities, data and interoperability

- ES modules and dynamic imports. Intersection Observer defers the globe. The Page Visibility API, fetch cancellation, timeouts, revision checks and stale-state handling limit background work and outdated responses.
- Canvas 2D, typed arrays and animation frames. The Printed model uses a smaller render buffer on narrow or low-concurrency devices. It redraws in response to input. The CPU retains its adaptive renderer and recorded physical data.
- The File, Blob, object URL, image decoding, Canvas and Download APIs handle image inspection, resizing and saving. The new on-device flow accepts JPEG, PNG and WebP. Browser encoders can differ. A ZIP contains the successful conversions with an explicit report of failures. Conversions initiated from Drop read only accessible originals.
- `URL` and `URLSearchParams` support link validation, optional tracking cleanup and the Printed size handoff. QR encoding stays local and produces a PNG. STL export writes a closed triangle mesh in millimeters. Neither file needs a remote generation service.
- `Intl.DateTimeFormat`, IANA time zones, calendar-day arithmetic and real instants account for daylight saving transitions. The browser supplies its zone without requesting location. Public meeting suggestions create a `mailto` draft. Only a confirmed guest booking can produce an RFC 5545 iCalendar file. Timed events use UTC, all-day dates use an exclusive end, text is escaped and long lines fold at UTF-8 boundaries.
- Drop retains its web app manifest and standalone launch settings. The service worker avoids caching private library data. The workspaces need their APIs. The portable HTML is a separate review artifact.
- The existing identity provider, authorization checks, conditional writes and server-side media isolation stay in place. Private data is excluded from the portfolio and preview assets. Guest receipts stay in the guest tab’s session storage when available. Quick Search preferences and view choices are browser-local. Treat shared collection and invitation URLs as sensitive.

## Verification

- Chromium with Playwright covered representative phones, tablets and desktop layouts. The baseline audit ran 12 page states in both themes at 320, 390 and 1440 CSS pixels. Additional checks included open search, preview and ZIP dialogs, Convert with an image, Booking drafts, selected guest times, agenda and availability, and the layer inspector.
- The axe-core automated checks used the WCAG 2.0 A and AA, 2.1 AA and 2.2 AA tags. The 72 baseline and 36 additional scans returned zero automated violations. This does not certify WCAG conformance. Screen-reader testing and physical Safari, Android and Chromebook checks remain separate work.
- Browser walkthroughs covered login and logout fixtures, permission denial, stale or offline states, calendar edits and conflicts, link actions, public revocation, local image downloads, ZIP contents, QR decoding, booking receipts, STL output and model-to-order handoff.
- Run `node --test tests/*.mjs` and the three scripts in `cpu/tools` named `verify.mjs`, `verify-line.mjs` and `verify-viewer.mjs`. From the app services root, install the locked dependencies in both packages, then run `npm --prefix images run build`, `npm --prefix images test` and `npm --prefix calendar-core test`. The full service test environment needs local media codecs including HEIC/HEVC support.
- No live account, iCloud calendar or production worker was used in this review. The local Python service has a limited recurrence model. This host blocks the Linux sandbox needed for server media jobs. On-device conversion and its exports were verified independently.
