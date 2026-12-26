import { partition } from './partition.mjs';
const get = id => document.getElementById(id);
const label = { train: 'Training', test: 'Test', mixed: 'Both' };
const stage = ['', 'Underripe', 'Breaking', 'Ripe, first stage', 'Ripe, second stage', 'Overripe'];
const group = { T10: '10 °C', T20: '20 °C', Tam: 'Ambient temperature' };
const fmt = n => n.toLocaleString('en-US');
const cells = get('fruit-plot');
const picker = get('fruit-number');
const share = get('holdout');
const controls = [...document.querySelectorAll('#data-lab [data-group]')];
const create = (tag, value) => {
  const node = document.createElement(tag);
  if (value !== undefined) node.textContent = value;
  return node;
};
async function setup() {
  const response = await fetch(new URL('./hass.json', import.meta.url), { signal: AbortSignal.timeout?.(15000) });
  if (!response.ok) throw Error('Dataset unavailable');
  const samples = await response.json();
  let seed = 27,
    byFruit = false,
    current;
  for (const [number] of samples) {
    const name = '#' + String(number).padStart(3, '0');
    picker.add(new Option(name, String(number)));
    const spot = create('span');
    spot.dataset.id = number;
    cells.append(spot);
  }

  function inspect() {
    const item = current.results[picker.selectedIndex];
    cells.querySelector('.inspected')?.classList.remove('inspected');
    cells.children[picker.selectedIndex].classList.add('inspected');
    get('fruit-group').textContent =
      group[item.group] + ' · ' + (item.count - item.held) + ' training · ' + item.held + ' test';
    const row = get('fruit-days'),
      log = get('fruit-log');
    row.replaceChildren();
    log.replaceChildren();
    let pairs = 0;
    item.pairs.forEach((reading, i) => {
      const event = create('div');
      const entry = create('tr');
      const day = String(i + 1);
      event.append(create('span', day));
      entry.append(create('th', day));
      if (reading && reading.pair[0] !== reading.pair[1]) pairs++;
      for (const view of reading?.pair ?? [null, null]) {
        const dot = create('span');
        dot.className = 'fruit-dot';
        dot.dataset.set = view === null ? 'missing' : view ? 'test' : 'train';
        event.append(dot);
        entry.append(create('td', label[dot.dataset.set] ?? 'No file'));
      }
      event.append(create('span', reading?.stage ?? '–'));
      entry.append(create('td', stage[reading?.stage] ?? '–'));
      log.append(entry);
      row.append(event);
    });
    const sample = 'Fruit ' + picker.value;
    get('fruit-explainer').textContent = pairs
      ? sample +
        ' has opposite sides split between the two sets on ' +
        pairs +
        (pairs === 1 ? ' day.' : ' days.') +
        ' The camera and lighting were the same for both shots.'
      : item.set === 'mixed'
        ? sample + ' appears in both sets on different days.'
        : sample +
          ' stays entirely in the ' +
          label[item.set].toLowerCase() +
          ' set. The stage number comes from the researchers’ labels.';
  }
  function run() {
    current = partition(samples, byFruit, Number(share.value), seed);
    const { results, testCount, repeated, overlap } = current;
    for (const [index, item] of results.entries()) {
      const dot = cells.children[index];
      dot.dataset.set = item.set;
      dot.title = 'Fruit ' + item.number + ' · ' + label[item.set];
    }
    controls.forEach(b => b.setAttribute('aria-pressed', String(byFruit === (b.dataset.group === 'fruit'))));
    const percent = (repeated / testCount) * 100;
    get('overlap-stat').textContent = percent.toFixed(percent % 1 === 0 ? 0 : 1) + '%';
    get('overlap-stat').dataset.clean = String(!repeated);
    get('overlap-totals').textContent =
      fmt(repeated) +
      ' of ' +
      fmt(testCount) +
      ' test photos · ' +
      fmt(overlap) +
      (overlap === 1 ? ' fruit ID spans' : ' fruit IDs span') +
      ' both sets.';
    inspect();
  }
  for (const button of controls)
    button.onclick = () => {
      byFruit = button.dataset.group === 'fruit';
      run();
    };
  get('reshuffle').onclick = () => {
    seed++;
    run();
  };
  share.onchange = run;
  picker.onchange = inspect;
  cells.onclick = event => {
    const n = event.target.dataset.id;
    if (n) {
      picker.value = n;
      inspect();
    }
  };
  run();
  document.querySelector('.partition-lab').hidden = false;
  get('dataset-status').hidden = true;
}
const loading = get('dataset-placeholder');
const status = get('dataset-status');
loading.hidden = false;
status.textContent = 'Loading the photo index…';
status.setAttribute('aria-busy', 'true');
setup()
  .catch(() => {
    status.textContent = 'The dataset index couldn’t load. The original data is available below.';
  })
  .finally(() => {
    loading.hidden = true;
    status.removeAttribute('aria-busy');
  });
