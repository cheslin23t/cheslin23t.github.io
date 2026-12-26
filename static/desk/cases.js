import './icons.js?v=folio1';

// Native image and site links stay usable with scripts or dialogs disabled.
const primaryClick = event =>
  !event.defaultPrevented &&
  !event.button &&
  !event.altKey &&
  !event.ctrlKey &&
  !event.metaKey &&
  !event.shiftKey;

function setupGallery(gallery) {
  const nav = gallery.querySelector('.screen-nav');
  const controls = [...nav.querySelectorAll('button')];
  const views = controls.map(button => document.getElementById(button.getAttribute('aria-controls')));
  const viewer = gallery.querySelector('.image-viewer');
  const image = viewer.querySelector('img');
  const viewport = viewer.querySelector('.viewer-frame');
  const resize = viewer.querySelector('[data-native-size]');
  const caption = viewer.querySelector('[role="status"]');
  const launch = gallery.classList.contains('printed-gallery') && document.getElementById('launch-store');
  let current = 0;

  // At natural size use native scrolling, including touch and keyboard,
  // so a user can inspect the smallest details in the original screenshot.
  function setActualSize(actual) {
    resize.setAttribute('aria-pressed', String(actual));
    resize.title = actual ? 'Fit to window' : 'Actual size';
    viewport.classList.toggle('actual-size', actual);
    if (actual) viewport.tabIndex = 0;
    else viewport.removeAttribute('tabindex');
    viewport.scrollTo({
      left: (viewport.scrollWidth - viewport.clientWidth) / 2,
      top: 0,
      behavior: 'instant',
    });
  }
  function measureImage() {
    if (!viewer.open || viewport.classList.contains('actual-size')) return;
    resize.hidden = image.naturalWidth <= image.clientWidth && image.naturalHeight <= image.clientHeight;
  }
  image.addEventListener('load', measureImage);
  window.addEventListener('resize', measureImage);
  resize.addEventListener('click', event => {
    const actual = resize.getAttribute('aria-pressed') !== 'true';
    setActualSize(actual);
    if (actual && event.detail === 0) viewport.focus({ preventScroll: true });
    if (!actual) measureImage();
  });

  function select(index, updateUrl = true) {
    current = (index + views.length) % views.length;
    const view = views[current];
    const changed = view.hidden;
    views.forEach((figure, i) => {
      figure.hidden = figure !== view;
      controls[i].setAttribute('aria-pressed', String(i === current));
    });
    if (changed && updateUrl && !viewer.open && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      view.animate?.([{ opacity: .52, transform: 'translateY(5px)' }, { opacity: 1, transform: 'none' }],
        { duration: 195, easing: 'ease-out' });
    }
    if (launch) {
      launch.textContent = view.id === 'order-screen' ? 'Try the order form' : 'Try the storefront';
    }
    if (updateUrl && location.hash !== '#' + view.id) {
      // Preview changes are one stop in the browser's Back history.
      try {
        history.replaceState(history.state, '', '#' + view.id);
      } catch {
        /* file previews */
      }
    }
    if (viewer.open) {
      setActualSize(false);
      resize.hidden = true;
      const original = view.querySelector('img');
      image.src = original.currentSrc || original.src;
      image.alt = original.alt;
      caption.textContent = controls[current].textContent;
    }
  }

  function fromHash() {
    const index = views.findIndex(view => '#' + view.id === location.hash);
    if (index < 0) return;
    select(index, false);
    gallery.scrollIntoView({ block: 'nearest' });
  }
  controls.forEach((button, i) => button.addEventListener('click', () => select(i)));
  function move(event) {
    if (event.target === viewport) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const index = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: views.length - 1 }[
      event.key
    ];
    if (index == null) return;
    event.preventDefault();
    select(index);
    if (!viewer.open) controls[current].focus({ preventScroll: true });
  }
  nav.addEventListener('keydown', move);
  viewer.addEventListener('keydown', move);
  viewer.querySelector('[data-prev]').onclick = () => select(current - 1);
  viewer.querySelector('[data-next]').onclick = () => select(current + 1);
  viewer.addEventListener('close', () => {
    // The link that opened the dialog may now belong to a different view.
    views[current].querySelector('a').focus({ preventScroll: true });
    image.removeAttribute('src');
  });
  for (const link of gallery.querySelectorAll('[data-zoom]')) {
    link.addEventListener('click', event => {
      if (!primaryClick(event) || !viewer.showModal) return;
      event.preventDefault();
      viewer.showModal();
      select(current, false);
    });
  }

  // Leave vertical scrolling and pinch zoom to the browser.
  let origin;
  gallery.addEventListener('pointerdown', event => {
    origin =
      event.isPrimary &&
      event.pointerType !== 'mouse' &&
      event.target.closest('.screen-image, .viewer-frame:not(.actual-size) img')
        ? { id: event.pointerId, x: event.clientX, y: event.clientY }
        : null;
  });
  gallery.addEventListener('pointercancel', () => {
    origin = null;
  });
  gallery.addEventListener('pointerup', event => {
    if (origin?.id !== event.pointerId) return;
    const dx = event.clientX - origin.x;
    const dy = event.clientY - origin.y;
    origin = null;
    if (Math.abs(dx) > Math.max(45, Math.abs(dy) * 1.4)) select(current + (dx < 0 ? 1 : -1));
  });

  select(0, false);
  nav.hidden = false;
  fromHash();
  window.addEventListener('hashchange', fromHash);
}

for (const gallery of document.querySelectorAll('[data-gallery]')) setupGallery(gallery);
for (const dialog of document.querySelectorAll('.study #main dialog')) {
  dialog.querySelector('[data-close]').onclick = () => dialog.close();
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
}

// Load the archived customer flow only while open. Its sandbox has no
// same-origin access and its CSP blocks submissions and remote requests.
const demo = document.getElementById('store-demo');
if (demo?.showModal) {
  const template = document.getElementById('store-template');
  const loading = document.getElementById('store-loading');
  let frame;
  let timeout;
  function ready(current) {
    if (current !== frame) return;
    clearTimeout(timeout);
    demo.removeAttribute('aria-busy');
    frame.removeAttribute('aria-busy');
    loading.hidden = true;
  }
  demo.addEventListener('ches:open-store', event => {
    if (demo.open) return;
    // Use a fresh browsing context so a previous about:blank load cannot
    // reveal the old order form or consume input during a quick reopen.
    clearTimeout(timeout);
    frame?.remove();
    frame = template.content.querySelector('iframe').cloneNode(false);
    const current = frame;
    demo.setAttribute('aria-busy', 'true');
    loading.hidden = false;
    frame.setAttribute('aria-busy', 'true');
    frame.addEventListener('load', () => ready(current), { once: true });
    frame.src = frame.dataset.embed + (event.detail === 'order' ? '#order' : '');
    demo.append(frame);
    demo.showModal();
    // A failed navigation can leave an iframe without a load event. Always
    // release its cover and leave the original-site and close controls available.
    timeout = setTimeout(() => ready(current), 15000);
  });
  document.getElementById('launch-store').addEventListener('click', event => {
    if (!primaryClick(event)) return;
    event.preventDefault();
    demo.dispatchEvent(new CustomEvent('ches:open-store', { detail: location.hash === '#order-screen' ? 'order' : '' }));
  });
  window.addEventListener('message', event => {
    if (demo.open && frame && event.source === frame.contentWindow && event.data === 'printed:close') demo.close();
  });
  demo.addEventListener('close', () => {
    if (demo.open || !frame) return;
    ready(frame);
    frame.remove();
    frame = null;
  });
}
