// Only use the events in the current authenticated response. The date picker
// does not start background requests for days outside that response.
export function renderMiniMonth(
  target,
  { activeDate, today, days, events, onDay, dateLabel, nextDay, choose },
) {
  const focus = target.contains(document.activeElement);
  const previouslyFocused = focus && document.activeElement.dataset.date;
  const start = activeDate.slice(0, 8) + '01';
  const first = nextDay(start, -((new Date(start + 'T12:00:00Z').getUTCDay() + 6) % 7));
  const fragment = document.createDocumentFragment();
  const dayButtons = [];
  const displayed = new Set(days);
  for (let i = 0; i < 7; i++) {
    const weekday = document.createElement('span');
    weekday.textContent = dateLabel(nextDay(first, i), { weekday: 'narrow' });
    weekday.setAttribute('aria-hidden', 'true');
    fragment.append(weekday);
  }
  for (let i = 0; i < 42; i++) {
    const day = nextDay(first, i);
    if (i === 35 && day.slice(0, 7) !== start.slice(0, 7)) break;
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.date = day;
    button.textContent = Number(day.slice(-2));
    button.setAttribute('aria-pressed', String(day === activeDate));
    button.tabIndex = day === activeDate ? 0 : -1;
    if (day === today) button.setAttribute('aria-current', 'date');
    button.classList.toggle('adjacent-month', start.slice(0, 7) !== day.slice(0, 7));
    const visible = displayed.has(day);
    button.classList.toggle('in-range', visible && days.length <= 14);
    const count = visible ? events.filter(event => onDay(event, day)).length : 0;
    button.classList.toggle('has-events', Boolean(count));
    const label =
      dateLabel(day, { dateStyle: 'full' }) +
      (count ? ' · ' + count + (count === 1 ? ' event' : ' events') : '');
    button.title = label;
    button.setAttribute('aria-label', label);
    button.addEventListener('click', () => choose(day));
    dayButtons.push(button);
    fragment.append(button);
  }
  target.replaceChildren(fragment);
  function focusDate(button) {
    if (!button) return;
    const current = target.querySelector('[tabindex="0"]');
    if (current) current.tabIndex = -1;
    button.tabIndex = 0;
    button.focus({ preventScroll: true });
  }
  if (focus)
    focusDate(
      dayButtons.find(b => b.dataset.date === previouslyFocused) ??
        dayButtons.find(b => b.dataset.date === activeDate),
    );
  target.onkeydown = event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const index = dayButtons.indexOf(event.target);
    const destination = {
      ArrowDown: index + 7,
      ArrowUp: index - 7,
      ArrowLeft: index - 1,
      ArrowRight: index + 1,
      Home: index - (index % 7),
      End: index - (index % 7) + 6,
    }[event.key];
    if (destination === undefined) return;
    event.preventDefault();
    focusDate(dayButtons[destination]);
  };
}

export function renderAgenda(
  target,
  { query, events, days, calendars, dateLabel, onDay, eventButton, showDay },
) {
  const terms = query.trim().toLocaleLowerCase().split(/\s+/);
  const items = events.filter(event => {
    const calendar = calendars.find(c => c.id === event.calendarId)?.name ?? '';
    const value = [event.title, event.location, calendar].join(' ').toLocaleLowerCase();
    return terms.every(term => value.includes(term));
  });
  const fragment = document.createDocumentFragment();
  for (const day of days) {
    const matches = items.filter(event => onDay(event, day));
    if (!matches.length) continue;
    const section = document.createElement('section');
    const heading = document.createElement('h3');
    const date = document.createElement('button');
    date.type = 'button';
    date.textContent = dateLabel(day, { weekday: 'short', month: 'short', day: 'numeric' });
    date.title = 'Open day';
    date.onclick = () => showDay(day);
    heading.append(date);
    section.append(heading);
    for (const event of matches) {
      const entry = eventButton(event);
      const details = document.createElement('span');
      const calendar = calendars.find(c => c.id === event.calendarId)?.name;
      details.className = 'agenda-details';
      details.textContent = [calendar, event.calendarId === 'sports' ? '' : event.location]
        .filter(Boolean)
        .join(' · ');
      entry.append(details);
      section.append(entry);
    }
    fragment.append(section);
  }
  target.replaceChildren(fragment);
  return items.length;
}

function clock(minutes) {
  const n = minutes % 1440;
  return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
}
const time = new Intl.DateTimeFormat(undefined, { timeZone: 'UTC', hour: 'numeric', minute: '2-digit' });
const label = minute => time.format(new Date(minute * 60000));

// Mouse drags select quarter hours. Touch keeps native scrolling and a tap
// starts a one-hour draft. An explicit save is always required in the editor.
export function bindDraft(column, day, nextDay, create) {
  column.classList.add('draft-target');
  const minute = event => {
    const bounds = column.getBoundingClientRect();
    return Math.min(1439, Math.max(0, ((event.clientY - bounds.top) * 1440) / bounds.height));
  };
  const quarter = value => 15 * Math.floor(value / 15);
  const offer = (start, end) =>
    create(day + 'T' + clock(start), (end >= 1440 ? nextDay(day) : day) + 'T' + clock(end));
  let pointer, anchor, ghost, range;
  function update(event) {
    const point = minute(event);
    const start = quarter(Math.min(anchor, point));
    const end =
      Math.abs(point - anchor) < 5
        ? Math.min(start + 60, 1440)
        : Math.min(1440, quarter(Math.max(anchor, point)) + 15);
    range = { start, end };
    ghost.style.top = start / 14.4 + '%';
    ghost.style.height = (end - start) / 14.4 + '%';
    ghost.textContent = label(start) + ' – ' + label(end);
  }
  function cancel() {
    ghost?.remove();
    ghost = null;
    pointer = undefined;
  }
  column.addEventListener('pointerdown', event => {
    if (event.target !== column || event.pointerType !== 'mouse' || event.button !== 0 || !event.isPrimary)
      return;
    event.preventDefault();
    anchor = minute(event);
    pointer = event.pointerId;
    column.setPointerCapture(pointer);
    ghost = document.createElement('div');
    ghost.className = 'event-draft';
    column.append(ghost);
    update(event);
  });
  column.addEventListener('pointermove', event => {
    if (pointer === event.pointerId) update(event);
  });
  column.addEventListener('pointerup', event => {
    if (pointer !== event.pointerId) return;
    update(event);
    cancel();
    offer(range.start, range.end);
  });
  column.addEventListener('lostpointercapture', cancel);
  column.addEventListener('pointercancel', cancel);
  column.addEventListener('click', event => {
    if (event.target !== column || event.pointerType === 'mouse' || !event.pointerType) return;
    const start = quarter(minute(event));
    offer(start, Math.min(start + 60, 1440));
  });
}
