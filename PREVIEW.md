# ches.dev local review

The full demo includes the public portfolio, Calendar, Service status, Drop, Convert, Links and Booking. In the extracted **ches-studio** folder, run `python3 start.py` and open [127.0.0.1:3002](http://127.0.0.1:3002/). On Windows use `py -3 start.py`. The first run needs access to npm, Python 3.10 or later with time zone data, and Node.js 22.12 or later with npm. Node 24 LTS is the tested version. Use `python3 start.py 3010` if the default port is busy.

From separate checkouts, run `python3 ../ches-app-services/images/demo/start.py --portfolio .` in the portfolio root. The matching branch in both repositories is `codex/ches-studio`. The launch script verifies prerequisites, installs locked dependencies under the two service packages on first use or after a lockfile change, compiles TypeScript and starts a loopback server. Use the numeric loopback host printed in the terminal.

### Three ways to review

- **Single HTML file.** Save `ches-dev.html` and open it in a modern browser with JavaScript enabled. The homepage, project walkthroughs, CPU data, images and fonts are embedded. Calendar availability and service status use generated samples. Choose Apps to look through the workspace screenshots. External project links still need the internet.
- **Portfolio alone.** From this directory run `python3 demo.py`. The Python server provides a sample calendar, account and services. The separate app workspaces require the full demo.
- **Full local suite.** Use the launcher above. Open **Local demo** in the lower left for the sample account, guest invitation and collection. You can also use Tools or Quick Search. A restart creates fresh guest links and resets server-side samples. Local browser preferences can persist. Use a private window for a fresh set of preferences. Stop with Ctrl+C.

## Walkthrough

1. Open Tide in the homepage Drop window. Move through wallpapers with arrow keys or a swipe. Use a picture as the background or transfer it to Convert. Change the size and download a real image. Try your own file. The small converter works entirely in the tab.
2. Try Calendar and Links in the dock. The public calendar and the full schedule share one availability response. Selecting an opening prepares an email in your mail client. Sending it and confirming a meeting are separate actions. The Links preview generates a scannable PNG locally.
3. Use Command+K or Ctrl+K. Try the archive, a project name, a workspace or a local command. Use the settings in Quick Search to change its shortcut or pin commands.
4. In Selected work, compare the CPU addition with the existing [recorded replay](http://127.0.0.1:3002/cpu/#run). In BadAvo, split photos by fruit and inspect individual examples. In Printed, change the vase, download an STL, inspect a layer and continue to the sample order. JB-X shows how a typed command resolves to a registry entry.
5. Compare local times by dragging the globe or selecting a city. The day, duration and second time zone in [Suggest a time](http://127.0.0.1:3002/#availability) update the email links. The calendar view reports availability only.
6. In [Calendar](http://127.0.0.1:3002/calendar/), search a 14-day agenda or find a gap. Drag on the day or week grid or use New event. Save a sample event, mark it private, and check that the public page shows only the occupied interval. In [Service status](http://127.0.0.1:3002/service-status/), change a monitor and try Undo. This changes the reported monitoring state.
7. In [Drop](http://127.0.0.1:3002/admin), paste or upload sample files. Switch between grid and list, preview and zoom, filter by name and access, or Shift-click two checkboxes for a range. Select images for a ZIP, or choose public files to make a collection. Test the resulting page and try disabling a link.
8. In [Convert](http://127.0.0.1:3002/convert/), try the sample, move the comparison slider or pick several images for local ZIP export. Server batch conversion requires a Linux host with its isolated media worker and codecs. This workspace cannot start that worker.
9. In [Links](http://127.0.0.1:3002/go/), paste a destination with a tracking parameter. Preview cleanup, undo it, set an alias and create a real local redirect. Search, pause and resume it. QR codes for loopback URLs only work on the same computer with the demo running.
10. In [Booking](http://127.0.0.1:3002/book/), inspect a weekly template and draft a schedule. Open Guest invitation in Local demo, pick an offered time and submit a sample name. Download the confirmed event or print its receipt. The matching entry appears in the Projects calendar.

## Data and boundaries

The sample account has no connection to a real identity provider. The simulator reads its existing schematic and recordings. The dataset split is a reproducible teaching example. The site runs no Core ML inference. The sample order does not reach a store. The independent Printed storefront archive loads only through an explicit action on the published project page. Local review uses the original cover and a separate link to that archive.

The app demo uses the real route handlers with a temporary file library, SQLite database and synthetic identity. Calendar and monitoring responses come from local fixtures. They cannot send reminders, update iCloud, restart a service or change a production account. The local calendar implements a subset of recurrence rules. Closing a browser tab does not stop the server. Use sample files only. Restarting discards access to the prior library. An abnormal process exit can leave a temporary directory on disk.

[Browser support, standards and verification](STANDARDS.md) · [Project sources](static/assets/SOURCES.md) · [Behavior contract](UX-CONTRACT.md)
