import { openings, invitation } from './hours.mjs';
import { drawIcons, icon } from './icons.js';
import { convertImage, bytes, supportsImage } from './local-image.js';
import { drawCode } from './share.js';

const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const setPressed = (buttons, current) => {
  for (const button of buttons) button.setAttribute('aria-pressed', String(button === current));
};
const node = (tag, text, cls) => {
  const el = document.createElement(tag);
  el.textContent = text;
  if (cls) el.className = cls;
  return el;
};
drawIcons();
const clock = $('#local-time');
const nyClock = new Intl.DateTimeFormat('en-US', {
  hour: 'numeric',
  minute: '2-digit',
  timeZone: 'America/New_York',
});
function tick() {
  const now = new Date();
  clock.dateTime = now.toISOString();
  clock.textContent = nyClock.format(now);
}
tick();
setInterval(() => {
  if (!document.hidden) tick();
}, 15000);
document.addEventListener('visibilitychange', tick);

const dock = $('.dock');
const apps = all('.dock button');
const panels = all('.applet');
let active;
function show(button, focus = false) {
  active = button;
  setPressed(apps, active);
  for (const panel of panels) panel.hidden = panel.id !== active.getAttribute('aria-controls');
  if (focus) button.focus({ preventScroll: true });
  if (!$('#demo-links').hidden) updateCode();
  if (!$('#demo-calendar').hidden) document.dispatchEvent(new Event('ches:request-week'));
}
for (const [index, app] of apps.entries()) {
  app.addEventListener('click', () => show(app));
  app.addEventListener('keydown', event => {
    const i = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: apps.length - 1 }[event.key];
    if (i === undefined) return;
    event.preventDefault();
    show(apps[(i + apps.length) % apps.length], true);
  });
}
dock.hidden = false;
$('.window-actions').hidden = false;
const layouts = all('.view-choice button');
for (const button of layouts)
  button.addEventListener('click', () => {
    $('.art-library').dataset.layout = button.dataset.layout;
    setPressed(layouts, button);
  });

const preview = $('#quick-look');
const art = all('[data-art]');
const heroImage = $('.wallpaper-choice');
let index = 0;
function loadPreview(next) {
  index = (next + art.length) % art.length;
  const a = art[index];
  $('#full-art').alt = a.dataset.description;
  $('#full-art').src = a.href;
  $('#image-name').textContent = a.querySelector('span').textContent;
  $('#image-position').textContent = index + 1 + ' of ' + art.length;
  $('#save-photo').href = a.href;
}
for (const [i, item] of art.entries())
  item.addEventListener('click', e => {
    if (e.metaKey || e.shiftKey || e.ctrlKey || e.altKey) return;
    e.preventDefault();
    loadPreview(i);
    preview.showModal();
  });
$('#show-file').onclick = () => {
  loadPreview(index);
  preview.showModal();
};
$('#close-image').onclick = () => preview.close();
$('#previous-image').onclick = () => loadPreview(index - 1);
$('#next-image').onclick = () => loadPreview(index + 1);
preview.addEventListener('keydown', e => {
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    e.preventDefault();
    loadPreview(index + (e.key === 'ArrowRight' ? 1 : -1));
  }
});
preview.addEventListener('click', e => {
  if (e.target === preview) preview.close();
});
let swipeStart;
const photo = $('#full-art');
photo.addEventListener('touchstart', e => (swipeStart = e.touches.length === 1 ? e.touches[0] : null), {
  passive: true,
});
photo.addEventListener('touchend', e => {
  if (!swipeStart) return;
  const d = e.changedTouches[0].clientX - swipeStart.clientX;
  if (Math.abs(d) > 55 && Math.abs(d) > 2 * Math.abs(e.changedTouches[0].clientY - swipeStart.clientY))
    loadPreview(index - Math.sign(d));
  swipeStart = null;
});
function wallpaper(chosen) {
  const item = chosen && art.find(a => a.dataset.art === chosen);
  $('#reset-scene').hidden = heroImage.hidden = !item;
  if (item) heroImage.src = item.href;
  else heroImage.removeAttribute('src');
  $('#image-hint').textContent = item
    ? item.querySelector('span').textContent + ' is the page background.'
    : 'Open a wallpaper to preview or convert it.';
  try {
    if (item) sessionStorage.setItem('ches.scene', chosen);
    else sessionStorage.removeItem('ches.scene');
  } catch {}
}
try {
  wallpaper(sessionStorage.getItem('ches.scene'));
} catch {}
$('#paint').onclick = () => {
  wallpaper(art[index].dataset.art);
  preview.close();
};
$('#reset-scene').onclick = () => {
  wallpaper(null);
  art[index].focus({ preventScroll: true });
};

