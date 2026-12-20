import test from 'node:test';
import assert from 'node:assert/strict';
import { helpFor, register } from '../static/desk/registry.mjs';

test('the JB-X help list contains each Python command once', () => {
  const registry = register();
  const list = helpFor('help', registry);
  const names = list.text.split('\n').map(line => line.split(' ')[0]);
  assert.deepEqual(names.sort(), ['dupe', 'help', 'inventory', 'math', 'quit', 'trade', 'value']);
  assert.equal(registeredAliases(registry), 21);
  assert.deepEqual(helpFor('?', registry), list);
  assert.deepEqual(helpFor('H', registry), list);
});

function registeredAliases(registry) {
  let aliases = 0;
  for (const [key, records] of registry) aliases += records.filter(item => item.name !== key).length;
  return aliases;
}

test('help resolves the original record by command, nickname or help alias', () => {
  const registry = register();
  const value = helpFor('help value', registry);
  for (const command of ['  H    val  ', '? item', 'IT', 'itm', 'value Carbonara', 'v']) {
    const result = helpFor(command, registry);
    assert.equal(result.record, value.record);
    assert.equal(result.text, value.text);
    assert.equal(result.record.handler, 'values');
    assert.equal(result.record.file, 'values');
    assert.equal(result.record.line, 3);
  }
  assert.match(value.text, /Usage: value <name\.\.\.>/);
});

test('the last declaration wins for calc, the only duplicate key', () => {
  const registry = register();
  const reverse = register(true);
  const duplicates = [...registry.keys()].filter(key => registry.get(key).length > 1);
  assert.deepEqual(duplicates, ['calc']);
  const normal = helpFor('help calc', registry);
  const reversed = helpFor('calc', reverse);
  assert.equal(normal.record, helpFor('trade', registry).record);
  assert.equal(reversed.record, helpFor('math', reverse).record);
  assert.deepEqual([normal.record.handler, normal.record.line], ['trade', 121]);
  assert.deepEqual([reversed.record.handler, reversed.record.line], ['math_command', 49]);
  for (const key of registry.keys()) {
    if (key !== 'calc') assert.deepEqual(registry.get(key), reverse.get(key));
  }
});

test('unknown names have no associated function or stale source', () => {
  const registry = register();
  for (const name of ['none', 'constructor', '__proto__', '<abc>']) {
    const result = helpFor('help ' + name, registry);
    assert.equal(result.record, undefined);
    assert.equal(result.key, name);
    assert.equal(result.title, 'No such command');
  }
});
