import { openings, showSlot, invitation } from './hours.mjs';

const id = name => document.getElementById(name);
const timeCard = id('time-card');
const east = 'America/New_York';
const city = id('city-zone');
const meetingZone = id('proposal-zone');
const local = new Intl.DateTimeFormat().resolvedOptions().timeZone || east;
const cities = new Map([
  ['Pacific/Honolulu', ['Honolulu', -157.86, 21.31]],
  ['America/Los_Angeles', ['Los Angeles', -118.24, 34.05]],
  ['America/Denver', ['Denver', -104.99, 39.74]],
  ['America/Chicago', ['Chicago', -87.63, 41.88]],
  ['America/Mexico_City', ['Mexico City', -99.13, 19.43]],
  [east, ['New York', -75, 43]],
  ['America/Toronto', ['Toronto', -79.38, 43.65]],
  ['America/Sao_Paulo', ['São Paulo', -46.63, -23.55]],
  ['UTC', ['UTC']],
  ['Europe/London', ['London', -0.13, 51.51]],
  ['Europe/Paris', ['Paris', 2.35, 48.86]],
  ['Europe/Berlin', ['Berlin', 13.4, 52.52]],
  ['Africa/Lagos', ['Lagos', 3.38, 6.52]],
  ['Africa/Johannesburg', ['Johannesburg', 28.04, -26.21]],
  ['Europe/Istanbul', ['Istanbul', 28.98, 41.01]],
  ['Asia/Dubai', ['Dubai', 55.27, 25.2]],
  ['Asia/Kolkata', ['Kolkata', 88.36, 22.57]],
  ['Asia/Singapore', ['Singapore', 103.82, 1.35]],
  ['Asia/Shanghai', ['Shanghai', 121.47, 31.23]],
  ['Asia/Tokyo', ['Tokyo', 139.69, 35.68]],
  ['Australia/Sydney', ['Sydney', 151.21, -33.87]],
  ['Pacific/Auckland', ['Auckland', 174.76, -36.85]],
]);
// Resolve locally from the device clock. No coordinates, IP lookup or storage.
if (!cities.has(local)) cities.set(local, [local.split('/').pop().replaceAll('_', ' ')]);
const cityName = zone => cities.get(zone)[0];
for (const [zone, [name]] of cities) {
  const label = name + (zone === local ? ' · You' : '');
  city.add(new Option(label, zone));
  meetingZone.add(new Option(label, zone));
}
// The globe shows a comparison even to visitors in New York. Start their
// meeting proposals in the device zone until they explicitly choose another.
meetingZone.value = local;
city.value = local === east ? 'Europe/London' : local;
timeCard.querySelector('.compare').hidden = false;

function updateClocks() {
  if (document.hidden) return;
  const now = new Date();
  const date = zone =>
    new Intl.DateTimeFormat('en-US', {
      timeZone: zone,
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    }).format(now);
  for (const [prefix, zone] of [
    ['ny', east],
    ['city', city.value],
  ]) {
    const label = id(prefix + '-time');
    label.textContent = new Intl.DateTimeFormat('en-US', {
      timeZone: zone,
      hour: 'numeric',
      minute: '2-digit',
    }).format(now);
    label.dateTime = now.toISOString();
    id(prefix + '-today').textContent = date(zone);
  }
  const localTime = id('local-time');
  localTime.textContent = id('ny-time').textContent;
  localTime.dateTime = now.toISOString();
}

const panel = document.querySelector('.proposal');
const length = id('proposal-length');
const date = id('proposal-day');
const choices = id('proposal-options');
const summary = id('proposal-summary');
const more = id('more-times');
let latestWeek,
  version = '',
  selectedDate;
