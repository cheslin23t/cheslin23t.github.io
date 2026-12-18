# ches.dev redesign preview

Extract the archive. From the folder containing this file, run `python3 demo.py` and open [the portfolio](http://127.0.0.1:3002/). Use Python 3.10 or later with IANA time zone data installed. On Windows, use `py demo.py` and install `tzdata` with `py -m pip install tzdata` if the system lacks it. An optional port argument such as `python3 demo.py 8080` changes the address.

Use the included server for review. Opening the HTML directly breaks absolute paths. A generic static server leaves the site's production API endpoints in place.

## Walkthrough

- Use Quick Search to open the archive, availability or one of the featured projects. Try switching BadAvo screens, submitting a sample Printed request, comparing “help value” with “help val” and stepping through the CPU addition.
- In [CPU V2](http://127.0.0.1:3002/cpu/), press Play ADD. Compare Transient, Sum and Write in the timing diagram. Select ADD timing to see the same samples in the ALU cutaway. Camera controls offers Auto, Economy, Balanced and High. For the second program, switch to Recorded replay. Scrub to the last tick to see the nine measured pixels. WebGL is optional for reading and replay controls.
- In [Calendar](http://127.0.0.1:3002/calendar/), create an event today. Choose Private and reload [availability](http://127.0.0.1:3002/#availability). Edit the event to Public, reload the schedule and select the date. Only explicitly public sample titles appear. Notes and locations stay private.
- In [Service status](http://127.0.0.1:3002/service-status/), mark a service disabled and reload [the public list](http://127.0.0.1:3002/#services). Use live checks restores its sample status.
- Stop with Ctrl+C. Restarting resets sample events and service changes. The sample session starts signed in. Sign out and use Sign in to try the local session flow. Search preferences use browser storage.

## Scope

The loopback server adapts API addresses in served responses and adds the sample banner. The static website retains its existing production authentication and API contracts. Only synthetic data belongs in this demo. All tabs using the same process share its fixtures. The server has no upstream API client. It emulates a local session, editable calendars, read-only sports, the four basic repeat presets with up to 120 occurrences, and service overrides. It does not emulate custom recurrence rules, invitations, real permissions administration, iCloud sync, notifications or live health checks. The demo stores reminder values only.

Printed's sample workflow runs in the browser. The optional embedded Storefront, App Store, external projects and source links require a connection. The email link opens a draft in the user's mail app. The engineering notes remain marked coming soon pending the author's material.

## Browser standards and implementation

| Area | Implementation |
| --- | --- |
| HTML Living Standard | Document language, viewport, page titles, landmark regions, skip links, headings, native buttons, forms, disclosure elements and dialogs. Private workspaces retain noindex and no-referrer metadata. |
| Color and system preferences | HTML color-scheme and CSS color-scheme declare light and dark. Media-specific theme-color sets browser chrome where supported. prefers-color-scheme follows live system changes. prefers-contrast strengthens borders and text on shared portfolio surfaces. forced-colors preserves system colors and outlines. |
| Motion and transparency | prefers-reduced-motion, prefers-reduced-transparency and forced-colors influence effects. Glass progressively uses backdrop-filter and a solid fallback. Save-Data, limited hardware and slow scroll frames can also disable glass. |
| Layout and geometry | Responsive Grid and Flexbox, fluid sizing, native scrolling, dynamic viewport units, safe-area handling on search, feature-gated corner-shape squircle and standard border-radius fallbacks. |
| WCAG 2.2 AA and WAI-ARIA design targets | Keyboard operation, visible focus, focus return, accessible control names, live status, state labels alongside color, keyboard-scrollable tables, responsive reflow and contrast. Aim for 44 CSS pixels on primary touch controls. Compact controls use target sizing or spacing. |
| Internationalization and navigation | Intl date and time formatting with explicit calendar zones, elapsed-time handling for clock changes, native fragments, URL history and direct CPU scene links. |
| Networking and privacy | Fetch, abort timeouts, visibility-aware refresh, stale and offline messages, permission checks, public requests without credentials, no persistent private calendar cache and a sandboxed external storefront. |
| Loading and rendering | Self-hosted WOFF2 with font-display swap, image dimensions and fetch priority, on-interaction alternate screenshot loading, lazy storefront iframe, requestAnimationFrame and optional WebGL with fallback. |

## Verification

Chromium and Playwright covered the seven routes at 320, 390, 930 and 1440 CSS pixels. Project checks also ran at 1280. Both color schemes, theme changes, reduced motion, forced-color search focus return, mobile layout, fragment navigation, sample create/edit/delete, private title exclusion, read-only sports, service toggles, session changes, simulated permission failures and failed-save recovery were exercised. Tests included JavaScript-disabled reading on notes and CPU pages, WebGL fallback and software-rendered WebGL replay.

Axe-core 4.10.3 ran WCAG A and AA rule sets on the loaded page states. The final 28 route and viewport scans returned no violations. An earlier scan at a partial scroll position flagged a row clipped by the sticky header. The archive was checked separately and keyboard focus brought the row into view. Automated results do not certify WCAG conformance. Safari, Firefox, physical devices, assistive technology, real account integration and field Core Web Vitals remain unverified.

The five font files total about 155 KiB in WOFF2, down from 497 KiB in TrueType. Only the first BadAvo screen is requested on initial load. The CPU data checks can be repeated with `node cpu/tools/verify.mjs` and `node cpu/tools/verify-line.mjs`. Use `node cpu/tools/verify-viewer.mjs` for rendering budgets and the tutorial timeline. These verify the physical trace, register states, measured timing and line output.
