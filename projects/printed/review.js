import { PrintQueue } from './queue.mjs?v=1';

const byId = id => document.getElementById(id);
const board = byId('print-queue');
const demo = byId('store-demo');
const reset = byId('reset-samples');
const heading = byId('queue-title');
let queue = new PrintQueue();

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function transition(id, action) {
  let message;
  if (action === 'Hide') {
    queue.hide(id);
    message = `Print #${id} is hidden. The record is still in Prints.`;
  } else {
    queue.review(id, action.toLowerCase());
    message = action === 'Approve'
      ? `Approved #${id}. Its budget and payment method carried over to the new print.`
      : `Denied #${id}. No print was created.`;
  }
  render(message);
  // Keep keyboard focus with the record that moved, or at the next decision.
  const next = byId('print-' + id) || byId('pending-list').firstElementChild ||
    byId('active-list').firstElementChild || reset;
  next.focus({ preventScroll: true });
  next.scrollIntoView({ block: 'nearest' });
}

function row(item, active) {
  const li = element('li');
  li.id = (active ? 'print-' : 'request-') + item.id;
  li.tabIndex = -1;
  const summary = element('div', null, 'request-details');
  const title = active
    ? (item.linkTo3DPrint ? 'Thingiverse ' : '') + item.printName
    : item.custom ? item.modelDetails : 'Thingiverse ' + item.thingiverseUrl;
  const label = active ? 'Print' : (item.custom ? 'Custom model' : 'Existing model');
  summary.append(element('span', `${label} #${item.id}`, 'request-id'), element('strong', title));
  if (!active && item.custom) summary.append(element('span', item.modelSize));
  const amount = active ? item.printCost : item.budget;
  summary.append(element('span', `$${amount} · ${item.payment}${active ? ' · Unpaid' : ''}`));
  const buttons = element('div', null, 'decision');
  for (const action of active ? ['Hide'] : ['Approve', 'Deny']) {
    const button = element('button', action);
    button.type = 'button';
    button.setAttribute('aria-label', `${action} ${active ? 'print' : 'submission'} #${item.id}`);
    button.addEventListener('click', () => transition(item.id, action));
    buttons.append(button);
  }
  li.append(summary, buttons);
  return li;
}

function render(message, pristine = false) {
  for (const key of ['pending', 'active']) {
    const items = queue[key];
    byId(key + '-list').replaceChildren(...items.map(item => row(item, key === 'active')));
    byId(key + '-count').textContent = items.length;
    byId(key + '-empty').hidden = items.length > 0;
  }
  reset.disabled = pristine;
  if (message) byId('review-status').textContent = message;
}

reset.addEventListener('click', () => {
  queue = new PrintQueue();
  render('The two original samples are ready to review.', true);
  heading.focus();
});
byId('add-sample').addEventListener('click', () => {
  demo.dispatchEvent(new CustomEvent('ches:open-store', { detail: 'order' }));
});

// Only accept an explicit review from our open, sandboxed archive. The
// iframe never includes customer contact details, notes or reference URLs.
window.addEventListener('message', event => {
  const frame = demo.querySelector('iframe');
  if (!demo.open || !frame || event.source !== frame.contentWindow || event.origin !== 'null' ||
      event.data?.type !== 'printed:review') return;
  const item = queue.submit(event.data.request);
  if (!item) return;
  demo.close();
  render(`Submission #${item.id} is ready to review.`);
  const request = byId('request-' + item.id);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    request.animate?.([{ opacity: .45, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }],
      { duration: 210, easing: 'ease-out' });
  }
  request.focus({ preventScroll: true });
  request.scrollIntoView({ block: 'center' });
});

render(null, true);
byId('add-sample').hidden = !demo.showModal;
board.hidden = false;
byId('review-link').hidden = false;
