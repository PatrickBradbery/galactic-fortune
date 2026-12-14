'use strict';
// Galactic Fortune server: static files + JSON API + Server-Sent Events. No dependencies.
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const E = require('./engine');
const VERSION = require('./package.json').version;
const PORT = process.env.PORT || 3000;
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, 'data', 'games.json');
const PUBLIC = path.join(__dirname, 'public');
const games = new Map();      // pin -> game
const clients = new Map();    // pin -> Set of {res, role, pid, cursor}
const timers = new Map();     // pin:stepId -> timeout

// ---------- persistence ----------
function load(){
  try {
    const raw = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    for (const g of raw) { for (const p of Object.values(g.players)) { p.conn = 0; p.connected = false; } games.set(g.pin, g); }
    console.log('Loaded', games.size, 'saved game(s).');
  } catch (e) { /* first run */ }
}
let saveTimer = null;
function save(){
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    try { fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true }); fs.writeFileSync(DATA_FILE + '.tmp', JSON.stringify([...games.values()])); fs.renameSync(DATA_FILE + '.tmp', DATA_FILE); }
    catch (e) { console.error('save failed', e.message); }
  }, 800);
}

// ---------- realtime ----------
function viewFor(g, c){
  if (g.ended) return { role: c.role, ended: true };
  if (c.role === 'teacher') return E.teacherView(g);
  const p = g.players[c.pid];
  if (!p) return { role: 'student', removed: true };
  return E.studentView(g, p);
}
function sendTo(g, c){
  const v = viewFor(g, c); v.ver = VERSION;
  if (v.ended || (v.role === 'student' && v.removed)) { c.res.write('data: ' + JSON.stringify(v) + '\n\n'); return; }
  if (c.epoch !== g.histEpoch) { c.epoch = g.histEpoch; c.cursor = 0; v.histReset = true; }
  let fresh = [];
  if (g.settings.showHistory) { fresh = g.hist.filter(h => h.id > c.cursor); if (fresh.length) c.cursor = fresh[fresh.length - 1].id; }
  else v.histReset = true;   // history is hidden: students never receive it, and any copy they hold is dropped
  v.histNew = fresh; v.sentAt = Date.now();
  // Animations are delivered separately from the history, so they still play when the history is hidden.
  v.fxNew = g.hist.filter(h => h.f && h.id > c.fxCursor).map(h => ({ id: h.id, f: h.f })); c.fxCursor = g.seq;
  c.res.write('data: ' + JSON.stringify(v) + '\n\n');
}
function broadcast(g){
  const set = clients.get(g.pin); if (!set) return;
  for (const c of set) { try { sendTo(g, c); } catch (e) { set.delete(c); } }
}
function scheduleTimers(g){
  const st = g.step;
  if (!st || st.kind !== 'defence' || !st.deadline || g.paused) return;
  const k = g.pin + ':' + st.id;
  if (timers.has(k)) return;
  const id = st.id;
  timers.set(k, setTimeout(() => {
    timers.delete(k);
    const gg = games.get(g.pin);
    if (gg && gg.step && gg.step.id === id) { E.defenceTimeout(gg, id); after(gg); }
  }, Math.max(0, st.deadline - Date.now()) + 250));
}
function after(g){ g.updated = Date.now(); scheduleTimers(g); broadcast(g); save(); }

// ---------- http helpers ----------
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };
function json(res, code, obj){ const b = JSON.stringify(obj); res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(b); }
function body(req){
  return new Promise(resolve => {
    let s = ''; req.on('data', d => { s += d; if (s.length > 200000) { req.destroy(); resolve({}); } });
    req.on('end', () => { try { resolve(JSON.parse(s || '{}')); } catch (e) { resolve({}); } });
  });
}
function newPin(){ for (let i = 0; i < 50; i++) { const p = String(crypto.randomInt(100000, 1000000)); if (!games.has(p)) return p; } return null; }
const safeEq = (a, b) => typeof a === 'string' && typeof b === 'string' && a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
const T = (g, b) => g && safeEq(b.token, g.teacherToken);
function S(g, b){ const p = g && g.players[b.pid]; return p && safeEq(b.ptoken, p.token) ? p : null; }
const reply = (res, g, r) => { if (r && r.error) return json(res, 400, r); if (g) after(g); json(res, 200, r || { ok: true }); };