function renderTimes() {
  if (!latestWeek) {
    panel.hidden = true;
    choices.replaceChildren();
    summary.textContent = '';
    return;
  }
  const compare = meetingZone.value;
  const zone = latestWeek.timeZone;
  const includeZone = zone !== compare;
  const days = openings(latestWeek, Number(length.value));
  const selected =
    days.find(day => day.start === selectedDate) || days.find(day => day.slots.length) || days[0];
  const formatDay = new Intl.DateTimeFormat('en-US', {
    timeZone: zone,
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
  panel.hidden = false;
  const preserve = choices.contains(document.activeElement) ? document.activeElement.dataset.time : null;
  const labels = days.map(day => new Option(formatDay.format(day.start), String(day.start)));
  if (date.options.length !== days.length || date.options[0].value !== labels[0].value)
    date.replaceChildren(...labels);
  date.value = String(selected.start);
  const expanded = more.getAttribute('aria-expanded') === 'true';
  const slots = expanded ? selected.slots : selected.slots.slice(0, 6);
  choices.replaceChildren(
    ...slots.map(slot => {
      const option = document.createElement('a');
      option.href = invitation(slot, zone, compare);
      option.dataset.time = String(slot.from);
      const ny = showSlot(slot, zone);
      option.textContent = ny.start;
      let text = 'Email Colin about ' + ny.day + ' at ' + ny.start + ' New York time';
      if (includeZone) {
        const there = showSlot(slot, compare);
        const other = document.createElement('small');
        other.textContent = there.start + (there.day !== ny.day ? ' ' + there.day.split(',')[0] : '');
        text += ', ' + there.day + ' at ' + there.start + ' ' + cityName(compare) + ' time';
        option.append(other);
      }
      option.setAttribute('aria-label', text);
      return option;
    }),
  );
  if (preserve)
    ([...choices.children].find(el => el.dataset.time === preserve) ?? date).focus({ preventScroll: true });
  const count = selected.slots.length;
  more.hidden = count <= 6;
  more.textContent = expanded ? 'Show fewer' : 'All ' + count + ' times';
  summary.textContent = !count
    ? 'No openings between 9 AM and 5 PM in New York. Try another day.'
    : includeZone
      ? 'New York above · ' + cityName(compare) + ' below'
      : 'All times in New York';
}
const collapse = () => more.setAttribute('aria-expanded', 'false');
date.onchange = () => {
  selectedDate = Number(date.value);
  collapse();
  renderTimes();
};
length.onchange = () => {
  collapse();
  renderTimes();
};
more.onclick = () => {
  more.setAttribute('aria-expanded', String(more.getAttribute('aria-expanded') !== 'true'));
  renderTimes();
};
document.addEventListener('ches:public-week', ({ detail: { week } }) => {
  const signature = JSON.stringify([week, Math.floor(Date.now() / 60000)]);
  if (signature === version) return;
  version = signature;
  latestWeek = week;
  renderTimes();
});
document.addEventListener('ches:choose-date', ({ detail }) => {
  if (!latestWeek?.days.slice(1).some(day => day.start === Number(detail))) return;
  selectedDate = Number(detail);
  collapse();
  renderTimes();
});
document.dispatchEvent(new Event('ches:request-week'));
let globe;
function changeCity(event) {
  city.value = meetingZone.value = event.currentTarget.value;
  updateClocks();
  renderTimes();
  globe?.compare(cities.get(city.value));
}
city.addEventListener('change', changeCity);
meetingZone.addEventListener('change', changeCity);
document.addEventListener('visibilitychange', updateClocks);
setInterval(updateClocks, 30000);
updateClocks();
async function loadGlobe() {
  const canvas = id('earth');
  canvas.setAttribute('aria-busy', 'true');
  try {
    const { createEarth } = await import('./earth.js?v=loading1');
    globe = await createEarth(canvas, id('spin-reset'), cities.get(east), cities.get(city.value));
  } catch {
    // Keep city times and the meeting controls usable without canvas or map data.
    canvas.hidden = true;
  } finally {
    canvas.removeAttribute('aria-busy');
  }
}
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (entry.isIntersecting) {
        observer.disconnect();
        loadGlobe();
      }
    },
    { rootMargin: '450px' },
  );
  observer.observe(timeCard);
} else loadGlobe();
