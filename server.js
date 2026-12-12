'use strict';
/* ─────────────────────────────────────────────────────────────────────────
   Tática Society 3D — servidor local
   · serve o app (arquivos estáticos)
   · salas de colaboração em tempo real via SSE (sem dependências)
   Uso:  node server.js   →  http://localhost:8080
   ───────────────────────────────────────────────────────────────────────── */

const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { URL } = require('url');

const ROOT = __dirname;
const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.HOST || '0.0.0.0';
const MAX_BODY = 4 * 1024 * 1024;
const ROOM_TTL = 2 * 60 * 60 * 1000;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2'
};

/** @type {Map<string, {clients:Set<http.ServerResponse>, state:any, updatedAt:number}>} */
const rooms = new Map();

function getRoom(code) {
  let room = rooms.get(code);
  if (!room) {
    room = { clients: new Set(), state: null, updatedAt: Date.now() };
    rooms.set(code, room);
  }
  return room;
}

function sendEvent(res, event, data) {
  try {
    res.write('event: ' + event + '\n');
    res.write('data: ' + JSON.stringify(data) + '\n\n');
  } catch (_) { /* conexão fechada */ }
}

function broadcast(room, event, data, except) {
  for (const client of room.clients) {
    if (client === except) continue;
    sendEvent(client, event, data);
  }
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        reject(new Error('payload muito grande'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function json(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*'
  });
  res.end(body);
}

function serveStatic(pathname, req, res) {
  let rel = pathname.replace(/^\/+/, '');
  if (!rel) rel = 'index.html';
  const file = path.resolve(ROOT, rel);
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Acesso negado');
    return;
  }
  fs.stat(file, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Arquivo não encontrado');
      return;
    }
    const ext = path.extname(file).toLowerCase();
    const type = MIME[ext] || 'application/octet-stream';
    res.writeHead(200, {
      'Content-Type': type,
      'Content-Length': stat.size,
      'Cache-Control': ext === '.html' ? 'no-cache' : 'no-cache',
      'X-Content-Type-Options': 'nosniff'
    });
    if (req.method === 'HEAD') { res.end(); return; }
    const stream = fs.createReadStream(file);
    stream.on('error', () => { try { res.destroy(); } catch (_) { /* ignore */ } });
    stream.pipe(res);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', 'http://' + (req.headers.host || 'localhost'));
  let pathname;
  try { pathname = decodeURIComponent(url.pathname); }
  catch (_) { res.writeHead(400); res.end('Bad request'); return; }

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    res.end();
    return;
  }

  if (pathname === '/api/health') {
    json(res, 200, { ok: true, rooms: rooms.size });
    return;
  }

  const match = pathname.match(/^\/api\/room\/([A-Za-z0-9_-]{1,32})\/(stream|state)$/);
  if (match) {
    const code = match[1].toUpperCase();
    const action = match[2];

    if (action === 'stream' && req.method === 'GET') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        'Connection': 'keep-alive',
        'Access-Control-Allow-Origin': '*',
        'X-Accel-Buffering': 'no'
      });
      try { res.write('retry: 2500\n\n'); } catch (_) { return; }

      const room = getRoom(code);
      room.clients.add(res);
      room.updatedAt = Date.now();

      sendEvent(res, 'welcome', {
        hasState: !!room.state,
        count: room.clients.size,
        room: code
      });
      if (room.state) sendEvent(res, 'state', { client: 'server', board: room.state });
      broadcast(room, 'presence', { count: room.clients.size });

      const heartbeat = setInterval(() => {
        try { res.write(': ping\n\n'); }
        catch (_) { /* ignore */ }
      }, 25000);

      const cleanup = () => {
        clearInterval(heartbeat);
        if (room.clients.delete(res)) {
          room.updatedAt = Date.now();
          broadcast(room, 'presence', { count: room.clients.size });
        }
      };
      req.on('close', cleanup);
      req.on('error', cleanup);
      return;
    }

    if (action === 'state' && req.method === 'POST') {
      try {
        const raw = await readBody(req);
        let data;
        try { data = JSON.parse(raw || '{}'); }
        catch (_) { json(res, 400, { error: 'JSON inválido' }); return; }
        if (!data || typeof data.board !== 'object' || data.board === null) {
          json(res, 400, { error: 'Campo board ausente' });
          return;
        }
        const room = getRoom(code);
        room.state = data.board;
        room.updatedAt = Date.now();
        broadcast(room, 'state', {
          client: String(data.client || 'anon').slice(0, 40),
          board: room.state
        });
        json(res, 200, { ok: true, clients: room.clients.size });
      } catch (err) {
        json(res, 413, { error: String(err.message || err) });
      }
      return;
    }

    json(res, 405, { error: 'Método não permitido' });
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    json(res, 405, { error: 'Método não permitido' });
    return;
  }

  serveStatic(pathname, req, res);
});

setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms) {
    if (room.clients.size === 0 && now - room.updatedAt > ROOM_TTL) {
      rooms.delete(code);
    }
  }
}, 10 * 60 * 1000).unref();

server.listen(PORT, HOST, () => {
  console.log('');
  console.log('  ⚽  Tática Society 3D');
  console.log('  ─────────────────────────────────────────');
  console.log('  Local:   http://localhost:' + PORT);
  const ifaces = os.networkInterfaces();
  Object.keys(ifaces).forEach((name) => {
    for (const net of ifaces[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        console.log('  Celular: http://' + net.address + ':' + PORT + '  (' + name + ')');
      }
    }
  });
  console.log('  ─────────────────────────────────────────');
  console.log('  Colaboração ao vivo ativa nas salas /api/room');
  console.log('  Pressione Ctrl+C para encerrar.');
  console.log('');
});