const conversion = $('#instant-convert');
const format = $('#convert-format');
const width = $('#convert-width');
const quality = $('#convert-quality');
const save = $('#get-image');
const submit = conversion.querySelector('button');
const picker = $('#source-input');
const note = $('#convert-note');
let input = art[0],
  resultUrl,
  sourceUrl,
  revision = 0;
function resetResult() {
  revision++;
  if (resultUrl) URL.revokeObjectURL(resultUrl);
  resultUrl = null;
  save.hidden = true;
  save.removeAttribute('href');
  submit.disabled = submit.hidden = false;
  $('#quality-setting output').textContent = quality.value + '%';
  $('#quality-setting').hidden = format.value === 'png';
  note.textContent =
    format.value === 'jpeg'
      ? 'JPEG fills transparent areas with white.'
      : 'The first frame is exported on this device.';
}
if (!supportsImage('webp')) format.querySelector('[value="webp"]').remove();
function setInput(source) {
  resetResult();
  if (sourceUrl) URL.revokeObjectURL(sourceUrl);
  input = source;
  if (source instanceof File) {
    sourceUrl = URL.createObjectURL(source);
    $('#source-photo').src = sourceUrl;
    $('#source-title').textContent = source.name;
    $('#source-size').textContent = bytes(source.size);
  } else {
    $('#source-photo').src = source.querySelector('img').src;
    $('#source-title').textContent = source.querySelector('span').textContent;
    $('#source-size').textContent = source.lastElementChild.textContent;
  }
}
setInput(input);
$('#send-photo').onclick = () => {
  preview.close();
  setInput(art[index]);
  show(apps[1]);
  format.focus({ preventScroll: true });
};
conversion.addEventListener('input', resetResult);
function accept(file) {
  if (!file) return;
  if (
    !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
    file.size > 24 * 1024 * 1024 ||
    !file.size
  ) {
    note.textContent = 'Choose a JPEG, PNG or WebP image under 24 MB.';
    return;
  }
  setInput(file);
}
picker.onchange = () => {
  accept(picker.files[0]);
  picker.value = '';
};
const surface = $('#desk-window');
for (const type of ['dragenter', 'dragover', 'drop'])
  surface.addEventListener(type, e => {
    if (!e.dataTransfer.types.includes('Files')) return;
    e.preventDefault();
    surface.classList.toggle('dragging', type !== 'drop');
    if (type === 'drop') {
      show(apps[1]);
      accept(e.dataTransfer.files[0]);
    }
  });
surface.addEventListener('dragleave', e => {
  if (!surface.contains(e.relatedTarget)) surface.classList.remove('dragging');
});
conversion.onsubmit = async e => {
  e.preventDefault();
  const task = ++revision;
  submit.disabled = true;
  note.textContent = 'Converting…';
  try {
    const file = input instanceof File ? input : await (await fetch(input.href)).blob();
    if (task !== revision) return;
    const result = await convertImage(file, format.value, {
      width: Number(width.value),
      quality: Number(quality.value) / 100,
    });
    if (task !== revision) return;
    save.href = resultUrl = URL.createObjectURL(result.blob);
    save.download =
      $('#source-title').textContent.replace(/\.[^.]+$/, '') +
      '.' +
      (format.value === 'jpeg' ? 'jpg' : format.value);
    note.textContent =
      result.width + ' × ' + result.height + ' px · ' + bytes(file.size) + ' → ' + bytes(result.blob.size);
    save.hidden = false;
    submit.hidden = true;
    if (!$('#demo-convert').hidden) save.focus({ preventScroll: true });
  } catch (error) {
    if (task === revision) {
      note.textContent = error.message;
      submit.disabled = false;
    }
  }
};

