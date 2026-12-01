import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { request } from 'node:http';

// The HTTP/SSE bridge is intentionally bound to loopback and needs no npm packages.
test('local OBS bridge serves a transparent source and relays validated state', async t => {
  const previousPort = process.env.PORT;
  process.env.PORT = '0';
  const { server } = await import('../server.mjs');
  if (!server.listening) await once(server, 'listening');
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    if (previousPort === undefined) delete process.env.PORT;
    else process.env.PORT = previousPort;
  });
  const base = `http://127.0.0.1:${server.address().port}`;

  const page = await fetch(`${base}/perform.html`);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /avatar-stage/);

  const forbidden = await fetch(`${base}/api/state`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
  assert.equal(forbidden.status, 403);

  const crossOrigin = await fetch(`${base}/api/state`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Avatar-Lab-Client': 'studio', Origin: 'https://evil.example' }, body: '{}' });
  assert.equal(crossOrigin.status, 403);

  const accepted = await fetch(`${base}/api/state`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Avatar-Lab-Client': 'studio', Origin: base },
    body: JSON.stringify({ avatar: { name: 'Test', hairStyle: 'short' }, rig: { ParamAngleX: 999, ParamMouthOpenY: 0.7 } }),
  });
  assert.equal(accepted.status, 204);

  const snapshot = await (await fetch(`${base}/api/state`)).json();
  assert.equal(snapshot.avatar.name, 'Test');
  assert.equal(snapshot.rig.ParamAngleX, 30);
  assert.equal(snapshot.rig.ParamMouthOpenY, 0.7);

  const badPayload = await fetch(`${base}/api/state`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Avatar-Lab-Client': 'studio' },
    body: '{not-json',
  });
  assert.equal(badPayload.status, 400);

  const abort = new AbortController();
  const events = await fetch(`${base}/api/events`, { signal: abort.signal });
  assert.equal(events.status, 200);
  assert.match(events.headers.get('content-type'), /text\/event-stream/);
  const reader = events.body.getReader();
  const decoder = new TextDecoder();
  const initial = decoder.decode((await reader.read()).value);
  assert.match(initial, /"ParamMouthOpenY":0\.7/);

  const changed = await fetch(`${base}/api/state`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Avatar-Lab-Client': 'studio' },
    body: JSON.stringify({ rig: { ParamMouthOpenY: 0.2 } }),
  });
  assert.equal(changed.status, 204);
  const update = decoder.decode((await reader.read()).value);
  assert.match(update, /"ParamMouthOpenY":0\.2/);
  abort.abort();

  const forbiddenFile = await fetch(`${base}/.git/config`);
  assert.equal(forbiddenFile.status, 404);

  // A request target that URL parsing rejects must get a 400, not an unhandled exception.
  const malformed = await new Promise((resolve, reject) => {
    const req = request({ host: '127.0.0.1', port: server.address().port, path: '//', method: 'GET' }, res => { res.resume(); resolve(res.statusCode); });
    req.on('error', reject);
    req.end();
  });
  assert.ok([400, 404].includes(malformed));

  // Multibyte characters split across TCP chunks must still decode correctly.
  const body = Buffer.from(JSON.stringify({ avatar: { name: 'あいうえお' } }), 'utf8');
  const split = body.indexOf(Buffer.from('あ')) + 1; // inside the first character
  const streamed = await new Promise((resolve, reject) => {
    const req = request({
      host: '127.0.0.1', port: server.address().port, path: '/api/state', method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Avatar-Lab-Client': 'studio', 'Content-Length': body.length },
    }, res => { res.resume(); resolve(res.statusCode); });
    req.on('error', reject);
    req.write(body.subarray(0, split));
    setTimeout(() => req.end(body.subarray(split)), 30);
  });
  assert.equal(streamed, 204);
  assert.equal((await (await fetch(`${base}/api/state`)).json()).avatar.name, 'あいうえお');
});
