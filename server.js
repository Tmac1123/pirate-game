'use strict';
/*
 * Marrowtide party server.
 *
 * A small relay. It keeps rooms of captains, tells everyone who is in the room, and forwards messages between them.
 * A party is up to three captains. They gather in a lobby on a quiet island, the host presses Start, everyone votes, and the
 * winning mode is played. Two modes:
 *   crew  all three sail ONE ship together. The first captain in the room is the host: their game runs the ship
 *         and the enemy waves, and sends a snapshot of the world ten times a second. The others see it, walk the deck,
 *         steer and man cannons by sending small input messages that the host applies.
 *   duel  each captain on their own ship, free-for-all. Every game checks hits against its own ship only.
 * The server trusts none of this for anything that matters (no shared saves, loot or scores are stored here),
 * drops anything malformed or oversized, and rate-limits each connection.
 *
 * Feedback sent from the game is appended to feedback.log next to this file.
 *
 * Run:  npm install && npm start      (PORT defaults to 8080)
 * Host: any Node host that supports WebSockets (Render, Fly.io, Railway, a small VPS). Put it behind
 *       https/wss so a game served over https can reach it.
 */
const { WebSocketServer } = require('ws');
const fs = require('fs'), path = require('path');
const PORT = +process.env.PORT || 8080, MAX_BYTES = 24576, PER_SEC = 90;
const CAP = 3, VOTE_MS = 15000;
const rooms = new Map();                    // code -> { mode, host, started, voting, votes, timer, peers: Map(id -> peer) }
let nextId = 1;
/* message types that are passed straight on to the rest of the room, and who may send them */
const RELAY = { s: 'any', fire: 'any', look: 'any', man: 'any', cp: 'any', in: 'any', gf: 'any', hf: 'any', kill: 'any', hit: 'any', seat: 'any',
                lp: 'any', w: 'host', bf: 'host', fx: 'host', ev: 'host', over: 'host' };

/* The same server also hands out the game itself from ./public, so one address is both the game and its party server.
   party.json tells the game it can use this host for parties. */
