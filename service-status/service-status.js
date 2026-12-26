import '../static/desk/icons.js?v=folio1';
import { serviceState, categoryTitle, setTime } from '../static/service-state.js';

const endpoint = 'https://api.ches.dev/service-status/v1/services';
const byId = id => document.getElementById(id);
const list = byId('service-controls-list');
const feedback = byId('service-feedback');
const refresh = byId('service-refresh');
const undo = byId('service-undo');
const search = byId('service-search');
const filters = document.querySelectorAll('.health-filters button');
const panel = byId('monitor');
const timestamp = byId('status-timestamp');
const rows = new Map();
let busy = false;
let needsRefresh = true;
let filter = 'all';


function message(text, error = false) {
  feedback.textContent = text;
  feedback.classList.toggle('error', error);
}

function applyFilters() {
  const q = search.value.trim().toLocaleLowerCase();
  let matches = 0;
  for (const { row, view, service } of rows.values()) {
    const label = service.name + ' ' + categoryTitle(service.category) + ' ' + view.label;
    row.hidden = (filter !== 'all' && view.filter !== filter) || !label.toLocaleLowerCase().includes(q);
    if (!row.hidden) matches++;
  }
  for (const group of list.children) group.hidden = !group.querySelector('li:not([hidden])');
  byId('result-count').textContent =
    q || filter !== 'all' ? (matches ? matches + ' of ' + rows.size + ' shown' : 'No matching services') : '';
}

function render({ services, generatedAt, stale = false }) {
  if (
    !Array.isArray(services) ||
    services.some(s => !s?.id || typeof s.name !== 'string') ||
    new Set(services.map(s => s.id)).size !== services.length
  )
    throw Error('Invalid service response');
  const focused = [...rows].find(([, v]) => v.button === document.activeElement)?.[0];
  const totals = { all: services.length, online: 0, disabled: 0, attention: 0 };
  const groups = new Map();
  const content = document.createDocumentFragment();
  rows.clear();

  for (const service of services) {
    if (!groups.has(service.category)) {
      const group = document.createElement('section');
      group.className = 'service-control-group';
      const heading = document.createElement('h2');
      heading.textContent = categoryTitle(service.category);
      const entries = document.createElement('ul');
      group.append(heading, entries);
      groups.set(service.category, entries);
      content.append(group);
    }
    const row = document.createElement('li');
    const view = serviceState(service);
    totals[view.filter]++;
    const identity = document.createElement('div');
    const name = document.createElement('strong');
    name.textContent = service.name;
    const time = document.createElement('time');
    if (service.checkedAt) setTime(time, service.checkedAt);
    else time.textContent = view.disabled ? 'Public override' : 'Live checks';
    identity.append(name, time);
    const mode = document.createElement('span');
    mode.className = 'service-control-mode';
    mode.dataset.tone = stale && !view.disabled ? 'neutral' : view.tone;
    mode.textContent = stale ? 'Last known ' + view.label.toLowerCase() : view.label;
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = view.disabled ? 'Use live checks' : 'Mark disabled';
    button.setAttribute('aria-label', button.textContent + ' for ' + service.name);
    button.setAttribute('aria-describedby', 'service-note');
    button.addEventListener('click', () => void request(service, !view.disabled));
    row.append(identity, mode, button);
    groups.get(service.category).append(row);
    rows.set(service.id, { button, row, service, view });
  }
  list.replaceChildren(content);
  byId('overview-title').textContent = stale ? 'Last known status' : 'Public status';
  byId('status-count').textContent = totals.online + ' of ' + totals.all + ' running';
  byId('online-ring').setAttribute(
    'stroke-dasharray',
    (totals.all ? (totals.online / totals.all) * 100 : 0) + ' 100',
  );
  for (const button of filters) button.lastElementChild.textContent = totals[button.dataset.filter];
  timestamp.hidden = !generatedAt;
  if (generatedAt) setTime(timestamp, generatedAt, stale ? 'Last snapshot' : 'Updated');
  panel.dataset.stale = String(stale);
  panel.hidden = false;
  applyFilters();
  if (focused) {
    const next = rows.get(focused);
    if (next && !next.row.hidden) next.button.focus({ preventScroll: true });
    else document.querySelector('.health-filters [aria-pressed=true]').focus({ preventScroll: true });
  }
}

async function request(service, disabled, isUndo = false) {
  if (busy || (service && needsRefresh)) return;
  busy = true;
  refresh.disabled = true;
  undo.hidden = true;
  undo.onclick = null;
  list.setAttribute('aria-busy', 'true');
  byId('monitor-placeholder').hidden = !panel.hidden;
  for (const { button } of rows.values()) button.setAttribute('aria-disabled', 'true');
  message(service ? 'Saving…' : 'Loading services…');
  try {
    const response = await fetch(endpoint, {
      method: service ? 'PATCH' : 'GET',
      credentials: 'include',
      cache: 'no-store',
      signal: AbortSignal.timeout(16000),
      ...(service && {
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: service.id, disabled }),
      }),
    });
    if (response.status === 401 || response.status === 403) {
      needsRefresh = true;
      rows.clear();
      list.replaceChildren();
      panel.hidden = timestamp.hidden = true;
      message(
        response.status === 401
          ? 'Sign in to manage service status.'
          : 'Ask your Authentik administrator for the services:manage permission.',
        true,
      );
      refresh.hidden = response.status === 401;
      return;
    }
    if (!response.ok) throw Error('Service status request failed');
    const snapshot = await response.json();
    render(snapshot);
    const current = service && rows.get(service.id);
    // Never present a write as successful until the returned list confirms it.
    if (service && (!current || current.view.disabled !== disabled)) throw Error('Unconfirmed change');
    needsRefresh = false;
    refresh.hidden = false;
    const feedbackText = service
      ? service.name + (disabled ? ' is marked Disabled.' : ' is using live checks.')
      : snapshot.services.length
        ? ''
        : 'No monitored services are currently listed.';
    message(feedbackText + (snapshot.stale ? ' The last checks may be out of date.' : ''));
    if (service && !isUndo) {
      undo.hidden = false;
      undo.onclick = () => void request(current.service, !disabled, true);
    } else if (isUndo && current) {
      (current.row.hidden ? search : current.button).focus();
    }
  } catch {
    needsRefresh = true;
    refresh.hidden = false;
    message(
      service
        ? 'Couldn’t confirm the change. Refresh to check the saved status.'
        : 'Couldn’t load current status. Refresh before making changes.',
      true,
    );
    if (service) {
      refresh.disabled = false;
      refresh.focus();
    }
  } finally {
    busy = false;
    refresh.disabled = false;
    list.setAttribute('aria-busy', 'false');
    byId('monitor-placeholder').hidden = true;
    for (const { button } of rows.values()) button.setAttribute('aria-disabled', String(needsRefresh));
  }
}
for (const button of filters)
  button.addEventListener('click', () => {
    filter = button.dataset.filter;
    for (const option of filters) option.setAttribute('aria-pressed', String(option === button));
    applyFilters();
  });
search.addEventListener('input', applyFilters);
refresh.addEventListener('click', () => void request());
void request();
