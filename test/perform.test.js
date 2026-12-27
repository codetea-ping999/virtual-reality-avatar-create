import test from 'node:test';
import assert from 'node:assert/strict';


test('a slow initial /api/state response does not replace a newer live event', async () => {
  const stage = { innerHTML: '', querySelector: () => null };
  const listeners = {};
  let resolveState;
  class FakeEventSource {
    constructor() { this.addEventListener = (type, handler) => { listeners[type] = handler; }; this.close = () => {}; }
  }
  const saved = {};
  const set = (name, value) => { saved[name] = Object.getOwnPropertyDescriptor(globalThis, name); Object.defineProperty(globalThis, name, { value, configurable: true, writable: true }); };
  set('document', { getElementById: id => (id === 'avatar-stage' ? stage : { hidden: false, textContent: '' }) });
  set('location', new URL('http://localhost/perform.html'));
  set('window', { addEventListener() {}, matchMedia: () => ({ matches: true }) });
  set('EventSource', FakeEventSource);
  set('requestAnimationFrame', () => 0);
  set('cancelAnimationFrame', () => {});
  set('fetch', () => new Promise(resolve => { resolveState = () => resolve({ ok: true, json: async () => ({ avatar: { name: 'OLD', hairStyle: 'bob' }, rig: {} }) }); }));
  try {
    const rendered = [];
    const original = Object.getOwnPropertyDescriptor(stage, 'innerHTML');
    Object.defineProperty(stage, 'innerHTML', { get: () => original.value, set: value => { original.value = value; rendered.push(value); }, configurable: true });
    await import('../src/perform.js');
    const first = rendered.length;
    listeners.message({ data: JSON.stringify({ avatar: { hairStyle: 'short', name: 'LIVE' }, rig: {} }) });
    const afterLive = rendered.length;
    assert.ok(afterLive > first, 'the live event was rendered');
    const liveHtml = stage.innerHTML;
    resolveState();
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(stage.innerHTML, liveHtml, 'the late snapshot must not overwrite the live state');
    assert.equal(rendered.length, afterLive);
  } finally {
    for (const [name, descriptor] of Object.entries(saved)) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor); else delete globalThis[name];
    }
  }
});
