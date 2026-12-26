// Local capture times. The only place information sent to the browser is the caption.
const photographs = [
  {
    file: 'high-peaks',
    place: 'Adirondack High Peaks, NY',
    taken: '2026-08-09T16:03-04:00',
    date: 'August 9, 2026 · 4:03 PM EDT',
    description: 'Forested ridges fading into blue in the afternoon light.',
  },
  {
    file: 'baha-mar',
    place: 'Baha Mar, Nassau',
    taken: '2023',
    date: 'Summer 2023',
    description: 'Coral and orange sunset over the coast of New Providence in the Bahamas.',
  },
  {
    file: 'gothics',
    place: 'Gothics, Adirondacks',
    taken: '2026-08-09T14:58-04:00',
    date: 'August 9, 2026 · 2:58 PM EDT',
    description: 'Looking past evergreen branches along a sunlit mountain ridge in New York.',
  },
  {
    file: 'catskills',
    place: 'Catskill Mountains, NY',
    taken: '2025-02-21T13:53-05:00',
    date: 'February 21, 2025 · 1:53 PM EST',
    description: 'Snow in the valley below the Catskills, framed by bare trees.',
  },
];
const rotationDelay = 16000;
const portrait = '(max-width: 760px) and (orientation: portrait)';

function element(tag, name, text) {
  const node = document.createElement(tag);
  if (name) node.className = name;
  if (text) node.textContent = text;
  return node;
}

function photoButton(name, label, shape) {
  const button = element('button', name);
  button.type = 'button';
  button.setAttribute('aria-label', label);
  button.title = label;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(svg.namespaceURI, 'path');
  path.setAttribute('d', shape);
  svg.append(path);
  button.append(svg);
  return button;
}