async function api(req, res, url){
  const route = url.pathname;
  if (req.method === 'GET' && route === '/api/info') {
    const g = games.get(url.searchParams.get('pin') || '');
    if (!g || g.ended) return json(res, 404, { error: 'No game with that PIN. Check with your teacher.' });
    return json(res, 200, { ok: true, mode: g.mode, phase: g.phase,
      names: g.mode === 'list' ? g.roster.map(n => ({ name: n, taken: Object.values(g.players).some(p => p.name === n) })) : [] });
  }
  if (req.method === 'GET' && route === '/api/events') {
    const q = url.searchParams, g = games.get(q.get('pin') || '');
    const role = q.get('role');
    let c = null;
    if (g && role === 'teacher' && T(g, { token: q.get('token') })) c = { role: 'teacher' };
    else if (g && role === 'student') { const p = S(g, { pid: q.get('pid'), ptoken: q.get('ptoken') }); if (p) c = { role: 'student', pid: p.id }; }
    if (!c) { res.writeHead(401); return res.end(); }
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
    res.write('retry: 2000\n\n');
    c.res = res; c.cursor = 0; c.epoch = g.histEpoch; c.fxCursor = g.seq;
    if (!clients.has(g.pin)) clients.set(g.pin, new Set());
    clients.get(g.pin).add(c);
    const p = c.pid && g.players[c.pid];
    if (p) { p.conn++; p.connected = true; p.lastSeen = Date.now(); }
    sendTo(g, c);
    if (p) broadcast(g); // teacher sees connection change
    req.on('close', () => {
      clients.get(g.pin) && clients.get(g.pin).delete(c);
      if (p) { p.conn = Math.max(0, p.conn - 1); p.connected = p.conn > 0; setTimeout(() => games.get(g.pin) && broadcast(g), 300); }
    });
    return;
  }
  if (req.method !== 'POST') return json(res, 404, { error: 'Not found' });
  const b = await body(req);

  if (route === '/api/create') {
    const pin = newPin(); if (!pin) return json(res, 503, { error: 'Try again.' });
    const g = E.createGame(pin, b); games.set(pin, g); after(g);
    return json(res, 200, { ok: true, pin, token: g.teacherToken });
  }
  const g = games.get(String(b.pin || ''));
  if (!g) return json(res, 404, { error: 'No game with that PIN.' });

  if (g.ended) return json(res, 404, { error: 'That game has finished.' });
  if (route === '/api/join') { const r = E.joinPlayer(g, b.name); return reply(res, r.ok ? g : null, r); }
  if (route.startsWith('/api/s/') || route === '/api/board' || route === '/api/board/random') {
    const p = S(g, b); if (!p) return json(res, 401, { error: 'Please rejoin.' });
    if (route === '/api/board') return reply(res, g, E.setBoard(g, p, b.cells));
    if (route === '/api/board/random') return reply(res, g, E.randomBoard(g, p, b.mode));
    if (route === '/api/s/defend') return reply(res, g, E.defend(g, p.id, b.choice));
    if (route === '/api/s/calc') return reply(res, g, E.calcAnswer(g, p, b.value));
    if (route === '/api/s/dismiss') return reply(res, g, E.calcDismiss(g, p));
    if (route === '/api/s/ping') { p.lastSeen = Date.now(); if (!p.connected && p.conn > 0) p.connected = true; return json(res, 200, { ok: true, t: Date.now() }); }
    return json(res, 404, { error: 'Not found' });
  }
  if (route.startsWith('/api/t/')) {
    if (!T(g, b)) return json(res, 401, { error: 'Teacher access only.' });
    switch (route) {
      case '/api/t/start': return reply(res, g, E.startGame(g));
      case '/api/t/remove': return reply(res, g, E.removePlayer(g, b.pid));
      case '/api/t/pick': return reply(res, g, E.pickCoordinate(g, Number(b.idx)));
      case '/api/t/target': return reply(res, g, E.chooseTarget(g, b.pid));
      case '/api/t/proceed': return reply(res, g, E.forceProceed(g));
      case '/api/t/end': return reply(res, g, E.endGame(g, b.choice));
      case '/api/t/awards': return reply(res, g, E.computeAwards(g));
      case '/api/t/ping': return json(res, 200, { ok: true });
      case '/api/t/undo': return reply(res, g, E.undo(g));
      case '/api/t/randompick': return reply(res, g, E.randomPick(g));
      case '/api/t/randomtarget': return reply(res, g, E.randomTarget(g));
      case '/api/t/settings': return reply(res, g, E.updateSettings(g, b.patch));
      case '/api/t/skipcalc': return reply(res, g, E.skipCalcs(g));
      case '/api/t/finish':
        g.ended = true;
        setTimeout(() => { const set = clients.get(g.pin); if (set) for (const c of set) { try { c.res.end(); } catch (e) {} } clients.delete(g.pin); games.delete(g.pin); save(); }, 4000);
        return reply(res, g, { ok: true });
      case '/api/t/pause': g.paused = true; return reply(res, g, { ok: true });
      case '/api/t/resume':
        g.paused = false;
        if (g.step && g.step.kind === 'defence' && g.settings.timer) g.step.deadline = Date.now() + g.settings.timer * 1000;
        return reply(res, g, { ok: true });
    }
  }
  return json(res, 404, { error: 'Not found' });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    if (url.pathname === '/healthz') { res.writeHead(200); return res.end('ok'); }
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);
    let f = url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname);
    const full = path.normalize(path.join(PUBLIC, f));
    if (!full.startsWith(PUBLIC)) { res.writeHead(403); return res.end(); }
    fs.readFile(full, (e, d) => {
      if (e) { res.writeHead(404); return res.end('Not found'); }
      if (path.extname(full) === '.html') d = Buffer.from(d.toString().replace(/__VER__/g, VERSION));
      res.writeHead(200, { 'Content-Type': MIME[path.extname(full)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
      res.end(d);
    });
  } catch (e) { console.error(e); if (!res.headersSent) json(res, 500, { error: 'Server error' }); }
});

setInterval(() => { for (const set of clients.values()) for (const c of set) try { c.res.write(': ping\n\ndata: {\"hb\":1,\"ver\":\"' + VERSION + '\"}\n\n'); } catch (e) {} }, 12000);
// Students who have gone quiet (frozen page, dropped Wi-Fi) show as offline so their name can be re-claimed quickly.
const lastOnline = new Map();
setInterval(() => { for (const g of games.values()) { const key = Object.values(g.players).map(p => E.isOnline(p) ? 1 : 0).join(''); if (lastOnline.get(g.pin) !== key) { lastOnline.set(g.pin, key); broadcast(g); } } }, 5000);
setInterval(() => { const cut = Date.now() - 48 * 3600 * 1000; for (const [pin, g] of games) if (g.updated < cut) { games.delete(pin); clients.delete(pin); } save(); }, 3600 * 1000);

load();
for (const g of games.values()) scheduleTimers(g);
server.listen(PORT, () => console.log('Galactic Fortune running on port ' + PORT));
process.on('SIGTERM', () => { try { fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true }); fs.writeFileSync(DATA_FILE, JSON.stringify([...games.values()])); } catch (e) {} process.exit(0); });
