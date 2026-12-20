# Review ches.dev locally

From the portfolio folder, run the following command with Python 3.10 or newer.

```sh
python3 demo.py 3015
```

Open [the portfolio](http://127.0.0.1:3015/). The server binds only to the local computer. If that port is busy, choose another port and use it in the address. On Windows, use `py -3 demo.py 3015`. Python needs time zone data for New York. On systems without an IANA time zone database, install the `tzdata` package.

The preview starts with a sample session. Choose **Tools → Sign out** to see the public view and **Sign in** to restore local access. The only workspaces in this session are [Calendar](http://127.0.0.1:3015/calendar/) and [Service status](http://127.0.0.1:3015/service-status/). Their data is fictional. Restarting the preview resets the sample data. No credentials are required.

## Things to try

1. Open [Printed](http://127.0.0.1:3015/projects/printed/). Change screenshots, enlarge one and use the arrow keys, a swipe or the on-screen controls. On smaller displays, the magnifier switches between fit and actual size. **Try the storefront** opens the archived customer site. Select **Create Order** and switch between a Thingiverse model and a custom part. Use sample details. Closing the preview discards the form. The dashboard screenshot and external link show the published sample dashboard.
2. Open any of the three BadAvo screens from the homepage. In [the dataset explorer](http://127.0.0.1:3015/projects/badavo/#data-lab-title), compare random photo splits with splits by avocado. The experiment measures overlap between sets.
3. In [JB-X](http://127.0.0.1:3015/projects/jb-x/), try `help val`, `help value` and `help calc`. Change the import order to inspect the two functions registered for `calc`. The preview reads the Python command definitions locally. The original CLI handles item requests.
4. Step through the addition in Selected work. Open [the recorded CPU replay](http://127.0.0.1:3015/cpu/#run) and step through a game tick.
5. Open Quick Search with Command K or Control K. Try a project name, **Calendar availability** or **Contact**. Compare two cities and choose a meeting time. The email link opens a draft and reserves nothing.
6. In Calendar, create or edit a sample event. The local server supports basic daily, weekly, monthly and yearly recurrence presets. In Service status, toggle a sample service and use Undo.

## Single-file edition

The separate `ches-dev.html` contains the public portfolio, project walkthroughs, screenshots, CPU data, icons, fonts and archived Printed form. Download and open it in a modern browser with JavaScript enabled. The calendar and service readings are samples. Sign-in and the private workspaces require the Python preview. External source, store, dashboard and email links still open their respective destinations.

For browser behavior, tests and limitations, see [STANDARDS.md](STANDARDS.md). [SOURCES.md](static/assets/SOURCES.md) describes the artwork, code and datasets.
