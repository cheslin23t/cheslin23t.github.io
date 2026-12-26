import test from 'node:test';
import assert from 'node:assert/strict';
import { compareServices } from '../static/service-state.js';

test('online checks lead across categories, followed by attention and disabled services', () => {
  const services = [
    { id: 'a', name: 'Alpha', category: 'web', active: true, state: 'disabled' },
    { id: 'b', name: 'Beta', category: 'web', active: false, state: 'running' },
    { id: 'c', name: 'Chris', category: 'minecraft', active: true, state: 'starting' },
    { id: 'd', name: 'Delta', category: 'web', active: true, state: 'running' },
    { id: 'e', name: 'Charlie', category: 'minecraft', active: true, state: 'running' },
    { id: 'f', name: 'Beta', category: 'minecraft', active: true, state: 'unknown' },
  ];
  const order = () => [...services].reverse().sort(compareServices).map(s => s.id);
  assert.deepEqual(order(), ['e', 'd', 'b', 'f', 'c', 'a']);
  services[1].active = true;
  services[4].state = 'offline';
  assert.deepEqual(order(), ['b', 'd', 'f', 'e', 'c', 'a']);
});