const linkInput = $('#qr-input');
const page = $('#qr-page');
const code = $('#code-view');
const getCode = $('#get-qr');
const codeStatus = $('#qr-note');
let shareRevision = 0;
async function updateCode() {
  const task = ++shareRevision;
  getCode.removeAttribute('href');
  code.hidden = true;
  try {
    const encoded = await drawCode(code, linkInput.value.trim());
    if (task !== shareRevision) return;
    getCode.href = encoded;
    code.hidden = false;
    codeStatus.textContent = 'Scan to open the link on your phone.';
  } catch (error) {
    if (task === shareRevision) codeStatus.textContent = error.message;
  }
}
page.onchange = () => {
  linkInput.value = page.value;
  linkInput.readOnly = Boolean(page.value);
  if (!page.value) linkInput.focus();
  updateCode();
};
linkInput.addEventListener('input', updateCode);

// Offer 30-minute windows between 9 and 5 in the calendar's own zone.
// Walk actual instants so that a DST change doesn't shift the intended hours.
let selected,
  agendaKey = '';
const agenda = $('#agenda');
document.addEventListener('ches:public-week', ({ detail: { week, pending } }) => {
  const key = JSON.stringify([week, pending, Math.floor(Date.now() / 60000)]);
  if (key === agendaKey) return;
  agendaKey = key;
  if (!week) {
    const note = node('p', pending ? 'Checking the public schedule…' : 'The live schedule is unavailable. ');
    note.setAttribute('role', 'status');
    if (!pending) {
      const email = node('a', 'Email Colin', 'window-button');
      email.href = 'mailto:colin@ches.dev';
      note.append(email);
    }
    agenda.replaceChildren(note);
    return;
  }
  const timeZone = week.timeZone;
  const format = opts => new Intl.DateTimeFormat('en-US', { timeZone, ...opts });

  const pretty = format({ month: 'long', day: 'numeric', weekday: 'long' });
  const weekday = format({ weekday: 'short' }),
    date = format({ day: 'numeric' });
  const time = format({ hour: 'numeric', minute: '2-digit' });
  const heading = node('h3', 'Suggest a time');
  const picker = node('div', '', 'agenda-days');
  const slots = node('div', '', 'agenda-slots');
  const label = node('p', '');
  const days = openings(week, 30);
  function choose(day) {
    selected = day.start;
    setPressed(picker.children, picker.children[days.indexOf(day)]);
    const when = pretty.format(day.start);
    label.textContent = when + ' · 30 min';
    slots.replaceChildren();
    for (const interval of day.slots) {
      const slot = node('a', time.format(interval.from), 'window-button');
      slot.href = invitation(interval, timeZone);
      slot.setAttribute(
        'aria-label',
        'Email Colin about ' + when + ' at ' + time.format(interval.from) + ' in New York',
      );
      slots.append(slot);
    }
    if (!slots.childElementCount)
      slots.append(node('p', 'No open slots from 9 AM to 5 PM. Try another day.'));
  }
  const focused = agenda.contains(document.activeElement) ? document.activeElement : null;
  const wasPicker = focused?.closest('.agenda-days');
  const oldScroll = agenda.querySelector('.agenda-slots')?.scrollTop || 0;
  for (const day of days) {
    const button = node('button', weekday.format(day.start));
    button.append(node('strong', date.format(day.start)));
    button.setAttribute('aria-label', pretty.format(day.start));
    button.onclick = () => choose(day);
    picker.append(button);
  }
  choose(days.find(day => day.start === selected) || days.find(day => day.slots.length) || days[0]);
  agenda.replaceChildren(heading, picker, label, slots);
  slots.scrollTop = oldScroll;
  if (focused) {
    const previous = wasPicker ? null : [...slots.children].find(a => a.href === focused.href);
    (previous || picker.querySelector('[aria-pressed=true]')).focus({ preventScroll: true });
  }
});
document.dispatchEvent(new Event('ches:request-week'));
