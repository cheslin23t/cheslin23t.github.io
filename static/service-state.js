// Shared vocabulary for the public feed and its owner controls. An explicit
// override wins even if the last probe reported the service as healthy.
const labels = new Map([
  ['running', 'Running'],
  ['offline', 'Offline'],
  ['paused', 'Paused'],
  ['disabled', 'Disabled'],
  ['starting', 'Starting'],
  ['stopping', 'Stopping'],
  ['restarting', 'Restarting'],
  ['unknown', 'Unknown'],
]);
export function serviceState(service) {
  let code = labels.has(service.state) ? service.state : 'unknown';
  if (code === 'running' && service.active === false) code = 'offline';
  if (code === 'running' && service.active !== true) code = 'unknown';
  const disabled = code === 'disabled';
  const online = code === 'running';
  const changing = ['starting', 'stopping', 'restarting'].includes(code);
  return {
    code,
    label: labels.get(code),
    online,
    disabled,
    tone: disabled ? 'disabled' : online ? 'online' : changing ? 'transition' : 'neutral',
    filter: disabled ? 'disabled' : online ? 'online' : 'attention',
  };
}
function servicePriority(service) {
  const { online, disabled } = serviceState(service);
  return online ? 0 : disabled ? 2 : 1;
}
export function compareServices(a, b) {
  return servicePriority(a) - servicePriority(b) || a.name.localeCompare(b.name) || a.id.localeCompare(b.id);
}
export function categoryTitle(category) {
  return category === 'web' ? 'Web' : category === 'minecraft' ? 'Minecraft' : category || 'Other';
}
const clock = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });
export function setTime(node, value, prefix = 'Checked') {
  const date = new Date(value ?? '');
  if (Number.isFinite(date.getTime())) {
    node.dateTime = date.toISOString();
    node.textContent = prefix + ' ' + clock.format(date);
    node.title = date.toLocaleString();
  } else {
    node.removeAttribute('datetime');
    node.removeAttribute('title');
    node.textContent = 'Check time unavailable';
  }
}
