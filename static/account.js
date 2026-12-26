(() => {
  const endpoint = 'https://api.ches.dev/site-auth';
  const adminDashboard = 'https://api.ches.dev/auth/if/admin/#/administration/overview';
  const libraryDashboard = 'https://api.ches.dev/auth/if/user/#/library';
  const account = document.querySelector('.site-account');
  if (!account) return;
  const login = account.querySelector('[data-account-login]');
  login.setAttribute('aria-busy', 'true');
  const dashboard = account.querySelector('[data-account-dashboard]');
  const tools = document.createElement('details');
  tools.className = 'account-tools';
  tools.hidden = true;
  const toggle = document.createElement('summary');
  toggle.textContent = 'Tools';
  const toolLinks = document.createElement('div');
  const destinations = [
    { label: 'Calendar', url: 'https://ches.dev/calendar/' },
    { label: 'Service status', url: 'https://ches.dev/service-status/' },
    { label: 'Ches Booking', url: 'https://api.ches.dev/book/' },
    { label: 'Ches Links', url: 'https://api.ches.dev/go/' },
    { label: 'Ches Convert', url: 'https://convert.ches.dev/' },
    { label: 'Ches Drop', url: 'https://images.ches.dev/admin' },
    { label: 'Server console', url: 'https://dash.ches.dev/' },
  ].map(tool => {
    const link = document.createElement('a');
    link.href = tool.url;
    link.textContent = tool.label;
    link.hidden = true;
    if (location.origin === link.origin && location.pathname === link.pathname)
      link.setAttribute('aria-current', 'page');
    return { ...tool, link };
  });
  const emptyTools = document.createElement('p');
  emptyTools.textContent = 'No tools are available for this account.';
  emptyTools.hidden = true;
  toolLinks.append(emptyTools);
  tools.append(toggle, toolLinks);
  dashboard.before(tools);
  document.addEventListener('click', event => {
    if (!tools.contains(event.target)) tools.open = false;
  });
  tools.addEventListener('keydown', event => {
    if (event.key === 'Escape' && tools.open) {
      tools.open = false;
      toggle.focus();
    }
  });
  function updateTools(state) {
    const signedIn = state?.authenticated === true;
    const allowed = new Set(signedIn && Array.isArray(state.toolUrls) ? state.toolUrls : []);
    // Attach only links granted by the session, preserving their order and
    // keyboard focus across background session refreshes.
    let next = emptyTools;
    for (let i = destinations.length - 1; i >= 0; i--) {
      const { url, link } = destinations[i];
      link.hidden = !allowed.has(url);
      if (link.hidden) link.remove();
      else {
        if (link.nextSibling !== next) next.before(link);
        next = link;
      }
    }
    emptyTools.hidden = !signedIn || destinations.some(({ link }) => !link.hidden);
    tools.hidden = !signedIn;
    if (!signedIn) tools.open = false;
    document.dispatchEvent(new Event('ches:tools-updated'));
  }

  const admin = document.createElement('a');
  admin.href = adminDashboard;
  admin.textContent = 'Admin';
  admin.hidden = true;
  dashboard.after(admin);
  const logout = account.querySelector('[data-account-logout]');
  if (account.closest('[data-portfolio-masthead]') && document.body.dataset.chesKeyboard !== 'cpu') {
    toolLinks.append(dashboard, admin, logout);
  }
  const status = account.querySelector('[data-account-status]');
  let busy = false;
  let available = null;
  let revision = 0;
  function offline() {
    login.removeAttribute('aria-busy');
    revision++;
    available = false;
    dashboard.hidden = true;
    admin.hidden = true;
    updateTools(null);
    logout.disabled = true;
    login.setAttribute('aria-disabled', 'true');
    status.textContent = 'Account offline';
  }
  login.addEventListener('click', event => {
    if (available === false) {
      event.preventDefault();
      status.textContent = 'Sign in is unavailable while the server is offline.';
    }
  });
  async function update() {
    if (busy || document.hidden) return;
    const version = ++revision;
    admin.hidden = true;
    try {
      const response = await fetch(`${endpoint}/session`, {
        credentials: 'include',
        cache: 'no-store',
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) throw new Error('Account unavailable');
      const state = await response.json();
      if (version !== revision) return;
      available = true;
      login.removeAttribute('aria-busy');
      login.removeAttribute('aria-disabled');
      updateTools(state);
      login.hidden = state.authenticated === true;
      logout.hidden = state.authenticated !== true;
      logout.disabled = false;
      const signedIn = state.authenticated === true;
      const hasAdminAccess = state.dashboardAdminUrl === adminDashboard;
      dashboard.href = libraryDashboard;
      dashboard.hidden = !(signedIn && state.dashboardUrl === libraryDashboard);
      admin.hidden = true;
      status.textContent = '';
      if (signedIn && hasAdminAccess) {
        try {
          const central = await fetch('https://api.ches.dev/auth/ches-admin-access', {
            credentials: 'include',
            cache: 'no-store',
            signal: AbortSignal.timeout(4000),
          });
          const state = central.ok ? await central.json() : {};
          if (version === revision) admin.hidden = state.admin !== true;
        } catch {
          // The regular account links still work if the central check is unavailable.
        }
      }
    } catch {
      if (version === revision) offline();
    }
  }
  logout.addEventListener('click', async () => {
    if (busy) return;
    revision++;
    busy = true;
    updateTools(null);
    logout.disabled = true;
    status.textContent = 'Signing out…';
    try {
      const response = await fetch(`${endpoint}/logout`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) throw new Error('Sign-out failed');
      const state = await response.json();
      const destination = new URL(state.logoutUrl, endpoint);
      if (destination.origin !== 'https://api.ches.dev') throw new Error('Invalid logout destination');
      location.assign(destination.href);
    } catch {
      // Central sign-out still runs if the application session is already gone or its API fails.
      location.assign('https://api.ches.dev/auth/flows/-/cancel/');
    }
  });
  // The initial session can resolve independently of lazy images and demos.
  void update();
  addEventListener('pageshow', event => {
    if (event.persisted) void update();
  });
  addEventListener('focus', update);
  addEventListener('online', update);
  addEventListener('offline', offline);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      revision++;
      admin.hidden = true;
      tools.open = false;
    } else void update();
  });
  setInterval(update, 60000);
})();
