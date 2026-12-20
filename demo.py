"""Loopback-only portfolio preview. No upstream requests or persistent writes."""
import json
import re
import sys
from datetime import datetime, timedelta
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Lock
from urllib.parse import parse_qs, urlsplit
from uuid import uuid4
from zoneinfo import ZoneInfo

BANNER = """
<details class="local-preview" style="position:fixed;bottom:10px;left:10px;z-index:400;
    background:#122035;color:#fff;padding:5px 12px;border-radius:12px;border:1px solid #ffffff38;
    box-shadow:0 6px 20px #0003;font:600 12px/2 system-ui">
  <summary style="cursor:pointer">Local demo</summary>
  <div style="display:grid;gap:5px;padding-block:8px">
    <span>Sample data · resets on restart</span>
    <a href="/">Portfolio</a><a href="/calendar/">Calendar</a>
    <a href="/service-status/">Service status</a>
  </div>
</details>"""
ROOT = Path(__file__).resolve().parent
ZONE = ZoneInfo("America/New_York")
DAY = timedelta(days=1)
CALENDARS = [
    dict(id="studio", name="Projects", writable=True),
    dict(id="personal", name="Personal", writable=True),
    dict(id="sports", name="Sports", writable=False),
]
SERVICES = [
    ("api", "Portfolio API", "web"),
    ("media", "Image library", "web"),
    ("build", "Redstone lab", "minecraft"),
    ("world", "Survival", "minecraft"),
]
disabled = {"world"}
events = {}
lock = Lock()


def midnight():
    return datetime.now(ZONE).replace(hour=0, minute=0, second=0, microsecond=0)


def local(value, zone):
    return datetime.fromisoformat(value).replace(tzinfo=zone)


def stamp(value, all_day):
    return value.date().isoformat() if all_day else value.isoformat(timespec="minutes")[:16]


def expand(event):
    """Materialize bounded sample series. All instances retain their local clock time."""
    zone = ZoneInfo(event["timeZone"])
    start, end = (local(event[k], zone) for k in ("start", "end"))
    if end <= start:
        raise ValueError("invalid_event_dates")
    rule = event.get("recurrence", "")
    if not rule:
        yield start, end
        return
    if rule not in ("FREQ=DAILY", "FREQ=WEEKLY", "FREQ=MONTHLY", "FREQ=YEARLY"):
        raise ValueError("invalid_recurrence")
    for i in range(120):
        if rule in ("FREQ=DAILY", "FREQ=WEEKLY"):
            date = start + DAY * i * (7 if rule == "FREQ=WEEKLY" else 1)
        else:
            years, month = divmod(start.month - 1 + i * (12 if rule == "FREQ=YEARLY" else 1), 12)
            try:
                date = start.replace(year=start.year + years, month=month + 1)
            except ValueError:
                continue
        yield date, date + (end - start)


def store_event(calendar, event, uid=None, occurrence=None):
    instances = list(expand(event))
    uid = uid or uuid4().hex
    if occurrence is None:
        events[uid] = {}
    etag = uuid4().hex
    for start, end in instances:
        key = occurrence or start.isoformat()
        series = events[uid][key]["series"] if occurrence else event
        events[uid][key] = dict(
            event, id=uid, calendarId=calendar, writable=calendar != "sports",
            start=stamp(start, event["allDay"]), end=stamp(end, event["allDay"]),
            startsAt=start.isoformat(), endsAt=end.isoformat(), etag=etag,
            recurring=bool(series.get("recurrence")), series=series, recurrenceId=key,
        )
        if occurrence:
            break


# Keep the current week populated, including when the demo runs on Sunday.
monday = midnight() - DAY * midnight().weekday()
for offset, hour, duration, title, calendar in [
    (0, 9, 1.5, "Design lab", "studio"),
    (0, 13, 1, "Lunch", "personal"),
    (1, 10.5, 2, "Print workshop", "studio"),
    (1, 16, 2, "Practice", "sports"),
    (2, 8, 1.5, "Training", "sports"),
    (2, 12, 1.5, "Study group", "personal"),
    (3, 9.5, 2, "Register tests", "studio"),
    (3, 15, 1, "Film review", "sports"),
    (4, 11, 1, "Library", "personal"),
    (4, 14, 2, "Logic review", "studio"),
    (5, 10, 2, "Build review", "studio"),
    (5, 15, 2, "Practice", "sports"),
    (6, 12, 1, "Lunch", "personal"),
    (7, 16, 2, "Redstone walkthrough", "studio"),
    (8, 9, 2, "Study group", "personal"),
    (9, 13, 3, "Print workshop", "studio"),
    (10, 11, 1, "Training", "sports"),
    (12, 10, 1, "Practice", "sports"),
]:
    date = monday + DAY * offset + timedelta(hours=hour)
    store_event(calendar, dict(
        title=title, description={"studio": "(public)", "sports": "Bring water and running shoes."}.get(calendar, "(private)"),
        location="", timeZone=ZONE.key, allDay=False, start=stamp(date, False),
        end=stamp(date + timedelta(hours=duration), False), recurrence="", reminders=[],
    ))