// Shared with the sign-in theme. Everything interactive lives inside the viewer
// or its trigger. No global shortcuts, storage or account state are needed.
export function mountPhotographs(host, base) {
  const dark = matchMedia('(prefers-color-scheme: dark)');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const data = matchMedia('(prefers-reduced-data: reduce)');
  const contrast = matchMedia('(forced-colors: active), (prefers-contrast: more)');
  const connection = navigator.connection;
  const first = () => dark.matches ? 3 : 0;
  const canRotate = () => !motion.matches && !data.matches && !connection?.saveData;
  let index = first();
  let automatic = canRotate();
  let visible = true;
  let timer;
  let request = 0;
  let pending;
  let previous;
  const backdrop = host.querySelector('.photo-backdrop') || element('div', 'photo-backdrop');
  backdrop.setAttribute('aria-hidden', 'true');

  function makePicture(item, priority) {
    const picture = element('picture');
    const file = base + item.file;
    const panorama = item.file === 'baha-mar';
    if (!panorama) {
      const source = element('source');
      source.media = portrait;
      source.srcset = file + '-tall.webp';
      picture.append(source);
    }
    const image = element('img');
    image.alt = '';
    image.fetchPriority = priority;
    image.referrerPolicy = 'no-referrer';
    picture.append(image);
    image.srcset = file + '.webp 1200w, ' + file + '-wide.webp ' + (panorama ? 1774 : 2160) + 'w';
    image.src = file + '.webp';
    return picture;
  }

  // Reuse the browser's early HTML request on the homepage.
  let current = backdrop.querySelector('picture');
  if (!current) {
    current = makePicture(photographs[index], 'high');
    backdrop.append(current);
    host.prepend(backdrop);
  }
  current.dataset.photo = photographs[index].file;
  if (typeof HTMLDialogElement === 'undefined' || !HTMLDialogElement.prototype.showModal) return;

  const info = photoButton('photo-info', 'Photo details and slideshow controls', 'M12 10.5v6 M12 6.8v.15');
  info.setAttribute('aria-haspopup', 'dialog');
  info.setAttribute('aria-controls', 'photo-viewer');
  info.hidden = true;
  const viewer = element('dialog', 'photo-viewer');
  viewer.id = 'photo-viewer';
  viewer.setAttribute('aria-label', 'Photographs by Colin Heslin');
  viewer.dir = 'ltr';
  const card = element('div', 'photo-card');
  const image = element('img', 'photo-preview');
  image.referrerPolicy = 'no-referrer';
  image.draggable = false;
  const close = photoButton('photo-close', 'Close photo details', 'M6 6l12 12 M6 18L18 6');
  const caption = element('div', 'photo-caption');
  const credit = element('div', 'photo-credit');
  credit.setAttribute('aria-live', 'polite');
  credit.setAttribute('aria-atomic', 'true');
  const place = element('strong');
  const taken = element('time');
  const byline = element('span', '', 'By Colin Heslin');
  const count = element('span', 'photo-count');
  const navigation = element('div', 'photo-navigation');
  const back = photoButton('', 'Previous photo', 'm15 5-7 7 7 7');
  const next = photoButton('', 'Next photo', 'm9 5 7 7-7 7');
  const toggle = element('button', 'photo-toggle', 'Auto-rotate');
  toggle.type = 'button';
  toggle.setAttribute('role', 'switch');
  toggle.setAttribute('aria-label', 'Auto-rotate background photos');
  const status = element('div', 'photo-error');
  status.setAttribute('role', 'status');
  credit.append(place, taken, byline);
  navigation.append(back, count, next);
  caption.append(credit, toggle, navigation, status);
  card.append(image, close, caption);
  viewer.append(card);
  host.append(info, viewer);

  function refresh() {
    const item = photographs[index];
    const source = current.querySelector('img');
    if (!source.naturalWidth) return;
    info.hidden = false;
    current.dataset.photo = item.file;
    if (!viewer.open) return;
    image.alt = item.description;
    image.src = source.currentSrc || source.src;
    place.textContent = item.place;
    taken.dateTime = item.taken;
    taken.textContent = item.date;
    count.textContent = (index + 1) + ' / ' + photographs.length;
  }

  function schedule() {
    clearTimeout(timer);
    toggle.setAttribute('aria-checked', String(automatic));
    if (!automatic || !visible || document.hidden || contrast.matches || viewer.open) return;
    timer = setTimeout(() => change(1, false), rotationDelay);
  }

  // Decode before committing the caption and the pixels together. A slow load
  // must never override a later choice, including opening the current photo.
  function cancelPending() {
    request++;
    pending?.remove();
    pending = null;
  }

  async function change(step, manual, attempts = 1) {
    clearTimeout(timer);
    cancelPending();
    const ticket = request;
    const target = (index + step + photographs.length) % photographs.length;
    const picture = makePicture(photographs[target], manual ? 'auto' : 'low');
    pending = picture;
    picture.hidden = true;
    backdrop.append(picture);
    status.textContent = '';
    try {
      await picture.querySelector('img').decode();
    } catch {
      if (ticket !== request) return;
      cancelPending();
      if (attempts < photographs.length - 1) return change(step + Math.sign(step), manual, attempts + 1);
      if (manual) status.textContent = 'Couldn’t load another photo. Try again later.';
      schedule();
      return;
    }
    if (ticket !== request) return;
    pending = null;
    previous?.remove();
    previous = current;
    current = picture;
    index = target;
    picture.hidden = false;
    if (!manual && !motion.matches && visible && !document.hidden && picture.animate) {
      const old = previous;
      const fade = picture.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1250, easing: 'ease-in-out' });
      fade.finished.then(() => old.remove(), () => old.remove());
    } else {
      previous.remove();
    }
    if (manual) automatic = false;
    refresh();
    schedule();
  }

  const initial = current;
  const initialImage = initial.querySelector('img');
  initialImage.addEventListener('load', () => {
    if (current === initial) refresh();
  });
  function initialFailure() {
    if (current === initial && !pending && !initialImage.naturalWidth) change(1, false);
  }
  initialImage.addEventListener('error', initialFailure);
  if (initialImage.complete) initialImage.naturalWidth ? refresh() : initialFailure();

  info.addEventListener('click', () => {
    clearTimeout(timer);
    cancelPending();
    status.textContent = '';
    viewer.showModal();
    refresh();
  });
  close.addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close();
  });
  viewer.addEventListener('close', () => {
    info.focus({ preventScroll: true });
    schedule();
  });
  toggle.addEventListener('click', () => {
    automatic = !automatic;
    schedule();
  });
  back.addEventListener('click', () => change(-1, true));
  next.addEventListener('click', () => change(1, true));
  viewer.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      change(event.key === 'ArrowRight' ? 1 : -1, true);
    }
  });
  let touch;
  image.addEventListener('pointerdown', event => {
    if (event.isPrimary && event.pointerType === 'touch') touch = event;
  });
  image.addEventListener('pointercancel', () => { touch = null; });
  image.addEventListener('pointerup', event => {
    if (!touch || event.pointerId !== touch.pointerId) return;
    const distance = event.clientX - touch.clientX;
    const rise = event.clientY - touch.clientY;
    touch = null;
    if (Math.abs(distance) > Math.max(46, 1.5 * Math.abs(rise))) change(distance < 0 ? 1 : -1, true);
  });

  function preferenceChanged() {
    if (!canRotate()) automatic = false;
    if (!viewer.open) cancelPending();
    if (contrast.matches && viewer.open) viewer.close();
    schedule();
  }
  for (const query of [motion, data, contrast]) query.addEventListener('change', preferenceChanged);
  connection?.addEventListener?.('change', preferenceChanged);
  dark.addEventListener('change', () => {
    if (current !== initial) return;
    // The server-rendered picture follows the OS without a script.
    if (initial.querySelector('source[media*="color-scheme"]')) {
      index = first();
      refresh();
    } else if (index !== first()) {
      change(first() - index, false);
    }
  });
  document.addEventListener('visibilitychange', schedule);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      schedule();
    }).observe(host);
  }
  schedule();
}
