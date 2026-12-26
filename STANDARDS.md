# Browser support and checks

This inventory covers the portfolio, its project pages, Calendar and Service status. The standalone CPU viewer also has [implementation notes](cpu/README.md). Support for optional platform features varies by browser.

## Appearance and layout

| Browser feature | Behavior |
| --- | --- |
| HTML and CSS `color-scheme` | The portfolio declares light and dark support before the first render. Native controls and scrollbars follow the active scheme. Printed’s original storefront has its own dark palette inside the viewer. |
| `prefers-color-scheme`, media-specific `theme-color` and `picture` | Changing the OS appearance updates surfaces, browser chrome in supporting browsers, and the opening landscape without reloading. Project screenshots keep their native colors. |
| `prefers-reduced-motion` | Reduces transitions, entrance effects and globe motion. Automatic background changes are off by default. |
| Cross-document View Transitions, `pageswap`, `pagereveal`, Navigation API | Supporting browsers animate full pages and reverse the direction for Back. Links, Forward, native scroll restoration and browser gestures keep their normal behavior. Cross-origin sign-in, skipped snapshots and older engines use independent fades where possible. |
| Page Lifecycle, `pageshow`, `pagehide` | Restoring a page from the back/forward cache clears outgoing effects and refreshes the account state. |
| `srcset`, `picture`, image decoding, `Save-Data`, `prefers-reduced-data` | Responsive photos load one at a time. The first frame remains visible while the next decodes. Data saving disables automatic rotation by default where supported. |
| `prefers-reduced-transparency`, `prefers-contrast`, `forced-colors` | Supports opaque panels, higher-contrast controls and system colors. The landscape and decorative globe are hidden in high-contrast mode. |
| `@supports`, `backdrop-filter`, `corner-shape: superellipse()` | Enhances a solid, rounded base where supported. Blur is limited to selected surfaces and can turn off on slow devices. |
| Viewport metadata, safe area insets, `dvh`, `svh` | Keeps zoom available and leaves room for browser chrome and device insets. On touch devices the embedded storefront fills the screen above a bottom toolbar. |
| CSS Grid, Flexbox, media and container queries, `clamp()` | Adapts layout and type to the available width. Compact layouts stack projects. Timelines can scroll inside their own region. |
| WOFF2, WOFF, WebP, image dimensions, loading hints and `fetchpriority` | Local type and imagery. Smaller BadAvo previews link to the original PNGs. The store, globe and CPU load separately. |

## Input and accessibility

- Semantic landmarks and headings, a skip link, meaningful link names, alternative text, labeled native fields and visible focus.
- Native `dialog` with Escape and focus restoration. Quick Search supports keyboard navigation, filtering, favorites, recent commands and a configurable shortcut.
- Native links and images remain available when scripting is disabled. The individual project captures remain links to the original files. Interactive demonstrations, current service data and calendar editing require JavaScript.
- Pointer Events, `touch-action` and horizontal swipes for project galleries. Buttons, arrow keys, Home and End provide alternatives. Native vertical scrolling and pinch zoom are preserved.
- `aria-pressed`, `aria-controls`, `aria-expanded`, status regions and accessible names communicate selections, loading and results. The keyboard-operable globe includes a reset button. Text and select controls provide the time comparison independently.
- Native form constraint validation, disabled hidden fields, clipboard support when available, and selectable email text as a fallback.
- Content-sized placeholders reserve space while photos, service checks, schedules, project data, the storefront and the CPU load. Decorative shapes are hidden from assistive technology. Busy states and status messages follow real requests, including errors, with no minimum wait imposed on a fast load.

## Data and device capabilities

- `Intl.DateTimeFormat` and IANA time zones keep the New York calendar, comparison city and draft times aligned through daylight saving transitions.
- `fetch`, `AbortController`, Page Visibility and Intersection Observer support bounded requests, foreground polling and lazy work. Expired availability cannot generate meeting suggestions.
- Session credentials and the server’s tool list determine available private commands. Calendar writes use the existing permissions and conditional requests. Private calendar data stays outside the public site and portable edition.
- Quick Search preferences use browser storage when available. Typed queries and form entries stay out of the saved preferences. Fragment URLs and the History API preserve direct links to screenshots.
- The Printed frame has an opaque origin. Its sandbox and content security policy block outside connections and form navigation. The parent checks the sending window and open dialog. A request to review a sample must also come from the sandbox’s opaque origin. The message has a specific target origin and contains only model fields, budget and payment method. The customer’s contact details never enter the queue. The queue resets in memory.
- Canvas, WebGL, `requestAnimationFrame`, device pixel ratio and optional device hints support the globe and adaptive CPU viewer. The CPU preserves its static fallback. The portfolio can turn off costly effects under sustained frame delays or data-saving settings.

## Verification

Run the following commands from the repository root.

```sh
node --test tests/*.test.mjs
node cpu/tools/verify.mjs
node cpu/tools/verify-line.mjs
node cpu/tools/verify-viewer.mjs
```

Chromium checks covered light and dark appearance at 320, 390, 768 and 1440 CSS pixels, widths through 2560 pixels, 150% text sizing, forced colors, reduced motion, keyboard operation, touch emulation and scripting disabled. The walkthroughs exercised session access, command aliases and CPU chapter jumps, online-first status ordering, gallery sharing and focus, both Printed order paths, approval, denial and hiding a print, the JB-X alias collision, BadAvo data splitting, the CPU replay, calendar edits and status undo against local data.

The automated accessibility pass uses axe-core tags for WCAG 2.0 A and AA, 2.1 AA and 2.2 AA. Automated checks cover only a subset of accessibility requirements. Screen reader review, physical devices, Safari and Firefox require separate testing. No production services or real user accounts are needed for the local checks.

For the optional interaction regression tests, install the Python Playwright package and its Chromium browser, then run `python3 tests/portfolio_browser.py`. Alternatively, point `CHROMIUM_EXECUTABLE` to an installed Chromium. The test starts a temporary loopback server and rejects browser requests outside it.