const http = require('http');
const PUBLIC = path.join(__dirname, 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.woff2': 'font/woff2' };
const web = http.createServer((req, res) => {
  let p;
  try { p = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch (e) { res.writeHead(400); return res.end(); }
  if (p === '/party.json') { res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' }); return res.end('{"party":true}'); }
  if (p === '/healthz') { res.writeHead(200); return res.end('ok'); }
  if (p.endsWith('/')) p += 'index.html';
  const file = path.normalize(path.join(PUBLIC, p));
  if (!file.startsWith(PUBLIC + path.sep)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, { 'content-type': 'text/plain' }); return res.end('Not found'); }
    const ext = path.extname(file).toLowerCase();
    res.writeHead(200, { 'content-type': TYPES[ext] || 'application/octet-stream', 'cache-control': ext === '.html' ? 'no-cache' : 'public, max-age=300' });
    res.end(data);
  });
});
web.listen(PORT);
const wss = new WebSocketServer({ server: web, maxPayload: MAX_BYTES });
/* drop connections that have silently died (closed laptops, lost wifi) so rooms do not keep ghosts */
setInterval(() => { for (const ws of wss.clients) { if (ws.alive === false) { ws.terminate(); continue; } ws.alive = false; try { ws.ping(); } catch (e) {} } }, 25000);
const send = (ws, o) => { if (ws.readyState === 1) ws.send(JSON.stringify(o)); };
const cleanName = s => String(s || 'Captain').replace(/[^\p{L}\p{N} _'-]/gu, '').trim().slice(0, 16) || 'Captain';
const cleanCode = s => String(s || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5);
const roster = room => [...room.peers.values()].map(p => ({ id: p.id, name: p.name, look: p.look }));
const others = (room, id, o) => { for (const p of room.peers.values()) if (p.id !== id) send(p.ws, o); };
const all = (room, o) => { for (const p of room.peers.values()) send(p.ws, o); };

function resolve(room) {                     // count the votes, break a tie at random, and set sail
  if (!room.voting) return;
  clearTimeout(room.timer); room.voting = false;
  let c = 0, d = 0; for (const v of Object.values(room.votes)) v === 'crew' ? c++ : d++;
  room.mode = c > d ? 'crew' : d > c ? 'duel' : (Math.random() < .5 ? 'crew' : 'duel');
  room.started = true;
  const slots = {}; let i = 0; for (const p of room.peers.values()) slots[p.id] = i++;
  all(room, { t: 'start', mode: room.mode, host: room.host, slots });
}

wss.on('connection', ws => {
  ws.alive = true; ws.on('pong', () => { ws.alive = true; });
  const me = { id: nextId++, ws, room: null, code: null, name: 'Captain', look: null, last: 0, bucket: PER_SEC, refill: Date.now() };
  ws.on('message', raw => {
    const now = Date.now();
    me.bucket = Math.min(PER_SEC, me.bucket + (now - me.refill) / 1000 * PER_SEC); me.refill = now;
    if (me.bucket < 1) return; me.bucket--;
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m.t !== 'string') return;
    if (m.t === 'join') {
      if (me.room) return;
      const code = cleanCode(m.room);
      if (code.length !== 5) return send(ws, { t: 'error', code: 'bad', msg: 'Party codes are five letters.' });
      let room = rooms.get(code);
      if (m.create) {
        if (room) return send(ws, { t: 'error', code: 'taken', msg: 'That code is already in use.' });
        room = { mode: null, host: me.id, started: false, voting: false, votes: {}, timer: null, peers: new Map() }; rooms.set(code, room);
      } else if (!room) return send(ws, { t: 'error', code: 'none', msg: 'No party with that code. Check the letters and try again.' });
      if (room.started || room.voting) return send(ws, { t: 'error', code: 'started', msg: 'That party has already set sail.' });
      if (room.peers.size >= CAP) return send(ws, { t: 'error', code: 'full', msg: 'That party is full.' });
      me.name = cleanName(m.name); me.code = code; me.room = room; me.look = typeof m.look === 'object' ? m.look : null;
      room.peers.set(me.id, me);
      send(ws, { t: 'welcome', id: me.id, room: code, peers: roster(room), max: CAP, mode: room.mode, host: room.host });
      others(room, me.id, { t: 'joined', id: me.id, name: me.name, look: me.look });
      return;
    }
    if (!me.room) return;
    const room = me.room;
    if (m.t === 'go') {                      // the host starts the vote (needs at least two captains)
      if (me.id !== room.host || room.started || room.voting || room.peers.size < 2) return;
      room.voting = true; room.votes = {};
      room.timer = setTimeout(() => resolve(room), VOTE_MS);
      all(room, { t: 'go', ms: VOTE_MS }); return;
    }
    if (m.t === 'vote') {
      if (!room.voting || (m.v !== 'crew' && m.v !== 'duel')) return;
      room.votes[me.id] = m.v; all(room, { t: 'votes', votes: room.votes });
      if (Object.keys(room.votes).length >= room.peers.size) resolve(room);
      return;
    }
    if (m.t === 'end') {                     // back to the lobby, from anyone once a voyage is over
      if (!room.started) return;
      room.started = false; room.mode = null; all(room, { t: 'lobby' }); return;
    }
    if (m.t === 'fb') {                      // feedback from the game
      const line = new Date().toISOString() + ' ' + me.name + ' ' + String(m.text || '').replace(/\s+/g, ' ').slice(0, 1500) + '\n';
      fs.appendFile(path.join(__dirname, 'feedback.log'), line, () => {}); return;
    }
    if (m.t === 'ping') return send(ws, { t: 'pong', at: m.at });
    const who = RELAY[m.t];
    if (!who || (who === 'host' && me.id !== room.host)) return;
    if (m.t === 's') { if (now - me.last < 40) return; me.last = now; }
    m.id = me.id;
    others(room, me.id, m);
  });
  ws.on('close', () => {
    if (!me.room) return;
    const room = me.room;
    room.peers.delete(me.id); delete room.votes[me.id];
    others(room, me.id, { t: 'left', id: me.id });
    if (!room.peers.size) { clearTimeout(room.timer); rooms.delete(me.code); return; }
    if (room.host === me.id) { room.host = room.peers.keys().next().value; all(room, { t: 'host', host: room.host }); }
    if (room.voting) {
      if (room.peers.size < 2) { clearTimeout(room.timer); room.voting = false; all(room, { t: 'lobby', why: 'Not enough captains to start.' }); }
      else if (Object.keys(room.votes).length >= room.peers.size) resolve(room);
      else all(room, { t: 'votes', votes: room.votes });
    } else if (room.started) { room.started = false; room.mode = null; all(room, { t: 'lobby', why: 'A captain left the voyage.' }); }
  });
  ws.on('error', () => {});
});
console.log('Marrowtide party server listening on :' + PORT);
