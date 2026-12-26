import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const script = readFileSync(new URL('../static/navigation.js', import.meta.url), 'utf8');

function page({ reduced = false, native = true, mounted = false } = {}) {
  const events = new Map();
  const frames = [];
  const effects = [];
  const animate = keyframes => {
    const effect = { keyframes, cancel() { this.cancelled = true; } };
    effects.push(effect);
    return effect;
  };
  const listen = (name, handler) => events.set(name, handler);
  const root = { dataset: mounted ? { chesTransition: 'mount' } : {}, animate };
  const main = { animate };
  const navigation = { addEventListener: listen };
  const window = native ? { onpagereveal: null, onpageswap: null, navigation } : {};
  runInNewContext(script, {
    window,
    document: { documentElement: root, body: main, readyState: 'interactive', querySelector: () => main },
    location: new URL('https://ches.dev/'),
    URL,
    matchMedia: () => ({ matches: reduced }),
    addEventListener: listen,
    requestAnimationFrame: handler => frames.push(handler),
  });
  return {
    navigation, root, effects,
    fire: (name, event = {}) => events.get(name)?.(event),
    flush: () => frames.splice(0).forEach(handler => handler()),
  };
}

test('Back restores reverse travel without a second entrance when pageshow arrives first', () => {
  const p = page();
  p.fire('pagereveal', { viewTransition: { ready: Promise.resolve() } });
  p.fire('pagehide');
  p.navigation.activation = { navigationType: 'traverse', from: { index: 3 }, entry: { index: 2 } };
  p.fire('pageshow', { persisted: true });
  p.fire('pagereveal', { viewTransition: { ready: Promise.resolve() } });
  p.flush();
  assert.equal(p.root.dataset.travel, 'back');
  assert.equal(p.effects.length, 0);
  p.fire('pagehide');
  p.navigation.activation = { navigationType: 'traverse', from: { index: 2 }, entry: { index: 3 } };
  p.fire('pagereveal');
  p.fire('pageshow', { persisted: true });
  p.flush();
  assert.equal(p.root.dataset.travel, 'forward');
  assert.equal(p.effects.length, 1);
});

test('a rejected incoming snapshot falls back once and a cancelled exit stays readable', async () => {
  const p = page();
  p.fire('pageswap', { viewTransition: { ready: Promise.reject(new Error('interrupted')) } });
  p.fire('pagereveal', { viewTransition: { ready: Promise.reject(new Error('skipped')) } });
  p.fire('pageshow');
  p.flush();
  await Promise.resolve();
  assert.equal(p.effects.length, 1);
  p.fire('navigate', { destination: { url: 'https://api.ches.dev/site-auth/login' } });
  assert.equal(p.effects.length, 2);
  p.fire('navigateerror');
  assert.equal(p.effects[1].cancelled, true);
});

test('late mounts, older browsers, reduced motion and browser gestures', () => {
  for (const options of [{ native: false }, { mounted: true }]) {
    const p = page(options);
    p.fire('pagereveal');
    p.fire('pageshow');
    p.flush();
    assert.equal(p.effects.length, 1);
  }
  for (const reduced of [true, false]) {
    const p = page({ reduced });
    p.fire('pagereveal', { hasUAVisualTransition: !reduced });
    p.fire('navigate', { hasUAVisualTransition: !reduced, destination: { url: 'https://images.ches.dev/admin' } });
    p.fire('pageshow');
    p.flush();
    assert.equal(p.effects.length, 0);
  }
});

test('no exit on local fragments, preempted navigations, external projects or downloads', () => {
  const p = page();
  for (const options of [
    { destination: { url: 'https://ches.dev/#work', sameDocument: true } },
    { destination: { url: 'https://github.com/' } },
    { destination: { url: 'https://api.ches.dev/site-auth/login' }, defaultPrevented: true },
    { destination: { url: 'https://images.ches.dev/file' }, downloadRequest: 'file' },
  ]) p.fire('navigate', options);
  assert.equal(p.effects.length, 0);
});
