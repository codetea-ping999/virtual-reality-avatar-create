import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, sep, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_AVATAR, normalizeAvatar } from './src/avatar.js';
import { DEFAULT_RIG, normalizeRig } from './src/rig.js';

const root = resolve(fileURLToPath(new URL('.', import.meta.url)));
const port = process.env.PORT === undefined ? 4173 : Number(process.env.PORT);
const host = process.env.HOST || '127.0.0.1';
let liveState = { avatar: { ...DEFAULT_AVATAR }, rig: { ...DEFAULT_RIG } };
const subscribers = new Set();
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
};

function sendEvent(res) {
  if (res.destroyed) return false;
  const written = res.write(`data: ${JSON.stringify(liveState)}\n\n`);
  if (!written && res.writableLength > 64 * 1024) res.destroy();
  return written;
}

function localOrigin(origin) {
  if (!origin) return true; // Non-browser local tools may omit Origin.
  try {
    const url = new URL(origin);
    return url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname) && url.port === String(server.address()?.port ?? port);
  } catch { return false; }
}

async function receiveState(req, res) {
  if (!localOrigin(req.headers.origin) || req.headers['x-avatar-lab-client'] !== 'studio') {
    res.writeHead(403).end('Forbidden');
    return;
  }
  if (!String(req.headers['content-type'] || '').startsWith('application/json')) {
    res.writeHead(415).end('JSON required');
    return;
  }
  try {
    // Collect raw bytes and decode once: decoding chunk by chunk corrupts multibyte characters split across chunks.
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 16 * 1024) {
        res.writeHead(413).end('Request too large');
        return;
      }
      chunks.push(chunk);
    }
    const candidate = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate) || (!candidate.avatar && !candidate.rig)) {
      res.writeHead(400).end('Expected avatar and/or rig');
      return;
    }
    if (candidate.avatar) liveState.avatar = normalizeAvatar(candidate.avatar);
    if (candidate.rig) liveState.rig = normalizeRig(candidate.rig);
    for (const client of subscribers) sendEvent(client);
    res.writeHead(204).end();
  } catch {
    if (!res.headersSent) res.writeHead(400).end('Invalid JSON');
  }
}

export const server = createServer(async (req, res) => {
  let route;
  try {
    route = new URL(req.url, 'http://localhost').pathname;
  } catch {
    res.writeHead(400).end('Bad request');
    return;
  }
  if (route === '/api/state' && req.method === 'POST') return receiveState(req, res);
  if (route === '/api/state' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    return res.end(JSON.stringify(liveState));
  }
  if (route === '/api/events' && req.method === 'GET') {
    if (subscribers.size >= 16) return res.writeHead(503).end('Too many viewers');
    res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Content-Type-Options': 'nosniff', 'X-Accel-Buffering': 'no' });
    res.write(': connected\n\n');
    subscribers.add(res);
    sendEvent(res);
    const heartbeat = setInterval(() => { if (!res.destroyed) res.write(': heartbeat\n\n'); }, 15000);
    req.on('close', () => { clearInterval(heartbeat); subscribers.delete(res); });
    return;
  }
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(405, { Allow: 'GET, HEAD, POST' }).end();
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch {
    res.writeHead(400).end('Bad request');
    return;
  }

  const path = resolve(root, `.${pathname === '/' ? '/index.html' : pathname}`);
  if (!path.startsWith(root + sep) || !types[extname(path)]) {
    res.writeHead(404).end('Not found');
    return;
  }

  try {
    const data = await readFile(path);
    res.writeHead(200, {
      'Content-Type': types[extname(path)],
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(req.method === 'HEAD' ? undefined : data);
  } catch {
    res.writeHead(404).end('Not found');
  }
});

server.listen(port, host, () => console.log(`Avatar Studio: http://${host}:${server.address().port}`));
