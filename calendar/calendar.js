import '../static/desk/icons.js?v=folio1';
import {bindDraft,renderAgenda,renderMiniMonth} from './controls.js';

(() => {
  const api = "https://api.ches.dev",
    $ = (id) => document.getElementById(id),
    editor = $("event-editor"),
    form = $("event-form"),
    confirm = $("confirm-action");
  const compactSidebar=matchMedia("(max-width: 900px)");
  const calendarMenu=$("manage-calendars");
  function setCalendarMenu(open){
    calendarMenu.setAttribute("aria-expanded",String(open));
    $("calendar-settings").hidden=compactSidebar.matches && !open;
  }
  setCalendarMenu(false);
  calendarMenu.addEventListener('click',()=>setCalendarMenu(calendarMenu.getAttribute('aria-expanded')!=='true'));
  compactSidebar.addEventListener('change',()=>setCalendarMenu(false));
  let calendars = [],
    events = [],
    timeZone = "America/New_York",
    online = false,
    loading = false,
    selected = null,
    busy = false,
    dirty = false,
    pendingConfirm = null,
    requestId = null,
    checkingFreeTime = false,
    loadVersion = 0;
  const errors = {
    calendar_permission_required:
      "Your account does not have calendar access. Ask the owner to enable calendar access for you.",
    event_changed_refresh_required:
      "This event changed in iCloud. Close the editor and refresh before saving.",
    calendar_read_only: "This calendar is read-only.",
    invalid_event_dates:
      "Check the start and end dates. The end must be after the start.",
    invalid_time_zone: "Enter a valid time zone, such as America/New_York.",
    invalid_recurrence: "Check the custom recurrence rule.",
    invalid_reminders:
      "Use up to five whole-minute reminder values between 0 and 525600.",
    idempotency_key_reused:
      "That save may already have completed. Close the editor and refresh before changing it.",
    scheduled_event_requires_calendar_client:
      "Invitation changes need a scheduling-aware calendar app.",
    recurrence_too_large: "This recurring event is too large to expand safely.",
    unsupported_event_data:
      "A calendar event could not be read safely. Try another calendar.",
  };
  async function request(path, options = {}) {
    let response;
    try {
      response = await fetch(api + path, {
        ...options,
        credentials: "include",
        cache: "no-store",
        signal: AbortSignal.timeout(26000),
        headers: {
          ...(options.body ? { "Content-Type": "application/json" } : {}),
          ...options.headers,
        },
      });
    } catch {
      throw Object.assign(
        new Error(
          "Calendar offline. This server must be on to load or save events.",
        ),
        { offline: true },
      );
    }
    let data;
    try {
      data = await response.json();
    } catch {
      throw Object.assign(
        new Error("Calendar service unavailable. Try again later."),
        { offline: true },
      );
    }
    if (!response.ok) {
      if (response.status === 401) {
        events = [];
        location.replace(api + "/site-auth/login?returnTo=calendar");
      }
      throw Object.assign(
        new Error(
          errors[data.error] ??
            (response.status >= 500
              ? "Calendar offline. Your events remain in iCloud; refresh when the server is back."
              : "Unable to complete this request. Refresh and try again."),
        ),
        { status: response.status, offline: response.status >= 500 },
      );
    }
    return data;
  }
  function message(title, description, retry = true) {
    $("access-title").textContent = title;
    $("access-description").textContent = description;
    $("access-message").hidden = false;
    $("retry-access").hidden = !retry;
  }
  function unavailable(error) {
    online = false;
    clearSuggestions();
    $("new-event").disabled = true;
    $("find-free-time").disabled = true;
    $("delete-event").disabled = true;
    $("save-event").disabled = true;
    $("calendar-status").textContent = "Calendar offline";
    message("Calendar is unavailable", error.message);
  }
  function localToday() {
    return dateKey(Date.now());
  }
  function nextDay(date, amount = 1) {
    const d = new Date(date + "T12:00:00Z");
    d.setUTCDate(d.getUTCDate() + amount);
    return d.toISOString().slice(0, 10);
  }
  function localInstant(date, hour = 0) {
    const [y, m, d] = date.split("-").map(Number),
      wanted = Date.UTC(y, m - 1, d, hour);
    let guess = wanted;
    const fmt = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    });
    for (let n = 0; n < 4; n++) {
      const parts = Object.fromEntries(
        fmt.formatToParts(new Date(guess)).map((p) => [p.type, p.value]),
      );
      const seen = Date.UTC(
        +parts.year,
        +parts.month - 1,
        +parts.day,
        +parts.hour,
        +parts.minute,
        +parts.second,
      );
      guess += wanted - seen;
    }
    return new Date(guess).toISOString();
  }
  function button(label, action) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    b.addEventListener("click", action);
    return b;
  }
  const palette = [
    "#007aaf",
    "#9850a4",
    "#327c4a",
    "#b05c20",
    "#bd4054",
    "#5365b7",
  ];
  let activeDate = "",
    view = matchMedia("(max-width: 760px)").matches ? "day" : "week",
    visibleCalendars = new Set(),
    initialized = false,
    loadedRange = "",
    dayFormatter,
    eventSpans = new WeakMap();
  const dateKey = (value) => {
    const pieces=(dayFormatter ??= new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    })).formatToParts(new Date(value));
    return ["year","month","day"].map(key=>pieces.find(part=>part.type===key).value).join("-");
  };
  const dateLabel = (day, options) =>
    new Intl.DateTimeFormat(undefined, { timeZone: "UTC", ...options }).format(
      new Date(day + "T12:00:00Z"),
    );
  function visibleDays() {
    if (view === "day") return [activeDate];
    if (view === "agenda") return Array.from({length:14},(_,i)=>nextDay(activeDate,i));
    const d = new Date(activeDate + "T12:00:00Z");
    if (view === "month") d.setUTCDate(1);
    const start = nextDay(
      d.toISOString().slice(0, 10),
      -((d.getUTCDay() + 6) % 7),
    );
    return Array.from({ length: view === "week" ? 7 : 42 }, (_, i) =>
      nextDay(start, i),
    );
  }
  function range() {
    const days = visibleDays();
    return { from: localInstant(days[0]), to: localInstant(nextDay(days.at(-1))) };
  }

  let suggestionVersion=0;
  function clearSuggestions(){
    suggestionVersion++;
    $("free-times").replaceChildren();
    $("free-times").hidden=true;
    $("free-time-result").textContent="";
  }
  function draft(start,end){
    if(!online || loading || busy || editor.open || $("new-event").disabled) return;
    openEditor(null,{start,end});
  }
  async function findFreeTime() {
    if (!online || checkingFreeTime || loading) return;
    clearSuggestions();
    const version=suggestionVersion;
    const control = $("find-free-time"), result = $("free-time-result");
    const checked = calendars.filter(calendar => visibleCalendars.has(calendar.id));
    if (!checked.length) {
      result.textContent = "Select at least one calendar to check for free time.";
      return;
    }
    const now = Date.now(), today = localToday(), zone = timeZone;
    const days = Array.from({length: 14}, (_, offset) => nextDay(today, offset));
    const from = localInstant(today), to = localInstant(nextDay(days.at(-1)));
    const minutes=Number($("free-length").value);
    const quarter = 15 * 60 * 1000, duration = minutes * 60000;
    $("free-length").disabled=true;
    checkingFreeTime = true;
    control.disabled = true;
    result.textContent = "Checking the selected calendars for the next two weeks…";
    try {
      const responses = await Promise.all(checked.map(calendar => request(
        "/calendar/v1/calendars/" + encodeURIComponent(calendar.id) + "/events?" + new URLSearchParams({from, to}),
      )));
      if(version!==suggestionVersion || !online) return;
      if (zone !== timeZone || visibleCalendars.size !== checked.length ||
          checked.some(calendar => !visibleCalendars.has(calendar.id))) {
        result.textContent = "The selected calendars changed. Check again.";
        return;
      }
      const busyTimes = responses.flatMap(response => response.events.map(event => {
        const start = Date.parse(event.allDay ? localInstant(event.start.slice(0, 10)) : event.startsAt);
        const end = Date.parse(event.allDay ? localInstant(event.end.slice(0, 10)) : event.endsAt);
        if (!Number.isFinite(start) || !Number.isFinite(end)) throw new Error("Invalid event dates");
        return {start, end};
      }));
      const dateFormat = new Intl.DateTimeFormat(undefined, {weekday: "short", month: "short", day: "numeric", timeZone});
      const timeFormat = new Intl.DateTimeFormat(undefined, {hour: "numeric", minute: "2-digit", timeZone});
      const suggestions=[];
      for (const day of days) {
        const weekday = new Date(day + "T12:00:00Z").getUTCDay();
        if (weekday === 0 || weekday === 6) continue;
        const opening = Date.parse(localInstant(day, 9));
        const closing = Date.parse(localInstant(day, 17));
        const first = opening + Math.max(0, Math.ceil((now - opening) / quarter)) * quarter;
        for (let start = first; start + duration <= closing; start += quarter) {
          const end = start + duration;
          if (busyTimes.some(event => event.start < end && event.end > start)) continue;
          suggestions.push({start,end,day,opening});
          break;
        }
        if(suggestions.length===3) break;
      }
      if(!suggestions.length) {
        result.textContent="No "+minutes+"-minute gap on weekdays from 9 AM to 5 PM over the next two weeks.";
        return;
      }
      const writable=checked.some(c=>c.writable);
      result.textContent="Free on the selected calendars · "+zone.replaceAll('_',' ')+(writable?". Pick a time to draft an event.":"");
      const target=$("free-times");
      target.hidden=false;
      for(const {day,start,end,opening} of suggestions) {
        const stamp=instant=>{
          const offset=9*60+(instant-opening)/60000;
          return day+'T'+String(Math.floor(offset/60)).padStart(2,'0')+':'+String(offset%60).padStart(2,'0');
        };
        const text=dateFormat.format(start)+' · '+timeFormat.formatRange(start,end);
        const choice=button(text,()=>{
          if(version!==suggestionVersion) return;
          if(start<=Date.now()) {
            clearSuggestions();
            result.textContent="That time has passed. Check again for a new suggestion.";
          } else draft(stamp(start),stamp(end));
        });
        choice.disabled=!writable;
        choice.title=writable?"Create a draft at "+text:"Read-only calendars";
        target.append(choice);
      }
    } catch {
      if(version===suggestionVersion)result.textContent = "Could not check every selected calendar. Try again.";
    } finally {
      checkingFreeTime = false;
      $("free-length").disabled=false;
      control.disabled = !online || loading;
    }
  }
  function calendarColor(id, index = calendars.findIndex((c) => c.id === id)) {
    return id === "sports"
      ? "var(--calendar-sports)"
      : palette[Math.max(0, index) % palette.length];
  }
  function eventDays(event) {
    if (eventSpans.has(event)) return eventSpans.get(event);
    const span = {
      start: event.allDay ? event.start.slice(0, 10) : dateKey(event.startsAt),
      end: event.allDay
        ? event.end.slice(0, 10)
        : dateKey(new Date(new Date(event.endsAt).getTime() - 1)),
    };
    eventSpans.set(event, span);
    return span;
  }
  function onDay(event, day) {
    const span = eventDays(event);
    return (
      span.start <= day && (event.allDay ? span.end > day : span.end >= day)
    );
  }
  function filtered() {
    return events.filter((e) => visibleCalendars.has(e.calendarId));
  }
  // Keep the editor and portfolio availability in sync through iCloud Notes.
  function availabilityTag(description = "") {
    if (/\(private\)/i.test(description)) return "private";
    return /\(public\)/i.test(description) ? "public" : "";
  }

  const clocks=new Map();
  function timeFormat(zone,hourly=false) {
    const key=zone+(hourly?"-hour":"-minute");
    if(!clocks.has(key))clocks.set(key,new Intl.DateTimeFormat(undefined,{
      timeZone:zone,hour:"numeric",minute:hourly?undefined:"2-digit"
    }));
    return clocks.get(key);
  }
  function eventButton(event, compact = false) {
    const b = button("", () => openEditor(event));
    b.className = "calendar-event" + (compact ? " compact" : "");
    const sports = event.calendarId === "sports";
    b.classList.toggle("sports-event", sports);
    b.style.setProperty("--event-color", calendarColor(event.calendarId));
    const title = document.createElement("strong");
    title.textContent = event.title || "Untitled event";
    const meta = document.createElement("span");
    if(event.allDay) meta.textContent="All day";
    else {
      const start=new Date(event.startsAt),end=new Date(event.endsAt);
      const hourly= !compact && view==="week" && timeFormat(timeZone).formatToParts(start).some(part=>part.type==="minute"&&part.value==="00") && timeFormat(timeZone).formatToParts(end).some(part=>part.type==="minute"&&part.value==="00");
      meta.textContent=timeFormat(timeZone,hourly).formatRange(start,end).replace(/\s*–\s*/g,"–");
    }
    const tag = sports ? "private" : availabilityTag(event.description);
    const tagLabel = { private: "Private", public: "Public" }[tag];
    const titleRow = document.createElement("div");
    titleRow.className = "event-title-row";
    titleRow.append(title);
    if (tagLabel) {
      const badge = document.createElement("small");
      badge.className = "event-tag";
      badge.textContent = tagLabel;
      titleRow.append(badge);
    }
    b.append(titleRow, meta);
    if (sports && !compact && event.location) {
      const location = document.createElement("span");
      location.className = "calendar-event-location";
      location.textContent = event.location;
      b.append(location);
    }
    b.title = [
      event.title,
      meta.textContent,
      calendars.find((c) => c.id === event.calendarId)?.name,
      event.location,
      tagLabel,
      event.writable ? "" : "Read-only",
    ]
      .filter(Boolean)
      .join(" · ");
    b.setAttribute("aria-label", b.title);
    return b;
  }
  function renderToggles() {
    $("calendar-toggles").replaceChildren();
    calendars.forEach((c, i) => {
      const label = document.createElement("label");
      label.className = "calendar-toggle";
      const input = document.createElement("input");
      input.type = "checkbox";
      input.checked = visibleCalendars.has(c.id);
      input.style.setProperty("--calendar-color", calendarColor(c.id, i));
      input.addEventListener("change", () => {
        clearSuggestions();
        input.checked
          ? visibleCalendars.add(c.id)
          : visibleCalendars.delete(c.id);
        render();
        $("toggle-calendars").textContent = visibleCalendars.size
          ? "Hide all"
          : "Show all";
      });
      const text = document.createElement("span");
      text.textContent = c.name;
      label.append(input, text);
      if (!c.writable) {
        const small = document.createElement("small");
        small.textContent = "Read-only";
        label.append(small);
      }
      $("calendar-toggles").append(label);
    });
    $("toggle-calendars").textContent = visibleCalendars.size
      ? "Hide all"
      : "Show all";
  }
  function render() {
    if (!activeDate) return;
    const target = $("event-list"),
      days = visibleDays(),
      shown = filtered();
    const oldScroller = target.querySelector(".time-scroll"),
      scroll = oldScroller?.scrollTop,
      scrollLeft = oldScroller?.scrollLeft ?? 0;
    target.replaceChildren();
    target.dataset.view = view;
    $("range-title").textContent =
      view === "day"
        ? dateLabel(activeDate, {
            weekday: "long",
            month: "long",
            day: "numeric",
            year: "numeric",
          })
        : view === "month"
          ? dateLabel(activeDate, { month: "long", year: "numeric" })
          : dateLabel(days[0], { month: "short", day: "numeric" }) +
            " – " +
            dateLabel(days.at(-1), {
              month: "short",
              day: "numeric",
              year: "numeric",
            });
    $("calendar-zone").textContent = timeZone.replaceAll("_", " ");
    $("view-message").textContent = !online
      ? "Refresh to check your schedule."
      : !visibleCalendars.size
      ? "Select a calendar to show its events."
      : shown.length
        ? ""
        : "No events in this view. Your time is clear.";
    for (const b of document.querySelectorAll(".view-switch [data-view]"))
      b.setAttribute("aria-pressed", String(b.dataset.view === view));
    for (const [id, word] of [
      ["previous-month", "Previous"],
      ["next-month", "Next"],
    ])
      $(id).setAttribute("aria-label", word + " " + (view==="agenda"?"14 days":view));
    const today = localToday();
    renderMiniMonth($("mini-month"),{activeDate,today,days,events:shown,onDay,dateLabel,nextDay,choose(day){
      if(!loading)changeView(view==="agenda"?"agenda":"day",day);
    }});
    $("agenda-tools").hidden=view!=="agenda";
    const hint=document.querySelector(".calendar-footnote");
    const canDraft=online && calendars.some(calendar=>calendar.writable);
    hint.textContent=(view==="day"||view==="week") && canDraft?
      (matchMedia("(pointer:coarse)").matches?"Tap an empty time to draft an event.":"Click an empty time or drag across a range to draft an event.")+" Manage invitations in your calendar app.":
      "Select an event to see the details. Manage invitations in your calendar app.";
    if(view==="agenda"){
      const count=renderAgenda(target,{query:$("agenda-search").value,events:shown,days,calendars,dateLabel,onDay,eventButton,showDay:day=>changeView("day",day)});
      if(online && shown.length)$("view-message").textContent=count?count+(count===1?" event":" events")+" in this 14-day agenda.":"No matching events in this agenda.";
      return;
    }
    if (view === "month") {
      const grid = document.createElement("div");
      grid.className = "month-grid";
      days.slice(0, 7).forEach((day) => {
        const h = document.createElement("div");
        h.className = "month-weekday";
        h.textContent = dateLabel(day, { weekday: "short" });
        grid.append(h);
      });
      days.forEach((day) => {
        const cell = document.createElement("section");
        cell.className =
          "month-cell" +
          (day.slice(0, 7) !== activeDate.slice(0, 7) ? " outside-month" : "");
        cell.setAttribute("aria-label", dateLabel(day, { dateStyle: "full" }));
        const date = button(day.slice(-2).replace(/^0/, ""), () =>
          changeView("day", day),
        );
        date.className = "month-date" + (day === today ? " is-today" : "");
        date.setAttribute(
          "aria-label",
          "View " + dateLabel(day, { dateStyle: "full" }),
        );
        if (day === today) date.setAttribute("aria-current", "date");
        cell.append(date);
        const dayEvents = shown.filter((e) => onDay(e, day));
        dayEvents.slice(0, 3).forEach((e) => cell.append(eventButton(e, true)));
        if (dayEvents.length > 3) {
          const more = button(`+${dayEvents.length - 3} more`, () =>
            changeView("day", day),
          );
          more.className = "more-events";
          more.setAttribute(
            "aria-label",
            `View all ${dayEvents.length} events on ${dateLabel(day, { dateStyle: "full" })}`,
          );
          cell.append(more);
        }
        grid.append(cell);
      });
      target.append(grid);
      return;
    }
    const header = document.createElement("div");
    header.className = "time-header";
    header.style.setProperty("--days", days.length);
    const corner = document.createElement("span");
    corner.className = "time-corner";
    corner.textContent = "All day";
    header.append(corner);
    days.forEach((day) => {
      const col = document.createElement("div");
      col.className = "time-day-heading";
      const date = button("", () => changeView("day", day));
      date.className = "day-heading" + (day === today ? " is-today" : "");
      const name = document.createElement("span");
      name.textContent = dateLabel(day, { weekday: "short" });
      const num = document.createElement("strong");
      num.textContent = String(Number(day.slice(-2)));
      date.append(name, num);
      date.setAttribute(
        "aria-label",
        "View " + dateLabel(day, { dateStyle: "full" }),
      );
      col.append(date);
      shown
        .filter((e) => e.allDay && onDay(e, day))
        .forEach((e) => col.append(eventButton(e, true)));
      header.append(col);
    });
    const scroller = document.createElement("div");
    scroller.className = "time-scroll";
    scroller.tabIndex = 0;
    scroller.setAttribute("role", "region");
    scroller.setAttribute("aria-label", "24-hour " + view + " timeline");
    const grid = document.createElement("div");
    grid.className = "time-grid";
    grid.style.setProperty("--days", days.length);
    const axis = document.createElement("div");
    axis.className = "time-axis";
    for (let h = 0; h < 24; h++) {
      const tick = document.createElement("span");
      tick.style.top = h * 64 + "px";
      tick.textContent = new Intl.DateTimeFormat(undefined, {
        hour: "numeric",
        timeZone: "UTC",
      }).format(new Date(Date.UTC(2026, 0, 1, h)));
      axis.append(tick);
    }
    grid.append(axis);
    days.forEach((day) => {
      const col = document.createElement("div");
      col.className = "time-column" + (day === today ? " current-day" : "");
      if (canDraft) bindDraft(col,day,nextDay,(start,end)=>draft(start,end));
      const minute = (value) => {
        const parts = Object.fromEntries(
          new Intl.DateTimeFormat("en-GB", {
            timeZone,
            hour: "2-digit",
            minute: "2-digit",
            hourCycle: "h23",
          })
            .formatToParts(new Date(value))
            .map((p) => [p.type, p.value]),
        );
        return Number(parts.hour) * 60 + Number(parts.minute);
      };
      const items = shown
        .filter((e) => !e.allDay && onDay(e, day))
        .map((event) => ({
          event,
          start: dateKey(event.startsAt) < day ? 0 : minute(event.startsAt),
          end: dateKey(event.endsAt) > day ? 1440 : minute(event.endsAt),
        }))
        .sort((a, b) => a.start - b.start || b.end - a.end);
      let group = [],
        groupEnd = -1;
      const groups = [];
      for (const item of items) {
        // Allocate lanes by the visible height, including short events.
        item.end = Math.max(item.start + 24 * 60 / 64, item.end);
        if (group.length && item.start >= groupEnd) {
          groups.push(group);
          group = [];
          groupEnd = -1;
        }
        group.push(item);
        groupEnd = Math.max(groupEnd, item.end);
      }
      if (group.length) groups.push(group);
      for (const cluster of groups) {
        const lanes = [];
        for (const item of cluster) {
          let lane = lanes.findIndex((end) => end <= item.start);
          if (lane < 0) lane = lanes.length;
          lanes[lane] = item.end;
          item.lane = lane;
        }
        for (const item of cluster) {
          const b = eventButton(item.event);
          b.style.top = Math.min(1536-24,(item.start / 60) * 64) + "px";
          b.style.height =
            Math.max(24, ((item.end - item.start) / 60) * 64 - 2) + "px";
          b.style.left = `calc(${(item.lane / lanes.length) * 100}% + 3px)`;
          b.style.width = `calc(${100 / lanes.length}% - 6px)`;
          col.append(b);
        }
      }
      if (day === today) {
        const now = document.createElement("div");
        now.className = "now-line";
        now.style.top = (minute(new Date()) / 60) * 64 + "px";
        now.setAttribute("role", "img");
        now.setAttribute("aria-label", "Current time");
        col.append(now);
      }
      grid.append(col);
    });
    scroller.append(header, grid);
    target.append(scroller);
    scroller.scrollTop = scroll ?? 7 * 64 - 12;
    scroller.scrollLeft = scrollLeft;
  }
  function setNavigationLoading(value) {
    for (const b of document.querySelectorAll(
      ".date-navigation button,.view-switch button,#refresh-calendar,#month",
    ))
      b.disabled = value;
  }
  async function load() {
    const generation = ++loadVersion;
    clearSuggestions();
    $("find-free-time").disabled=true;
    loading = true;
    const requestedRange = range();
    const key = JSON.stringify(requestedRange);
    if (key !== loadedRange) {
      events = [];
      render();
    }
    $("event-list").setAttribute("aria-busy", "true");
    $("events-placeholder").hidden = key === loadedRange;
    $("calendar-status").textContent = "Syncing calendars…";
    $("view-message").textContent = "Loading your events…";
    setNavigationLoading(true);
    try {
      const results = await Promise.all(
        calendars.map(async (c) => {
          const data = await request(
            "/calendar/v1/calendars/" +
              encodeURIComponent(c.id) +
              "/events?" +
              new URLSearchParams(requestedRange),
          );
          return data.events.map((e) => ({
            ...e,
            calendarId: c.id,
            writable: e.writable && c.writable,
          }));
        }),
      );
      if (generation !== loadVersion) return;
      events = results
        .flat()
        .sort((a, b) =>
          Date.parse(a.startsAt ?? a.start)-Date.parse(b.startsAt ?? b.start),
        );
      loadedRange = key;
      online = true;
      if (editor.open && !busy) {
        $("save-event").disabled = false;
        $("delete-event").disabled = false;
      }
      $("access-message").hidden = true;
      $("calendar-status").textContent =
        "Updated " +
        new Date().toLocaleTimeString(undefined, {
          hour: "numeric",
          minute: "2-digit",
        });
      $("new-event").disabled = !calendars.some((c) => c.writable);
      $("find-free-time").disabled = checkingFreeTime;
      render();
    } catch (e) {
      if (generation !== loadVersion) return;
      events = [];
      render();
      $("view-message").textContent =
        "Events could not be loaded. Try refreshing.";
      if (e.offline) unavailable(e);
      else {
        online = false;
        $("new-event").disabled = true;
        $("find-free-time").disabled = true;
        $("save-event").disabled = true;
        $("delete-event").disabled = true;
        $("calendar-status").textContent = "Could not sync calendars";
        message("Could not load events", e.message);
      }
    } finally {
      if (generation === loadVersion) {
        loading = false;
        $("event-list").setAttribute("aria-busy", "false");
        $("events-placeholder").hidden = true;
        setNavigationLoading(false);
      }
    }
  }
  async function start() {
    if (loading || busy) return;
    const placeholder = $("calendar-placeholder");
    placeholder.hidden = !$("calendar-app").hidden;
    try {
      const state = await request("/site-auth/session");
      if (!state.authenticated) {
        online = false;
        events = [];
        $("calendar-app").hidden = true;
        $("new-event").disabled = true;
        location.replace(api + "/site-auth/login?returnTo=calendar");
        return;
      }
      if (state.calendarUrl !== "https://ches.dev/calendar/") {
        online = false;
        events = [];
        $("event-list").replaceChildren();
        $("calendar-app").hidden = true;
        $("new-event").disabled = true;
        message(
          "Calendar access required",
          errors.calendar_permission_required,
          false,
        );
        $("calendar-status").textContent = "No calendar permission";
        return;
      }
      const data = await request("/calendar/v1/calendars");
      calendars = data.calendars;
      timeZone = data.timeZone;
      dayFormatter = undefined;
      eventSpans = new WeakMap();
      visibleCalendars = new Set(
        calendars
          .filter((c) => !initialized || visibleCalendars.has(c.id))
          .map((c) => c.id),
      );
      initialized = true;
      $("event-calendar").replaceChildren();
      for (const c of calendars) {
        const o = document.createElement("option");
        o.value = c.id;
        o.textContent = c.name + (c.writable ? "" : " (read-only)");
        o.disabled = !c.writable;
        $("event-calendar").append(o);
      }
      if (!calendars.length) {
        online=false;
        clearSuggestions();
        $("find-free-time").disabled=true;
        events = [];
        $("event-list").replaceChildren();
        $("new-event").disabled = true;
        message("No calendars found", "Check your iCloud calendar connection.");
        return;
      }
      if (!activeDate) activeDate = localToday();
      $("month").value = activeDate.slice(0, 7);
      $("calendar-app").hidden = false;
      placeholder.hidden = true;
      $("toggle-calendars").disabled = false;
      renderToggles();
      render();
      await load();
    } catch (e) {
      unavailable(e);
    } finally {
      placeholder.hidden = true;
    }
  }
  function changeView(next, date = activeDate) {
    if(view==="agenda"&&next!=="agenda")$("agenda-search").value="";
    view = next;
    activeDate = date;
    $("month").value = activeDate.slice(0, 7);
    render();
    load();
  }
  function repeatChanged() {
    const value = $("repeat-frequency").value;
    $("custom-rule-label").hidden = value !== "custom";
    if (value !== "custom")
      $("event-recurrence").value = value ? "FREQ=" + value : "";
  }
  function fill(e) {
    $("event-title").value = e.title ?? "";
    const description = e.description ?? "";
    $("event-availability").value = availabilityTag(description);
    $("event-description").value = description.replace(
      /(?:\r?\n\r?\n)?\((?:public|private)\)$|\((?:public|private)\)/gi,
      "",
    );
    $("event-location").value = e.location ?? "";
    $("event-all-day").checked = e.allDay === true;
    $("event-start").type = e.allDay ? "date" : "datetime-local";
    $("event-end").type = e.allDay ? "date" : "datetime-local";
    $("event-start").value = e.start ?? "";
    $("event-end").value = e.allDay ? nextDay(e.end, -1) : (e.end ?? "");
    delete $("event-start").dataset.time;
    delete $("event-end").dataset.time;
    $("event-timezone").value = e.timeZone ?? timeZone;
    $("event-reminders").value = (e.reminders ?? []).join(", ");
    const simple = /^FREQ=(DAILY|WEEKLY|MONTHLY|YEARLY)$/.exec(
      e.recurrence ?? "",
    );
    $("repeat-frequency").value = !e.recurrence
      ? ""
      : simple
        ? simple[1]
        : "custom";
    $("event-recurrence").value = e.recurrence ?? "";
    repeatChanged();
    $("repeat-fields").hidden =
      selected?.recurring && $("edit-scope").value === "occurrence";
    $("editor-note").textContent = e.scheduled
      ? "This event has invitations. It can be viewed here; use your calendar app to change attendees or scheduling."
      : e.hasOtherReminders
        ? "This event has additional alarm types. They will be preserved unless you change the reminder field."
        : "";
    dirty = false;
  }
  function openEditor(event = null,suggestion=null) {
    delete $("event-reminders").dataset.changed;
    selected = event;
    requestId = crypto.randomUUID();
    busy = false;
    dirty = false;
    const sports = event?.calendarId === "sports";
    editor.classList.toggle("sports-view", sports);
    $("editor-source").textContent = sports ? "Sports · Read-only" : "Calendar event";
    $("event-fields").hidden = sports;
    $("sports-event-details").hidden = !sports;
    $("editor-error").textContent = "";
    if (sports) {
      $("event-fields").disabled = true;
      $("editor-title").textContent = event.title || "Sports";
      const when = new Intl.DateTimeFormat(undefined, {
        timeZone, month: "short", day: "numeric", weekday: "short",
        ...(event.allDay ? {} : { hour: "numeric", minute: "2-digit" }),
      });
      const end = new Date(Date.parse(event.endsAt) - (event.allDay ? 1 : 0));
      $("sports-event-when").textContent = when.formatRange(new Date(event.startsAt), end) +
        (event.allDay ? " · All day" : "");
      $("sports-event-location").textContent = event.location || "";
      $("sports-event-notes").textContent = event.description || "";
      $("sports-location-row").hidden = !event.location;
      $("sports-notes-row").hidden = !event.description;
      editor.showModal();
      editor.querySelector(".editor-body").scrollTop = 0;
      $("close-editor").focus();
      return;
    }
    $("editor-title").textContent = event
      ? event.writable
        ? "Edit event"
        : "View event"
      : "New event";
    $("scope-label").hidden = !event?.recurring;
    $("edit-scope").value = "occurrence";
    $("event-calendar").value =
      event?.calendarId ??
      (
        calendars.find((c) => visibleCalendars.has(c.id) && c.writable) ??
        calendars.find((c) => c.writable)
      )?.id;
    $("event-calendar").disabled = !!event;
    $("event-fields").disabled = !!event && !event.writable;
    $("save-event").hidden = !!event && !event.writable;
    $("save-event").disabled = !online;
    fill(
      event ?? {
        title: "",
        description: "",
        location: "",
        start: suggestion?.start ?? (activeDate || localToday()) + "T09:00",
        end: suggestion?.end ?? (activeDate || localToday()) + "T10:00",
        timeZone,
        allDay: false,
        recurrence: "",
        reminders: [],
      },
    );
    $("delete-event").hidden = !event?.writable;
    $("delete-event").disabled = !online;
    editor.showModal();
    editor.querySelector(".editor-body").scrollTop = 0;
    $("event-title").focus();
  }
  function confirmAction(title, description, label, action) {
    $("confirm-title").textContent = title;
    $("confirm-description").textContent = description;
    $("confirm-accept").textContent = label;
    $("confirm-cancel").textContent = "Cancel";
    pendingConfirm = action;
    confirm.showModal();
    $("confirm-cancel").focus();
  }
  function closeEditor() {
    if (busy) return;
    if (dirty)
      confirmAction(
        "Discard unsaved changes?",
        "Your changes have not been saved.",
        "Discard changes",
        () => {
          dirty = false;
          editor.close();
        },
      );
    else editor.close();
  }
  function values() {
    const allDay = $("event-all-day").checked;
    const title = $("event-title").value.trim(),
      start = $("event-start").value,
      end = $("event-end").value;
    if (!title) {
      $("event-title").focus();
      throw new Error("Enter an event title.");
    }
    if (!start || !end) {
      $("event-start").focus();
      throw new Error("Choose start and end dates.");
    }
    if (allDay ? end < start : end <= start) {
      $("event-end").focus();
      throw new Error(allDay ? "Choose a last day on or after the start date." : "Choose an end after the start.");
    }
    const notes = $("event-description").value;
    if (availabilityTag(notes)) {
      $("event-description").focus();
      throw new Error("Remove the marker from Notes and choose Public or Private under Availability tag.");
    }
    const tag = $("event-availability").value;
    const description = tag ? [notes, "(" + tag + ")"].filter(Boolean).join("\n\n") : notes;
    if (description.length > 20000) {
      $("event-description").focus();
      throw new Error("Shorten the notes so they fit with the availability tag.");
    }
    return {
      title,
      description,
      location: $("event-location").value,
      allDay,
      start,
      end: allDay ? nextDay(end) : end,
      timeZone: $("event-timezone").value,
      recurrence: $("event-recurrence").value,
      reminders: $("event-reminders").value.trim()
        ? $("event-reminders")
            .value.split(",")
            .map((x) => Number(x.trim()))
        : [],
      preserveReminders:
        !!selected?.hasOtherReminders && !$("event-reminders").dataset.changed,
    };
  }
  form.addEventListener("input", (e) => {
    if (e.target !== $("edit-scope")) dirty = true;
    if (e.target === $("event-reminders"))
      $("event-reminders").dataset.changed = "true";
  });
  $("edit-scope").addEventListener("change", () => {
    const wanted = $("edit-scope").value;
    const apply = () => {
      fill(wanted === "series" ? selected.series : selected);
      $("edit-scope").value = wanted;
      $("repeat-fields").hidden = wanted === "occurrence";
    };
    if (dirty) {
      $("edit-scope").value = wanted === "series" ? "occurrence" : "series";
      confirmAction(
        "Change editing scope?",
        "This replaces unsaved field changes with the selected occurrence or series.",
        "Change scope",
        apply,
      );
    } else apply();
  });
  function syncEventEnd() {
    const start = $("event-start").value;
    const end = $("event-end");
    if (!start) return;
    const day = start.slice(0, 10);
    let value = end.value;
    if (day > value.slice(0, 10)) value = day + value.slice(10);
    if (!$("event-all-day").checked && value <= start) {
      value = new Date(Date.parse(start + "Z") + 60 * 60_000).toISOString().slice(0, 16);
    }
    if (value !== end.value) end.value = value;
  }
  $("event-start").addEventListener("input", syncEventEnd);
  $("event-all-day").addEventListener("change", () => {
    const allDay = $("event-all-day").checked;
    for (const id of ["event-start", "event-end"]) {
      const input = $(id);
      const value = input.value;
      if (allDay) input.dataset.time = value.slice(11);
      input.type = allDay ? "date" : "datetime-local";
      input.value = value
        ? allDay ? value.slice(0, 10) : value + "T" + (input.dataset.time || "09:00")
        : "";
    }
    syncEventEnd();
  });
  $("repeat-frequency").addEventListener("change", repeatChanged);
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (busy || !online || (selected && !selected.writable)) return;
    let event;
    try {
      event = values();
    } catch (error) {
      $("editor-error").textContent = error.message;
      return;
    }
    busy = true;
    $("event-fields").disabled = true;
    $("save-event").disabled = true;
    $("save-event").textContent = "Saving…";
    $("editor-error").textContent = "";
    try {
      const calendar = selected?.calendarId ?? $("event-calendar").value;
      const url =
        "/calendar/v1/calendars/" +
        encodeURIComponent(calendar) +
        "/events" +
        (selected ? "/" + encodeURIComponent(selected.id) : "");
      await request(url, {
        method: selected ? "PATCH" : "POST",
        headers: selected
          ? { "If-Match": selected.etag }
          : { "Idempotency-Key": requestId },
        body: JSON.stringify(
          selected
            ? {
                event,
                scope: selected.recurring ? $("edit-scope").value : "series",
                recurrenceId: selected.recurrenceId,
              }
            : event,
        ),
      });
      dirty = false;
      editor.close();
      if(!selected) {
        visibleCalendars.add($("event-calendar").value);
        renderToggles();
        const date = event.start.slice(0,10);
        if(!visibleDays().includes(date)) {
          activeDate = date;
          $("month").value = date.slice(0,7);
        }
        if(view==="agenda")$("agenda-search").value="";
      }
      await load();
    } catch (error) {
      $("editor-error").textContent =
        error.message +
        (error.offline
          ? " Retry uses the same request key to avoid creating a duplicate."
          : "");
      if (error.offline) unavailable(error);
    } finally {
      busy = false;
      $("event-fields").disabled = !!selected && !selected.writable;
      $("event-calendar").disabled = !!selected;
      $("save-event").disabled = !online;
      $("save-event").textContent = "Save event";
    }
  });
  function deleteEvent(event) {
    if (!online) return;
    const recurring = event.recurring;
    const choose = () =>
      confirmAction(
        "Delete " + event.title + "?",
        recurring
          ? "Delete this occurrence only? To delete the entire series, use the series option below."
          : "This permanently removes the event from iCloud.",
        "Delete " + (recurring ? "occurrence" : "event"),
        () => remove("occurrence"),
      );
    const remove = async (scope) => {
      try {
        await request(
          "/calendar/v1/calendars/" +
            encodeURIComponent(event.calendarId) +
            "/events/" +
            encodeURIComponent(event.id) +
            "?" +
            new URLSearchParams({
              scope: recurring ? scope : "series",
              ...(recurring ? { recurrenceId: event.recurrenceId } : {}),
            }),
          { method: "DELETE", headers: { "If-Match": event.etag } },
        );
        await load();
      } catch (error) {
        if (error.offline) unavailable(error);
        else message("Could not delete event", error.message);
      }
    };
    if (recurring) {
      confirmAction(
        "Delete repeating event?",
        "Choose whether to remove this occurrence or the entire series.",
        "Only this occurrence",
        () => remove("occurrence"),
      );
      const series = button("Entire series", () => {
        confirm.close();
        confirmAction(
          "Delete the entire series?",
          "All occurrences of " + event.title + " will be removed from iCloud.",
          "Delete series",
          () => remove("series"),
        );
      });
      series.dataset.seriesDelete = "true";
      $("confirm-accept").before(series);
    } else choose();
  }
  $("confirm-cancel").addEventListener("click", () => {
    confirm.close();
    pendingConfirm = null;
  });
  confirm.addEventListener("close", () => {
    for (const b of confirm.querySelectorAll("[data-series-delete]"))
      b.remove();
  });
  $("confirm-accept").addEventListener("click", () => {
    const action = pendingConfirm;
    pendingConfirm = null;
    confirm.close();
    action?.();
  });
  editor.addEventListener("cancel", (e) => {
    e.preventDefault();
    closeEditor();
  });
  $("close-editor").addEventListener("click", closeEditor);
  $("cancel-editor").addEventListener("click", closeEditor);
  $("new-event").addEventListener("click", () => {
    delete $("event-reminders").dataset.changed;
    openEditor();
  });
  $("retry-access").addEventListener("click", start);
  $("refresh-calendar").addEventListener("click", load);
  $("find-free-time").addEventListener("click", findFreeTime);
  $("free-length").addEventListener("change",clearSuggestions);
  $("agenda-search").addEventListener("input",()=>{if(view==="agenda")render();});
  $("month").addEventListener("change", () => {
    if (/^\d{4}-\d{2}$/.test($("month").value))
      changeView(view, $("month").value + "-01");
  });
  for (const [id, amount] of [
    ["previous-month", -1],
    ["next-month", 1],
  ])
    $(id).addEventListener("click", () => {
      const d = new Date(activeDate + "T12:00:00Z");
      if (view === "month") {
        d.setUTCDate(1);
        d.setUTCMonth(d.getUTCMonth() + amount);
      } else d.setUTCDate(d.getUTCDate() + amount * (view==="agenda"?14:view === "week" ? 7 : 1));
      changeView(view, d.toISOString().slice(0, 10));
    });
  $("today").addEventListener("click", () => changeView(view, localToday()));
  for (const b of document.querySelectorAll(".view-switch [data-view]"))
    b.addEventListener("click", () => {
      changeView(b.dataset.view);
      if(b.dataset.view==="agenda")$("agenda-search").focus({preventScroll:true});
    });
  $("toggle-calendars").addEventListener("click", () => {
    clearSuggestions();
    visibleCalendars = visibleCalendars.size
      ? new Set()
      : new Set(calendars.map((c) => c.id));
    renderToggles();
    render();
  });
  $("delete-event").addEventListener("click", () => {
    if (selected && !busy && online) {
      const e = selected;
      const remove = () => {
        dirty = false;
        editor.close();
        deleteEvent(e);
      };
      if (dirty)
        confirmAction(
          "Discard unsaved changes?",
          "Your changes have not been saved.",
          "Discard changes",
          remove,
        );
      else remove();
    }
  });
  addEventListener("beforeunload", (e) => {
    if (dirty) {
      e.preventDefault();
      e.returnValue = "";
    }
  });

  setInterval(() => {
    if (!document.hidden && !editor.open && !checkingFreeTime && !$("free-times").contains(document.activeElement)) start();
  }, 60000);
  if (Intl.supportedValuesOf)
    for (const zone of Intl.supportedValuesOf("timeZone")) {
      const o = document.createElement("option");
      o.value = zone;
      $("time-zones").append(o);
    }
  addEventListener("offline", () => {
    loadVersion++;
    loading = false;
    $("event-list").setAttribute("aria-busy", "false");
    $("events-placeholder").hidden = true;
    setNavigationLoading(false);
    $("view-message").textContent =
      "Calendar offline. Refresh to check your schedule.";
    unavailable(
      new Error(
        "Your connection is offline. Unsaved editor changes remain here until you close this page.",
      ),
    );
  });
  addEventListener("online", () => {
    if (!editor.open) start();
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && !editor.open) start();
  });
  for (const id of [
    "retry-access",
    "previous-month",
    "next-month",
    "refresh-calendar",
    "close-editor",
    "cancel-editor",
    "confirm-cancel",
    "confirm-accept",
  ])
    $(id).disabled = false;
  start();
})();