def between(start, end):
    for series in events.values():
        for event in series.values():
            a, b = (datetime.fromisoformat(event[k]) for k in ("startsAt", "endsAt"))
            if a < end and b > start:
                yield event, max(start, a), min(end, b)


def availability(now):
    days = []
    busy_now = False
    for offset in range(-1, 6):
        start = midnight() + offset * DAY
        end = start + DAY
        day = dict(startsAt=start.isoformat(), endsAt=end.isoformat(),
                   busy=[], privateBusy=[], publicEvents=[])
        for event, a, b in between(start, end):
            interval = dict(startsAt=a.isoformat(), endsAt=b.isoformat())
            day["busy"].append(interval)
            busy_now |= a <= now < b
            notes = event["description"].lower()
            if event["calendarId"] != "sports" and "(public)" in notes and "(private)" not in notes:
                day["publicEvents"].append(dict(interval, title=event["title"], allDay=event["allDay"]))
            else:
                day["privateBusy"].append(interval)
        days.append(day)
    return dict(generatedAt=now.isoformat(), calendarCheckedAt=now.isoformat(),
                stale=False, nextChangeAt=None, availability="busy" if busy_now else "free",
                week=dict(timeZone=ZONE.key, days=days))


class Preview(SimpleHTTPRequestHandler):
    def __init__(self, *args):
        super().__init__(*args, directory=str(ROOT))

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def reply(self, value, status=200, mime="application/json"):
        data = value.encode() if isinstance(value, str) else json.dumps(value).encode()
        self.send_response(status)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        path = urlsplit(self.path).path
        if self.headers.get("Host") not in (f"127.0.0.1:{port}", f"localhost:{port}"):
            return self.send_error(403)
        self.origin = "http://" + self.headers["Host"]
        if path.startswith(("/site-auth/", "/calendar/v1/", "/service-status/v1/", "/v1/")):
            if self.command != "GET" and self.headers.get("Origin") != self.origin:
                return self.send_error(403)
            with lock:
                try:
                    return self.api(path)
                except (ValueError, KeyError, TypeError, OverflowError) as error:
                    return self.reply({"error": str(error)}, 400)
        if self.command != "GET":
            return self.send_error(405)
        file = Path(self.translate_path(self.path)).resolve()
        if not file.is_relative_to(ROOT) or any(p.startswith(".") for p in file.relative_to(ROOT).parts):
            return self.send_error(404)
        if file.is_dir():
            if not path.endswith("/"):
                return super().do_GET()
            file = (file / "index.html").resolve()
        if not file.is_relative_to(ROOT) or file.suffix.lower() not in {
            ".html", ".css", ".js", ".mjs", ".svg", ".webp", ".png", ".jpg", ".woff2",
            ".ico", ".ttf", ".asm", ".schem", ".webmanifest", ".txt", ".json"
        }:
            return self.send_error(404)
        if file.is_file() and file.suffix in (".html", ".js"):
            # Only the local responses change. Keep external project and Authentik links intact.
            source = file.read_text().replace("https://api.ches.dev", self.origin)
            if file.name in ("account.js", "calendar.js", "keyboard.js"):
                source = source.replace("https://ches.dev/", self.origin + "/")
            source = source.replace("iCloud calendars", "Sample calendars")
            source = source.replace("iCloud sync", "Local session").replace(
                "Changes appear in your connected calendar apps.",
                "Restart the demo to reset these sample events.")
            source = source.replace("Your calendar apps deliver the alerts.", "The demo stores reminders without sending alerts.")
            source = source.replace("Use an iCalendar rule for custom days, intervals, or an end date.",
                                    "The sample server supports daily, weekly, monthly and yearly presets only.")
            if file.name == "index.html" and file.parent.name=="printed":
                source=source.replace('id="store-preview" hidden','id="store-preview"')
                source=source.replace('data-src="https://ches.dev/3D-Printing-Order-Management/index.html?embed=1"', 'hidden')
            if file.suffix == ".html":
                source = re.sub(r'(<body[^>]*>)', lambda m: m[0] + BANNER, source, count=1)
            return self.reply(source, mime=self.guess_type(str(file)) + "; charset=utf-8")
        return super().do_GET()

    def do_HEAD(self):
        return self.send_error(405)

    do_POST = do_PATCH = do_DELETE = do_GET

    def list_directory(self, path):
        return self.send_error(404)

    def api(self, path):
        now = datetime.now(ZONE)
        params = parse_qs(urlsplit(self.path).query)
        length = int(self.headers.get("Content-Length", 0))
        if not 0 <= length <= 100000:
            return self.send_error(413)
        data = json.loads(self.rfile.read(length)) if length else {}
        if path == "/site-auth/login":
            self.send_response(303)
            self.send_header("Set-Cookie", "preview_out=; Max-Age=0; Path=/; SameSite=Strict")
            self.send_header("Location", {"calendar": "/calendar/", "service-status": "/service-status/"}.get(params.get("returnTo", [""])[0], "/"))
            return self.end_headers()
        if path == "/site-auth/logout" and self.command == "POST":
            self.send_response(200)
            self.send_header("Set-Cookie", "preview_out=1; Path=/; SameSite=Strict")
            self.send_header("Content-Type", "application/json")
            self.end_headers()
            return self.wfile.write(b'{"logoutUrl":"/"}')
        signed_in = "preview_out=1" not in self.headers.get("Cookie", "")
        if path == "/site-auth/session":
            tools = [self.origin + p for p in ("/calendar/", "/service-status/")]
            return self.reply(dict(authenticated=True, calendarUrl=tools[0], toolUrls=tools)
                              if signed_in else dict(authenticated=False))
        if path == "/v1/availability":
            return self.reply(availability(now))
        if not signed_in and path != "/v1/services":
            return self.reply({}, 401)
        if path in ("/v1/services", "/service-status/v1/services"):
            if path.startswith("/service-status") and self.command == "PATCH":
                (disabled.add if data["disabled"] else disabled.discard)(data["id"])
            return self.reply(dict(generatedAt=now.isoformat(), stale=False, services=[
                dict(id=k, name=name, category=category, active=k not in disabled,
                     state="disabled" if k in disabled else "running", checkedAt=now.isoformat())
                for k, name, category in SERVICES]))
        if path == "/calendar/v1/calendars":
            return self.reply(dict(calendars=CALENDARS, timeZone=ZONE.key))
        match = re.fullmatch(r"/calendar/v1/calendars/(studio|personal|sports)/events(?:/(\w+))?", path)
        if not match:
            return self.reply({}, 404)
        calendar, uid = match.groups()
        if self.command == "GET":
            dates = [datetime.fromisoformat(params[k][0].replace("Z", "+00:00")) for k in ("from", "to")]
            return self.reply(dict(events=[e for e, _, _ in between(*dates) if e["calendarId"] == calendar]))
        if calendar == "sports":
            return self.reply(dict(error="calendar_read_only"), 403)
        if self.command == "POST" and not uid:
            store_event(calendar, data)
            return self.reply({})
        deleting = self.command == "DELETE"
        scope = params["scope"][0] if deleting else data["scope"]
        key = params.get("recurrenceId", [None])[0] if deleting else data.get("recurrenceId")
        series = events[uid]
        target = series[key] if key else next(iter(series.values()))
        if target["calendarId"] != calendar or target["etag"] != self.headers.get("If-Match"):
            return self.reply(dict(error="event_changed_refresh_required"), 412)
        if deleting:
            if scope == "series" or len(series) == 1:
                del events[uid]
            else:
                del series[key]
        else:
            store_event(calendar, data["event"], uid, None if scope == "series" else key)
        return self.reply({})


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 3002
    with ThreadingHTTPServer(("127.0.0.1", port), Preview) as server:
        port = server.server_port
        print(f"Local sample portfolio at http://127.0.0.1:{port}/", flush=True)
        server.serve_forever()
