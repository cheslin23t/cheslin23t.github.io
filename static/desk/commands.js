import { register, helpFor } from './registry.mjs';

const get = id => document.getElementById(id);
const input = get('command');
const form = get('command-form');
const order = get('module-order');
const output = get('command-output');
const resolution = get('command-resolution');
const source = get('command-source');
const history = [];
let cursor = 0;
let draft = '';
let registry = register(order?.value === 'reversed');

function show(raw) {
  const { title, text, note, key, record } = helpFor(raw, registry);
  resolution.textContent = title;
  output.textContent = text;
  output.closest('.terminal-log').scrollTop = 0;
  if (!source) return;
  get('trace-input').textContent = raw;
  get('trace-key').textContent = key || 'All commands';
  get('trace-name').textContent = record ? record.handler + '()' : key ? 'No match' : 'Command list';
  get('trace-explain').textContent = note;
  source.hidden = !record;
  if (record) {
    const location = 'modules/' + record.file + '.py#L' + record.line;
    source.href =
      'https://github.com/cheslin23t/JBCL-Commandline-CLI/blob/e8ea1d90172bec3f6f390c92f8e32978f1a0d036/' +
      location;
    get('command-file').textContent = location;
  }
}

function lookup(value) {
  const raw = value.trim();
  if (!raw) {
    input.focus();
    return;
  }
  show(raw);
  if (history.at(-1) !== raw) history.push(raw);
  if (history.length > 100) history.shift();
  cursor = history.length;
  input.value = draft = '';
}

input.addEventListener('keydown', event => {
  if (event.isComposing || (event.key !== 'ArrowUp' && event.key !== 'ArrowDown')) return;
  event.preventDefault();
  if (cursor === history.length) draft = input.value;
  cursor = Math.max(0, Math.min(history.length, cursor + (event.key === 'ArrowUp' ? -1 : 1)));
  input.value = history[cursor] ?? draft;
  input.setSelectionRange(input.value.length, input.value.length);
});

get('clear-terminal').onclick = () => {
  resolution.textContent = output.textContent = '';
  if (source) {
    for (const id of ['trace-input', 'trace-key', 'trace-name']) get(id).textContent = '—';
    get('trace-explain').textContent = 'Enter a name to follow the lookup.';
    source.hidden = true;
  }
  cursor = history.length;
  input.value = draft = '';
  input.focus();
};
form.addEventListener('submit', event => {
  event.preventDefault();
  lookup(input.value);
});
for (const button of document.querySelectorAll('[data-command]')) {
  button.addEventListener('click', () => lookup(button.dataset.command));
}
if (order) {
  order.addEventListener('change', () => {
    registry = register(order.value === 'reversed');
    // The duplicate alias is the only key affected by the module order.
    show('help calc');
    input.value = 'help calc';
    cursor = history.length;
  });
}
show(input.defaultValue);
for (const control of document.querySelectorAll(
  '.terminal :disabled, .command-presets button, #module-order',
)) {
  control.disabled = false;
}
input.addEventListener('focus', () => input.select(), { once: true });
