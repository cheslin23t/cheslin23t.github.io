"use strict";
(() => {
  const panel = document.querySelector("#availability");
  const link = document.querySelector(".availability-link");
  if (!panel || !link) return;
  const labels = document.querySelectorAll("[data-availability-label]");
  const detail = panel.querySelector("#availability-detail");
  const checked = panel.querySelector("#availability-checked");
  const weekStatus = panel.querySelector("#availability-week-status");
  const weekGrid = panel.querySelector("#availability-week-grid");
  const weekDays = panel.querySelector("#availability-week-days");
  const weekDetails = panel.querySelector("#availability-week-details");
  const weekPublic = panel.querySelector("#availability-week-public");
  const weekPublicDays = panel.querySelector("#availability-week-public-days");
  const weekZone = panel.querySelector("#availability-week-zone");
  const weekKey = panel.querySelector(".availability-week-key");
  const weekNow = panel.querySelector("#availability-week-now");
  const note = "Email me to arrange a time.";
  const format = new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  });
  const visible = new Set();
  let snapshot;
  let receivedAt = -Infinity;
  let lastStarted = -Infinity;
  let pending;
  let timer;
  let expiry;
  let weekClock;
  let renderedWeek = "";
  const hourMode=panel.querySelector("#schedule-hour-mode");
  const axis=weekGrid.querySelector(".availability-week-axis");
  let fullDay=false;
  const hourMs=3600000;
  const windowFor=day=>weekGrid.dataset.range==="daytime"
    ? {start:day.start+6*hourMs,end:day.start+21*hourMs}
    : day;
  hourMode.addEventListener("click",()=>{
    fullDay=!fullDay;
    renderedWeek="";
    renderWeek();
  });
  let selectedDay;
  let clockMarker;
  let clockLabel;
  let paused = false;
  let failed = false;
  const eligible = () => visible.size > 0 && !document.hidden && !paused;
  const date = (value) =>
    typeof value === "string" && Number.isFinite(Date.parse(value))
      ? Date.parse(value)
      : null;
  const setText = (element, text) => {
    if (element.textContent !== text) element.textContent = text;
  };
  function normalizeWeek(week, generatedAt) {
    if (!week || typeof week.timeZone !== "string" || week.days?.length !== 7)
      return null;
    try {
      const dayFormat = new Intl.DateTimeFormat(undefined, {
        timeZone: week.timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      });
      const days = week.days.map((day) => {
        const start = date(day.startsAt);
        const end = date(day.endsAt);
        if (start === null || end === null || end <= start ||
            !Array.isArray(day.busy) || !Array.isArray(day.publicEvents))
          throw new Error("Invalid schedule day");
        const interval = (item) => {
          const from = date(item.startsAt);
          const to = date(item.endsAt);
          if (from === null || to === null || from < start || to > end || from >= to)
            throw new Error("Invalid schedule interval");
          return { from, to };
        };
        return {
          start,
          end,
          busy: day.busy.map(interval),
          privateBusy: Array.isArray(day.privateBusy) ? day.privateBusy.map(interval) : null,
          publicEvents: day.publicEvents.map((event) => {
            if (typeof event.title !== "string" || typeof event.allDay !== "boolean")
              throw new Error("Invalid public event");
            return { ...interval(event), title: event.title, allDay: event.allDay };
          }),
        };
      });
      if (days.some((day, index) => index > 0 && day.start !== days[index - 1].end) ||
          dayFormat.format(days[1].start) !== dayFormat.format(generatedAt))
        return null;
      return { days, timeZone: week.timeZone };
    } catch {
      return null;
    }
  }
  function normalize(data) {
    if (
      !data ||
      typeof data.stale !== "boolean" ||
      date(data.generatedAt) === null ||
      !["free", "busy", "unknown"].includes(data.availability) ||
      !(
        data.calendarCheckedAt === null || date(data.calendarCheckedAt) !== null
      ) ||
      !(data.nextChangeAt === null || date(data.nextChangeAt) !== null)
    )
      throw new Error("Invalid availability response");
    const event = data.event;
    return {
      availability: data.availability,
      stale: data.stale,
      generatedAt: date(data.generatedAt),
      checkedAt: date(data.calendarCheckedAt),
      nextChange: date(data.nextChangeAt),
      week: normalizeWeek(data.week, date(data.generatedAt)),
      event:
        event &&
        typeof event.title === "string" &&
        event.title.trim() &&
        typeof event.allDay === "boolean" &&
        date(event.startsAt) !== null &&
        date(event.endsAt) !== null &&
        date(event.endsAt) > date(event.startsAt)
          ? {
              title: event.title,
              start: date(event.startsAt),
              end: date(event.endsAt),
              allDay: event.allDay,
            }
          : null,
    };
  }
  function element(tag, className, value) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value) node.textContent = value;
    return node;
  }
  function selectWeekDay(start) {
    selectedDay = start;
    weekDetails.hidden = !start;
    for (const day of weekDays.children) {
      day.firstElementChild.setAttribute("aria-expanded", String(day.dataset.start === start));
    }
    for (const detail of weekDetails.children) {
      detail.hidden = detail.dataset.start !== start;
    }
  }
  function unlabelledBusy(day) {
    const publicEvents = day.publicEvents.slice().sort((a, b) => a.from - b.from);
    return day.busy.flatMap(({ from, to }) => {
      const intervals = [];
      let cursor = from;
      for (const event of publicEvents) {
        if (event.from >= to || cursor >= to) break;
        if (event.to <= cursor) continue;
        if (event.from > cursor) intervals.push({ from: cursor, to: event.from });
        cursor = Math.max(cursor, event.to);
      }
      if (cursor < to) intervals.push({ from: cursor, to });
      return intervals;
    });
  }
  function eventLanes(events) {
    const placed = [];
    let group = [];
    let groupEnd = -Infinity;
    let laneEnds = [];
    const finishGroup = () => {
      for (const event of group) placed.push({ ...event, lanes: laneEnds.length });
    };
    for (const event of events.slice().sort((a, b) => a.from - b.from || b.to - a.to)) {
      if (event.from >= groupEnd) {
        finishGroup();
        group = [];
        laneEnds = [];
      }
      const available = laneEnds.findIndex((end) => end <= event.from);
      const lane = available === -1 ? laneEnds.length : available;
      laneEnds[lane] = event.to;
      group.push({ ...event, lane });
      groupEnd = Math.max(groupEnd, event.to);
    }
    finishGroup();
    return placed;
  }
  function positionBlock(block, interval, day) {
    const {start,end}=windowFor(day);
    const from=Math.max(interval.from,start);
    const to=Math.min(interval.to,end);
    if(to<=from)return false;
    block.style.top=100*(from-start)/(end-start)+"%";
    block.style.height=100*(to-from)/(end-start)+"%";
    return true;
  }
  function drawWeek(week) {
    const weekday = new Intl.DateTimeFormat("en", { timeZone: week.timeZone, weekday: "short" });
    const dateLabel = new Intl.DateTimeFormat("en", {
      timeZone: week.timeZone, weekday: "long", month: "long", day: "numeric",
    });
    const rangeLabel = new Intl.DateTimeFormat("en", { timeZone: week.timeZone, month: "short", day: "numeric" });
    const dayNumber = new Intl.DateTimeFormat("en", { timeZone: week.timeZone, day: "numeric" });
    const time = new Intl.DateTimeFormat("en", {
      timeZone: week.timeZone, hour: "numeric", minute: "2-digit", timeZoneName: "short",
    });
    const agendaTime = new Intl.DateTimeFormat("en", {
      timeZone: week.timeZone, hour: "numeric", minute: "2-digit",
    });
    // Keep elapsed-time tracks intact on daylight-saving weekends.
    const changes=week.days.some(day=>day.end-day.start!==24*hourMs);
    const daytime=!fullDay && !changes;
    weekGrid.dataset.range=daytime?"daytime":"full";
    hourMode.hidden=changes;
    hourMode.setAttribute("aria-pressed",String(!daytime));
    hourMode.textContent=daytime?"Show 24 hours":"Show 6 AM – 9 PM";
    const labels=daytime?["6 AM","9 AM","Noon","3 PM","6 PM","9 PM"]:
      ["12 AM","3 AM","6 AM","9 AM","Noon","3 PM","6 PM","9 PM","12 AM"];
    axis.replaceChildren(...labels.map((text,i)=>{
      const label=element("span","",text);
      label.style.top=100*i/(labels.length-1)+"%";
      return label;
    }));
    const focusedDate = weekDays.contains(document.activeElement)
      ? document.activeElement.closest(".availability-day").dataset.start : undefined;
    const range = (interval, day) =>
      `${time.format(interval.from)} – ${interval.to === day.end ? "midnight" : time.format(interval.to)}`;
    const zoneName = new Intl.DateTimeFormat("en", {
      timeZone: week.timeZone, timeZoneName: "longGeneric",
    }).formatToParts(week.days[1].start).find((part) => part.type === "timeZoneName");
    const firstDay = rangeLabel.format(week.days[0].start);
    const lastDay = rangeLabel.format(week.days[6].start);
    setText(weekZone, `${firstDay} – ${lastDay} · ${zoneName?.value ?? week.timeZone}`);
    const allDayCount = Math.max(...week.days.map((day) => day.publicEvents.filter((event) => event.allDay).length));
    weekGrid.style.setProperty("--schedule-all-day-rows", allDayCount);
    weekGrid.toggleAttribute("data-all-day", allDayCount > 0);
    weekDetails.replaceChildren();
    weekPublicDays.replaceChildren();
    weekDays.replaceChildren(...week.days.map((day, index) => {
      const today = index === 1;
      const clockChange = day.end - day.start !== 86400000;
      const column = element("div", "availability-day");
      const detail = element("section");
      column.dataset.start = detail.dataset.start = String(day.start);
      detail.id = `availability-day-detail-${index}`;
      const label = element("button", "availability-day-date", weekday.format(day.start));
      label.type = "button";
      label.setAttribute("aria-label", dateLabel.format(day.start));
      label.setAttribute("aria-controls", detail.id);
      label.addEventListener("click", () => {
        const key=selectedDay === column.dataset.start ? undefined : column.dataset.start;
        selectWeekDay(key);
        if(key)document.dispatchEvent(new CustomEvent("ches:choose-date",{detail:key}));
      });
      column.addEventListener("click",event=>{
        if(!label.contains(event.target)){
          label.focus({preventScroll:true});
          label.click();
        }
      });
      if (today) {
        column.setAttribute("data-today", "");
        label.setAttribute("aria-current", "date");
      }
      const dateElement = element("time", "", dayNumber.format(day.start));
      dateElement.dateTime = new Date(day.start).toISOString();
      label.append(dateElement);
      const publicEvents = day.publicEvents;
      const allDay = publicEvents.filter((event) => event.allDay);
      column.toggleAttribute("data-public", publicEvents.length > 0);
      if (publicEvents.length) label.setAttribute("aria-label", `${dateLabel.format(day.start)}, public events`);
      const track = element("div", "availability-track");
      track.setAttribute("aria-hidden", "true");
      if (clockChange) track.setAttribute("data-clock-change", "");
      if (allDay.length) track.setAttribute("data-public-all-day", "");
      const busy = day.privateBusy ?? unlabelledBusy(day);
      const timedEvents = [...busy, ...publicEvents.filter((item) => !item.allDay)];
      for (const event of eventLanes(timedEvents)) {
        const isPublic = event.title !== undefined;
        const block = element("div", isPublic ? "availability-public-event" : "availability-busy");
        if(!positionBlock(block, event, day))continue;
        block.style.setProperty("--event-lane", event.lane);
        block.style.setProperty("--event-lanes", event.lanes);
        if (isPublic) {
          block.toggleAttribute("data-short", event.to - event.from < 45 * 60000);
          block.append(element("span", "availability-event-title", event.title));
        } else {
          block.toggleAttribute("data-labelled", event.to - event.from >= 60 * 60000);
        }
        track.append(block);
      }
      if (publicEvents.length) {
        const publicDay = element("section", "availability-public-day");
        const publicList = element("ul");
        for (const event of publicEvents) {
          const entry = element("li");
          const hours = event.allDay ? "All day" : agendaTime.formatRange(event.from, event.to);
          entry.append(element("strong", "", event.title), element("span", "", hours));
          publicList.append(entry);
        }
        publicDay.append(element("h5", "", `${weekday.format(day.start)}, ${rangeLabel.format(day.start)}`), publicList);
        weekPublicDays.append(publicDay);
      }
      const items = element("ul", "availability-day-detail");
      if (today) {
        clockMarker = element("span", "availability-now");
        clockLabel = element("li");
        track.append(clockMarker);
        items.append(clockLabel);
      }
      if (clockChange) {
        items.append(element("li", "", `Clock change · The track shows ${(day.end - day.start) / 3600000} elapsed hours.`));
      }
      if (!day.busy.length) items.append(element("li", "", "Free all day"));
      for (const event of [...busy, ...publicEvents].sort((a, b) => a.from - b.from)) {
        const item = element("li");
        const hours = event.allDay ? "All day" : range(event, day);
        item.append(element("strong", "", event.title ?? "Busy"), ` · ${hours}`);
        items.append(item);
      }
      detail.append(element("h4", "", dateLabel.format(day.start)), items);
      if (day.end > Date.now()) {
        const compose = element("a", "schedule-email", "Ask about " + rangeLabel.format(day.start) + " ↗");
        compose.href = "mailto:colin@ches.dev?subject=" + encodeURIComponent("Availability on " + dateLabel.format(day.start));
        detail.append(compose);
      }
      weekDetails.append(detail);
      column.append(label);
      if (allDayCount) {
        const allDayStrip = element("div", "availability-all-day");
        allDayStrip.setAttribute("aria-hidden", "true");
        for (const event of allDay) {
          allDayStrip.append(element("span", "availability-all-day-event", event.title));
        }
        column.append(allDayStrip);
      }
      column.append(track);
      return column;
    }));
    weekPublic.hidden = !weekPublicDays.childElementCount;
    const columns = Array.from(weekDays.children);
    selectWeekDay(columns.some((day) => day.dataset.start === selectedDay) ? selectedDay : undefined);
    if (focusedDate) {
      columns.find((day) => day.dataset.start === focusedDate)?.firstElementChild.focus({ preventScroll: true });
    }
  }
  document.addEventListener("ches:request-week", renderWeek);
  function renderWeek() {
    clearTimeout(weekClock);
    const now = Date.now();
    const week = snapshot?.week;
    const today = week?.days[1];
    const remaining = Math.min(
      snapshot ? snapshot.generatedAt + 90000 - now : 0,
      65000 - (performance.now() - receivedAt),
      today ? today.end - now : 0,
    );
    const ready = Boolean(today && !failed && !snapshot.stale && snapshot.availability !== "unknown" &&
      snapshot.checkedAt !== null && now >= today.start && remaining > 0);
    // Both public views consume the same validated, expiring snapshot.
    document.dispatchEvent(new CustomEvent("ches:public-week", {
      detail: { week: ready ? week : null, pending: !snapshot && !failed },
    }));
    weekGrid.hidden = weekZone.hidden = weekKey.hidden = !ready;
    weekStatus.hidden = ready;
    weekStatus.setAttribute("aria-busy", String(!snapshot && !failed));
    if (!ready) {
      hourMode.hidden=true;
      weekDays.replaceChildren();
      weekDetails.replaceChildren();
      weekPublicDays.replaceChildren();
      renderedWeek = "";
      setText(weekStatus, failed || snapshot ? "Weekly schedule unavailable." : "Checking weekly schedule…");
      return;
    }
    const signature = JSON.stringify(week);
    if (signature !== renderedWeek) {
      drawWeek(week);
      renderedWeek = signature;
    }
    const bounds=windowFor(today);
    clockMarker.hidden=now<bounds.start || now>=bounds.end;
    clockMarker.style.top=100*(now-bounds.start)/(bounds.end-bounds.start)+"%";
    weekNow.parentElement.hidden=clockMarker.hidden;
    const time = new Intl.DateTimeFormat("en", {
      timeZone: week.timeZone, hour: "numeric", minute: "2-digit",
    }).format(now);
    setText(weekNow, `Now ${time}`);
    setText(clockLabel, `Now · ${time}`);
    if (eligible()) {
      weekClock = setTimeout(renderWeek, Math.min(60000 - (now % 60000), remaining));
    }
  }
  function boundary() {
    if (!snapshot) return Infinity;
    return Math.min(
      snapshot.nextChange ?? Infinity,
      snapshot.availability === "busy" && snapshot.event
        ? snapshot.event.end
        : Infinity,
    );
  }
  function render() {
    clearTimeout(expiry);
    renderWeek();
    const outdated =
      snapshot &&
      (snapshot.stale ||
        Date.now() >= boundary() ||
        Date.now() - snapshot.generatedAt > 90000 ||
        performance.now() - receivedAt > 65000);
    const state =
      !snapshot || snapshot.checkedAt === null || failed || outdated
        ? "unknown"
        : snapshot.availability;
    const label =
      state === "free"
        ? "Calendar free"
        : state === "busy"
          ? "Calendar busy"
          : outdated
            ? "Calendar may be outdated"
            : "Calendar unavailable";
    labels.forEach((element) => setText(element, label));
    [panel, link].forEach((element) => {
      element.dataset.availability = state;
    });
    let text = note;
    if (state === "busy") {
      const event = snapshot.event;
      const activeEvent =
        event && event.start <= Date.now() && event.end > Date.now();
      text = activeEvent
        ? `${event.title}${event.allDay ? " · All day" : ""}. Ends ${format.format(event.end)}.`
        : "Busy.";
      text += ` ${note}`;
    } else if (state === "free" && snapshot.nextChange) {
      text = `Free until ${format.format(snapshot.nextChange)}. ${note}`;
    } else if (state === "unknown") {
      text = `Live availability ${outdated ? "may be outdated" : "is unavailable"}. Email me to arrange a time.`;
    }
    setText(detail, text);
    setText(
      checked,
      snapshot?.checkedAt
        ? `Calendar synced ${format.format(snapshot.checkedAt)}`
        : "",
    );
    if (eligible() && snapshot && !failed && !outdated) {
      const delay = Math.min(
        boundary() - Date.now(),
        65000 - (performance.now() - receivedAt),
        snapshot.generatedAt + 90000 - Date.now(),
      );
      expiry = setTimeout(
        () => {
          render();
          schedule();
        },
        Math.max(1, delay),
      );
    }
  }
  function schedule(delay = 0) {
    clearTimeout(timer);
    if (!eligible() || pending) return;
    timer = setTimeout(
      refresh,
      Math.max(delay, 10000 - (performance.now() - lastStarted)),
    );
  }
  async function refresh() {
    if (!eligible() || pending) return;
    lastStarted = performance.now();
    const request = { controller: new AbortController(), interrupted: false };
    pending = request;
    const timeout = setTimeout(() => request.controller.abort(), 8000);
    try {
      const response = await fetch("https://api.ches.dev/v1/availability", {
        signal: request.controller.signal,
        credentials: "omit",
        cache: "no-store",
      });
      if (!response.ok) throw new Error(`Availability HTTP ${response.status}`);
      const result = normalize(await response.json());
      if (!request.interrupted) {
        snapshot = result;
        receivedAt = performance.now();
        failed = false;
        render();
      }
    } catch {
      if (!request.interrupted) {
        failed = true;
        render();
      }
    } finally {
      clearTimeout(timeout);
      pending = null;
      schedule(request.interrupted ? 0 : 30000);
    }
  }
  function updateActivity() {
    clearTimeout(timer);
    clearTimeout(expiry);
    clearTimeout(weekClock);
    if (!eligible()) {
      if (pending) {
        pending.interrupted = true;
        pending.controller.abort();
      }
      return;
    }
    // Revalidate before reusing a snapshot after scrolling or returning to the tab.
    if (snapshot) render();
    schedule();
  }
  labels.forEach((element) => setText(element, "Checking calendar…"));
  renderWeek();
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) =>
        entry.isIntersecting
          ? visible.add(entry.target)
          : visible.delete(entry.target),
      );
      updateActivity();
    });
    observer.observe(link);
    const agenda = document.querySelector("#demo-calendar");
    if (agenda) observer.observe(agenda);
    observer.observe(panel);
  } else {
    visible.add(panel);
    updateActivity();
  }
  document.addEventListener("visibilitychange", updateActivity);
  addEventListener("pagehide", () => {
    paused = true;
    updateActivity();
  });
  addEventListener("pageshow", () => {
    paused = false;
    updateActivity();
  });
})();
