// Keep native links, history, scroll restoration and Safari's swipe gesture.
// A cross-origin handoff can animate each page, but cannot share a snapshot.
(() => {
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const nav = window.navigation;
  // An older server can mount the workspace after the document was painted.
  // In that case animate the actual workspace as soon as it is ready.
  const mounted = root.dataset.chesTransition === 'mount';
  const transitions = !mounted && 'onpagereveal' in window && 'onpageswap' in window;
  const easing = 'cubic-bezier(.2,.7,.2,1)';
  let fade;
  let entered = false;

  function direction(activation) {
    const from = activation?.from?.index;
    const to = activation?.entry?.index;
    const back = activation?.navigationType === 'traverse' && to >= 0 && from > to;
    root.dataset.travel = back ? 'back' : 'forward';
    return back ? -1 : 1;
  }

  function restore() {
    fade?.cancel();
    fade = null;
  }

  // A deferred app bootstrap may run between the first paint and pageshow.
  // Set the travel direction before the browser samples any new keyframes.
  direction(nav?.activation);

  function enter(event) {
    if (entered) return;
    entered = true;
    restore();
    const sign = direction(nav?.activation);
    const transition = event?.viewTransition || document.activeViewTransition;
    if (transition) {
      // A browser may decline a snapshot after pagereveal, e.g. if another
      // page was requested before painting or the viewport changed.
      transition.ready.catch(() => {
        if (entered && !document.hidden && !event?.hasUAVisualTransition) appear(sign);
      });
    } else if (!event?.hasUAVisualTransition) appear(sign);
  }

  function appear(sign) {
    if (reduced.matches) return;
    // Used on cross-origin entries, older browsers and history restores that
    // don't have a previous frame. Leave persistent toolbars in place.
    const content = document.querySelector('body > main') || document.body;
    if (!content?.animate) return;
    content.animate(
      [{ opacity: .68, transform: 'translateY(' + sign * 7 + 'px)' }, { opacity: 1, transform: 'none' }],
      { duration: 240, easing },
    );
  }

  function leave(url) {
    if (reduced.matches || fade || (url.protocol !== 'https:' && url.origin !== location.origin)) return;
    if (url.origin === location.origin) {
      if (url.pathname === location.pathname && url.search === location.search) return;
      // Local sign-in paths redirect to the identity provider. The browser
      // cannot carry a view transition through a cross-origin redirect.
      if (transitions && !/^\/(?:site-auth|auth)\//.test(url.pathname)) return;
    } else if (url.hostname !== 'ches.dev' && !url.hostname.endsWith('.ches.dev')) return;
    // Never delay navigation or hold a faded page if the request is cancelled.
    fade = root.animate?.(
      [{ opacity: 1 }, { opacity: .72, offset: .22 }, { opacity: .72, offset: .78 }, { opacity: 1 }],
      { duration: 920, easing: 'linear' },
    );
    if (fade) fade.onfinish = () => { fade = null; };
  }

  addEventListener('pageswap', event => {
    if (!event.viewTransition) return;
    // A new navigation can interrupt the outgoing snapshot. Its rejection
    // is expected and there is nothing to repaint on the outgoing page.
    event.viewTransition.ready.catch(() => {});
    restore();
    direction(event.activation);
  });
  addEventListener('pagereveal', enter);
  addEventListener('pageshow', event => {
    // On restored pages a supported pagereveal can follow pageshow.
    if (event.persisted) direction(nav?.activation);
    if (!transitions) enter(event);
    else requestAnimationFrame(() => enter(event));
  });
  addEventListener('pagehide', () => {
    entered = false;
    restore();
  });
  addEventListener('hashchange', () => {
    if (reduced.matches) return;
    // Anchor scrolling and history restoration still belong to the browser.
    // Chapter changes have their own animation alongside the CPU camera.
    const target = document.querySelector(':target') || document.querySelector('body > main');
    if (!target || target.closest('.step, .screen-gallery, dialog')) return;
    target.animate?.([{ opacity: .66 }, { opacity: 1 }], { duration: 240, easing });
  });
  if (!transitions) {
    if (!mounted && document.readyState === 'loading') document.addEventListener('DOMContentLoaded', enter, { once: true });
    else enter();
  } else if (document.readyState === 'complete') {
    // Some app shells attach the module after their first paint.
    requestAnimationFrame(() => enter());
  }

  if (nav) {
    nav.addEventListener('navigate', event => {
      if (event.destination.sameDocument || event.hasUAVisualTransition || event.downloadRequest != null ||
          event.defaultPrevented || event.navigationType === 'reload') return;
      leave(new URL(event.destination.url));
    });
    nav.addEventListener('navigateerror', restore);
  } else {
    addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
          event.altKey || event.shiftKey) return;
      const link = event.target.closest?.('a[href]');
      if (!link || link.hasAttribute('download') || link.target && link.target !== '_self') return;
      leave(new URL(link.href, location.href));
    });
  }
})();
