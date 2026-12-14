(function () {
'use strict';
// ---------- helpers ----------
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => Number(n).toLocaleString('en-AU');
const LABEL = (i, z) => 'ABCDEFG'[i % (z || 7)] + (Math.floor(i / (z || 7)) + 1);
const key = s => String(s).toLowerCase().replace(/\s+/g, ' ').replace(/\.$/, '').trim();
const TAG = 'COLLECT · PROTECT · OUTSMART';
const NAME = { c5000: 'Credits · 5,000 CC', c3000: 'Credits · 3,000 CC', c1000: 'Credits · 1,000 CC', c200: 'Credits · 200 CC', s1: 'Starship Heist', s2: 'Nova Blast', s3: 'Supply Drop', s4: 'Quantum Swap', s5: 'Navigation Override', s6: 'Energy Shield', s7: 'Reflector', s8: 'Meteor Strike', s9: 'Hyperdrive Boost', s10: 'Galactic Vault', s11: 'Black Hole' };
const DESC = { c5000: 'Collect 5,000 CC and add it to your current credits.', c3000: 'Collect 3,000 CC and add it to your current credits.', c1000: 'Collect 1,000 CC and add it to your current credits.', c200: 'Collect 200 CC and add it to your current credits.',
  s1: 'Steal all of another player’s current credits. Banked credits are safe.', s2: 'Another player loses all current credits and enters Stasis for 3 selections (once per player).', s3: 'Gift 1,000 CC to another player. It costs you nothing.',
  s4: 'Swap current credits with another player. Banked credits are unaffected.', s5: 'Join the queue to choose the next coordinate.', s6: 'Blocks one incoming attack. Single use, and kept private.',
  s7: 'Bounces one incoming attack back at the attacker. Single use, private. Not usable against Quantum Swap.', s8: 'Your current credits drop to zero. Banked credits are safe.',
  s9: 'Doubles your current credits automatically.', s10: 'Banks all your current credits, safe from attacks.', s11: 'Collect 100 CC from every player who has at least 100 CC.' };
const DEFQ = { c5000: 1, c3000: 2, c1000: 10, c200: 25, s1: 1, s2: 1, s3: 1, s4: 1, s5: 1, s6: 1, s7: 1, s8: 1, s9: 1, s10: 1, s11: 1 };
const TYPES = Object.keys(DEFQ);
const PRESETS = { 7: DEFQ,
  6: { c5000: 1, c3000: 1, c1000: 8, c200: 16, s1: 1, s2: 1, s3: 1, s4: 1, s5: 1, s6: 1, s7: 1, s8: 0, s9: 1, s10: 1, s11: 1 },
  5: { c5000: 1, c3000: 1, c1000: 6, c200: 8, s1: 1, s2: 1, s3: 1, s4: 1, s5: 1, s6: 0, s7: 1, s8: 0, s9: 1, s10: 1, s11: 1 },
  4: { c5000: 2, c3000: 2, c1000: 3, c200: 4, s1: 1, s2: 1, s3: 0, s4: 0, s5: 0, s6: 0, s7: 0, s8: 0, s9: 1, s10: 1, s11: 1 } };
const STASIS = { 7: 3, 6: 3, 5: 2, 4: 1 };
const PICK_TIMERS = [0, 10, 15, 20, 30, 45, 60];
const AW = { thief: 'Master Thief · most credits stolen', wanted: 'Most Wanted · most times targeted', comeback: 'Comeback Champion · biggest recovery after hitting zero', roller: 'High Roller · highest credits in hand at once', spender: 'Big Spender · most credits lost', finder: 'Fortune Finder · most collected from squares', double: 'Double Trouble · biggest Hyperdrive gain', survivor: 'Black Hole Survivor · most kept after Black Holes' };

const EMB = (w) => `<svg width="${w}" height="${Math.round(w * .6)}" viewBox="0 0 200 120" role="img" aria-label="Galactic Fortune"><defs><radialGradient id="eg" cx="35%" cy="30%"><stop offset="0" stop-color="#fff6c4"/><stop offset=".5" stop-color="#ffc83d"/><stop offset="1" stop-color="#a86a00"/></radialGradient><linearGradient id="er" x1="0" x2="1"><stop offset="0" stop-color="#38e1ff"/><stop offset="1" stop-color="#8b5cff"/></linearGradient></defs><g transform="rotate(-20 100 60)" fill="none" stroke="url(#er)" stroke-width="3.5"><path d="M28 60A72 19 0 0 1 172 60" opacity=".55"/></g><circle cx="100" cy="60" r="40" fill="url(#eg)"/><circle cx="100" cy="60" r="32" fill="none" stroke="#a86a00" stroke-width="2" opacity=".7"/><path d="M100 34 105 55 126 60 105 65 100 86 95 65 74 60 95 55Z" fill="#fff8d6"/><g transform="rotate(-20 100 60)" fill="none" stroke="url(#er)" stroke-width="3.5"><path d="M28 60A72 19 0 0 0 172 60"/><circle cx="172" cy="60" r="5.5" fill="#8b5cff" stroke="none"/></g><circle cx="24" cy="18" r="1.6" fill="#fff"/><circle cx="178" cy="22" r="1.2" fill="#9cf"/></svg>`;
const STACK = `<svg width="54" height="50" viewBox="0 0 54 50" aria-hidden="true"><defs><linearGradient id="gc" x1="0" x2="1"><stop offset="0" stop-color="#a86a00"/><stop offset=".5" stop-color="#ffe28a"/><stop offset="1" stop-color="#c88a10"/></linearGradient></defs><g fill="url(#gc)" stroke="#6b4300"><path d="M6 34v6c0 4 9 7 21 7s21-3 21-7v-6z"/><ellipse cx="27" cy="34" rx="21" ry="7"/><path d="M10 22v6c0 4 8 6 17 6s17-2 17-6v-6z"/><ellipse cx="27" cy="22" rx="17" ry="6"/><ellipse cx="27" cy="10" rx="13" ry="5"/></g></svg>`;
function tile(t) {
  if (t[0] === 'c') { const v = +t.slice(1); return `<span class="coin ic">${v >= 1000 ? v / 1000 + 'K' : v}</span>`; }
  const c = window.GF_COL[t];
  return `<svg class="ic" viewBox="0 0 64 64" role="img" aria-label="${esc(NAME[t])}"><defs><linearGradient id="g${t}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></linearGradient></defs><circle cx="32" cy="32" r="29" fill="url(#g${t})" opacity=".22"/><g fill="none" stroke="url(#g${t})" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">${window.GF_ART[t]}</g></svg>`;
}
function tipP(t, idx) { const col = idx % 3, row = Math.floor(idx / 3); return `<span class="tip ${col === 0 ? 'tl' : col === 2 ? 'tr' : ''} ${row < 2 ? 'tb' : 'tu'}"><b>${esc(NAME[t])}</b>${esc(DESC[t])}</span>`; }
function tip(t, i, z) { z = z || 7; const col = i % z, row = Math.floor(i / z); return `<span class="tip ${col < 2 ? 'tl' : col > z - 3 ? 'tr' : ''} ${row < Math.ceil(z / 2) ? 'tb' : 'tu'}"><b>${esc(NAME[t])}</b>${esc(DESC[t])}</span>`; }

// ---------- state ----------
const S = { apage: 'main', fxLocal: localStorage.getItem('gf_fx') !== '0', fxLast: null, awardsFx: false, ses: null, screen: 'landing', view: null, hist: [], histIds: new Set(), conn: true, msg: '', toast: '', flash: '',
  join: { step: 'pin', pin: '', typed: '', err: '', info: null }, setup: null, board: null, pending: 0, sel: null, drag: null,
  confirm: null, endAsk: false, histLimit: 200, skew: 0, seenStart: false, inputs: {}, awardPick: [], lastDef: null, lastActor: null, lastStep: null };
let es = null;
const $app = document.getElementById('app');
function saveSes() { if (S.ses) localStorage.setItem('gf1', JSON.stringify(S.ses)); else localStorage.removeItem('gf1'); }
function resetSetup() { S.setup = { step: 'choose', mode: null, text: '', size: 7, timer: 10, pickTimer: 0, showHistory: true, lateJoin: true, sound: true, effects: true, maths: true, hints: true, att: 2, qty: Object.assign({}, DEFQ), busy: false, err: '' }; }
resetSetup();

async function post(path, body) {
  try {
    const r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({ error: 'Server error' }));
    if (r.status === 401 && path.startsWith('/api/s') ) { /* session invalid */ }
    return j;
  } catch (e) { return { error: 'No connection. Check your internet and try again.' }; }
}
const tp = (path, extra) => post(path, Object.assign({ pin: S.ses.pin, token: S.ses.token }, extra));
const sp = (path, extra) => post(path, Object.assign({ pin: S.ses.pin, pid: S.ses.pid, ptoken: S.ses.ptoken }, extra));
function toast(t) { S.toast = t; render(); clearTimeout(toast._t); toast._t = setTimeout(() => { S.toast = ''; render(); }, 3500); }

// ---------- connection ----------
let lastMsg = 0, retry = 0, recT = null;
function closeEs() { if (es) { es.onmessage = es.onerror = es.onopen = null; es.close(); es = null; } }
function verStale(v) {
  if (!(v.ver && window.GF_VER && v.ver !== window.GF_VER)) return false;
  // The game was updated while this page was open: reload so everything matches.
  const last = +sessionStorage.getItem('gf_rl') || 0;
  if (Date.now() - last > 15000) { sessionStorage.setItem('gf_rl', String(Date.now())); S.toast = 'Game updated. Refreshing…'; render(); setTimeout(() => location.reload(), 300); return true; }
  return false;
}
function endSession(msg, toJoin, gone) {
  closeEs(); const pin = S.ses && S.ses.pin; S.ses = null; saveSes(); S.view = null;
  if (toJoin) { S.screen = 'join'; S.join = { step: 'pin', pin: gone ? '' : pin || '', typed: '', err: msg, info: null }; S.sel = null; if (pin && !gone) loadInfo(pin); }
  else { S.screen = 'landing'; S.msg = msg || ''; }
  render();
}
function connect(keep) {
  closeEs();
  const s = S.ses; if (!s) return;
  const q = s.role === 'teacher' ? 'role=teacher&token=' + encodeURIComponent(s.token) : 'role=student&pid=' + encodeURIComponent(s.pid) + '&ptoken=' + encodeURIComponent(s.ptoken);
  if (!keep) { S.hist = []; S.histIds = new Set(); S.view = null; S.board = null; S.awardsFx = false; S.fxInit = false; S.apage = 'main'; S.lastUndo = null; if (window.GF_FX) GF_FX.clear(); }
  lastMsg = Date.now();
  es = new EventSource('/api/events?pin=' + s.pin + '&' + q);
  es.onopen = () => { S.conn = true; retry = 0; lastMsg = Date.now(); render(); };
  es.onmessage = ev => {
    lastMsg = Date.now();
    const v = JSON.parse(ev.data);
    if (v.hb) { verStale(v); return; }
    if (verStale(v)) return;
    if (v.ended) { endSession(S.ses && S.ses.role === 'teacher' ? '' : 'Your teacher has ended the game. Enter a new PIN to join another game.', !(S.ses && S.ses.role === 'teacher'), true); return; }
    if (v.removed) { endSession('Your teacher removed that name. Please enter your name again.', true); return; }
    if (v.histReset) { S.hist = []; S.histIds = new Set(); }
    for (const h of v.histNew || []) if (!S.histIds.has(h.id)) { S.histIds.add(h.id); S.hist.push(h); }
    S.hist.sort((a, b) => a.id - b.id);
    S.skew = Date.now() - v.sentAt;
    fxHook(v); onView(v);
    S.view = v; S.conn = true; render();
  };
  es.onerror = () => {
    S.conn = false; render();
    // The browser retries by itself. If it has given up (for example the server answered 5xx while busy), recover without losing the login.
    if (es && es.readyState === 2) { closeEs(); scheduleRecover(); }
  };
}
function scheduleRecover() { clearTimeout(recT); recT = setTimeout(recover, Math.min(1500 + retry * 1500, 9000)); retry++; }
async function recover() {
  const s = S.ses; if (!s) return;
  let r;
  try { r = await fetch(s.role === 'teacher' ? '/api/t/ping' : '/api/s/ping', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(s.role === 'teacher' ? { pin: s.pin, token: s.token } : { pin: s.pin, pid: s.pid, ptoken: s.ptoken }) }); }
  catch (e) { scheduleRecover(); return; }                      // offline: keep trying, keep the login
  if (r.status === 200) { connect(true); return; }
  if (r.status >= 500) { scheduleRecover(); return; }              // server busy or restarting: keep trying
  if (s.role === 'student' && r.status === 401 && s.name) {        // our login was replaced: quietly rejoin under the same name
    const j = await post('/api/join', { pin: s.pin, name: s.name });
    if (j.ok) { S.ses = Object.assign({}, s, { pid: j.pid, ptoken: j.ptoken }); saveSes(); connect(true); return; }
    if (/already in the game|already joined/.test(j.error || '') && retry < 6) { scheduleRecover(); return; }
    endSession(j.error || 'Please enter your name again.', true); return;
  }
  endSession('That game isn’t available any more. Please join or create again.', s.role === 'student', true);
}
// A page can freeze without the browser noticing. If nothing has arrived for a while, reconnect.
setInterval(() => { if (S.ses && S.view && es && Date.now() - lastMsg > 35000) { S.conn = false; render(); connect(true); } }, 5000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && S.ses && S.view && Date.now() - lastMsg > 20000) connect(true); });
setInterval(() => { if (S.ses && S.ses.role === 'student' && S.view) fetch('/api/s/ping', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pin: S.ses.pin, pid: S.ses.pid, ptoken: S.ses.ptoken }) }).catch(() => {}); }, 10000);

function fxHook(v) {
  const on = v.settings && v.settings.effects && S.fxLocal && window.GF_FX;
  if (!S.fxInit) { S.fxInit = true; S.awardsFx = !!v.awards; return; }
  if (on) for (const e of v.fxNew || []) GF_FX.push(e.f);
  if (on && v.awards && !S.awardsFx) GF_FX.push({ t: 'champion', name: v.awards.results[0].name });
  S.awardsFx = !!v.awards;
}
function onView(v) {
  if (S.lastUndo != null && v.undoCount > S.lastUndo) { S.toast = v.role === 'student' ? 'Your teacher undid the last step.' : 'Last step undone.'; clearTimeout(toast._t); toast._t = setTimeout(() => { S.toast = ''; render(); }, 3500); }
  S.lastUndo = v.undoCount;
  if (v.role === 'student') {
    if (v.phase === 'lobby' && (!S.board || S.pending === 0)) S.board = v.board.slice();
    const d = v.defence ? v.defence.id : null;
    if (d && d !== S.lastDef) beep(v, 880, 3);
    S.lastDef = d;
    const a = v.actor ? v.actor.type + v.currentCoord : v.priority ? 'nav' + v.picked.length : null;
    if (a && a !== S.lastActor) beep(v, 660, 2);
    S.lastActor = a;
  } else {
    const st = v.step ? v.step.kind + (v.step.id || v.step.actor) + v.step.type : null;
    if (st && st !== S.lastStep && v.settings.sound) beep(v, 520, 1);
    S.lastStep = st;
  }
}
let actx = null;
function beep(v, f, n) {
  if (!v.settings.sound) return;
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume();
    for (let i = 0; i < n; i++) { const o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = f; o.type = 'sine'; o.connect(g); g.connect(actx.destination); const t = actx.currentTime + i * .22; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.18, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .18); o.start(t); o.stop(t + .2); }
  } catch (e) {}
}
async function loadInfo(pin) {
  try { const r = await fetch('/api/info?pin=' + pin); const j = await r.json(); if (j.ok) { S.join.info = j; S.join.step = 'name'; S.join.pin = pin; } else S.join.err = j.error; } catch (e) { S.join.err = 'No connection.'; }
  render();
}

// ---------- rendering ----------
function render() {
  const a = document.activeElement, id = a && a.id, st = a && a.selectionStart;
  const keep = {}; document.querySelectorAll('[data-keep]').forEach(e => keep[e.dataset.keep] = e.scrollTop);
  $app.innerHTML = screen() + (S.toast ? `<div class="toast">${esc(S.toast)}</div>` : '') + (S.ses && !S.conn ? '<div class="conn">RECONNECTING…</div>' : '');
  document.querySelectorAll('[data-keep]').forEach(e => { if (keep[e.dataset.keep] != null) e.scrollTop = keep[e.dataset.keep]; });
  if (id) { const n = document.getElementById(id); if (n) { n.focus(); try { n.setSelectionRange(st, st); } catch (e) {} } }
  tick();
}
function screen() {
  const v = S.view;
  if (S.ses && !v) return `<div class="center"><div class="t">CONNECTING TO THE GALAXY…</div></div>`;
  if (!S.ses) return S.screen === 'join' ? sJoin() : S.screen === 'tsetup' ? tSetup() : landing();
  if (v.role === 'teacher') return v.phase === 'lobby' ? tLobby(v) : v.phase === 'play' ? tPlay(v) : tAwards(v);
  return v.phase === 'lobby' ? sLobby(v) : v.phase === 'play' ? sPlay(v) : sAwards(v);
}
function wordmark(big) { return `<div class="orb" style="font-weight:500;font-size:${big ? 34 : 22}px;letter-spacing:.42em;margin-right:-.42em">GALACTIC</div><div class="orb gold-t" style="font-weight:800;font-size:${big ? 56 : 36}px;letter-spacing:.2em;margin-right:-.2em;line-height:1.05">FORTUNE</div>`; }
function headBar(sub, right) { return `<div class="pn row" style="padding:8px 16px;min-height:66px">${EMB(88)}<div class="grow"><div class="orb" style="font-weight:800;font-size:22px;letter-spacing:.12em">GALACTIC <span style="color:var(--cy)">FORTUNE</span></div><div class="t" style="letter-spacing:.3em">${sub}</div></div>${right || ''}</div>`; }

// ---------- landing + join ----------
function landing() {
  const ses = (() => { try { return JSON.parse(localStorage.getItem('gf1') || 'null'); } catch (e) { return null; } })();
  const resume = ses && ses.role === 'teacher' && ses.parked ? `<button class="bt" data-a="resume" style="border-color:var(--gold)"><b>RESUME MY GAME</b><span>PIN ${esc(ses.pin)} · pick up where you left off</span></button>` : '';
  return `<div class="center">${EMB(380)}${wordmark(true)}<div class="t" style="letter-spacing:.34em;margin:6px 0 20px;font-size:16px">${TAG}</div>
  ${S.msg ? `<div class="msg warnc">${esc(S.msg)}</div>` : ''}${resume}
  <div class="row wrap" style="justify-content:center;gap:24px"><button class="bt" data-a="goJoin"><b>I’M A STUDENT</b><span>Join a game with a PIN. No account needed.</span></button>
  <button class="bt" data-a="goTSetup" style="border-color:var(--pu)"><b>I’M A TEACHER</b><span>Create a game and share the PIN with your class.</span></button></div>
  <div class="msg" style="color:#6f84c8;margin-top:24px;max-width:540px">Inspired by The Pirate Game classroom activity. Galactic Fortune is an independent, original game with its own rules, artwork and code.</div></div>`;
}
function sJoin() {
  const J = S.join;
  let inner;
  if (J.step === 'pin') inner = `<div class="t">STEP 1 OF 2</div><div class="orb" style="font-weight:800;font-size:26px;margin:4px 0 16px">ENTER GAME PIN</div>
    <input id="pin" data-i="pin" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="6-digit PIN" value="${esc(J.pin)}" style="font:800 34px Orbitron,sans-serif;letter-spacing:.3em;text-align:center;color:var(--gold);padding:14px" aria-label="Game PIN">
    <div class="msg err" style="margin:10px 0">${esc(J.err)}</div><button class="btn hot big" data-a="joinPin" style="width:100%">CONTINUE</button>`;
  else if (J.info.mode === 'list') inner = `<div class="t">STEP 2 OF 2</div><div class="orb" style="font-weight:800;font-size:26px;margin:4px 0 6px">WHO ARE YOU?</div>
    <div class="msg" style="color:#a9bcf0;margin-bottom:10px">Tap your name. If you lost connection, tap it again to rejoin.</div>
    ${J.err ? `<div class="msg err" style="margin:6px 0">${esc(J.err)}</div>` : ''}
    <div class="row wrap" style="max-height:48vh;overflow:auto;gap:8px">${J.info.names.map(n => `<button class="nm" data-a="joinAs" data-n="${esc(n.name)}" style="${n.taken ? 'border-color:#6f84c8' : ''}">${esc(n.name)}</button>`).join('')}</div>`;
  else { const p = typedPreview(J.typed); inner = `<div class="t">STEP 2 OF 2</div><div class="orb" style="font-weight:800;font-size:26px;margin:4px 0 6px">WHAT’S YOUR NAME?</div>
    <div class="msg" style="color:#a9bcf0;margin-bottom:10px">Type your first name and last initial, like Sam T.</div>
    <input id="tn" data-i="typed" autocomplete="off" placeholder="Sam T." value="${esc(J.typed)}" style="font:800 26px Orbitron,sans-serif;text-align:center;padding:14px" aria-label="First name and last initial">
    <div class="msg good" style="margin:8px 0;text-align:center">${p ? 'You’ll appear as ' + esc(p) : ''}</div><div class="msg err">${esc(J.err)}</div>
    <button class="btn hot big" data-a="joinTyped" style="width:100%" ${p ? '' : 'disabled'}>ENTER THE GALAXY</button>`; }
  return `<div class="center"><div class="row wrap" style="justify-content:center;gap:50px"><div>${EMB(300)}${wordmark(false)}<div class="t" style="letter-spacing:.3em;margin-top:8px">${TAG}</div></div>
  <div class="pn" style="width:min(520px,94vw);padding:28px 32px;text-align:left">${inner}</div></div><button class="btn g" data-a="toLanding" style="margin-top:14px">← Back</button></div>`;
}
function typedPreview(raw) {
  const p = String(raw || '').replace(/[<>&"]/g, '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  if (p.length < 2 || !/^[A-Za-z'’\-]+$/.test(p[0])) return '';
  return p[0][0].toUpperCase() + p[0].slice(1) + ' ' + p.slice(1).map(w => w[0].toUpperCase() + '.').join(' ');
}

// ---------- teacher setup ----------
function setupNames() { return S.setup.text.split(/[\n;\t,]+/).map(x => x.trim()).filter(Boolean); }
function tSetup() {
  const U = S.setup, steps = `<button class="chip ${U.step !== 'rules' ? 'on' : ''}" data-a="sGoClass">1 · CLASS</button><button class="chip ${U.step === 'rules' ? 'on' : ''}" data-a="sGoRules">2 · GAME RULES</button>`;
  const names = setupNames(), seen = {}; names.forEach(n => { const k = key(n); seen[k] = (seen[k] || 0) + 1; });
  const dups = Object.keys(seen).filter(k => seen[k] > 1), okList = names.length > 0 && !dups.length;
  const label = U.step === 'choose' ? 'STEP 1 · HOW STUDENTS JOIN' : U.step === 'class' ? 'STEP 1 · YOUR CLASS LIST' : 'STEP 2 · GAME RULES';
  let body = '';
  if (U.step === 'choose') body = `<div class="center" style="height:auto;flex:1"><div class="orb" style="font-weight:800;font-size:28px;letter-spacing:.08em">HOW WILL STUDENTS ENTER THEIR NAMES?</div>
    <div class="row wrap" style="justify-content:center;gap:22px;margin-top:18px">
    <button class="bt pn ${U.mode === 'typed' ? 'gold' : ''}" data-a="sMode" data-m="typed"><b>STUDENTS TYPE THEIR OWN</b><span>No list to prepare. Each student types their first name and last initial when they join. Skips straight to game rules.</span></button>
    <button class="bt pn ${U.mode === 'list' ? 'gold' : ''}" data-a="sMode" data-m="list"><b>I’LL ENTER THE CLASS LIST</b><span>You type each student’s first name and last initial. Students tap their name to join, so there are no typos or duplicates.</span></button></div></div>`;
  else if (U.step === 'class') {
    const note = dups.length ? `<span class="warnc">Two students would both show as “${esc(dups.join('”, “'))}”. Change one so they differ (for example “Sam Th.” or a nickname).</span>` : names.length ? '<span class="good">Looks good. Students pick their name from this list.</span>' : 'Add names on the left, one per line.';
    body = `<div class="row grow stk" style="gap:16px;align-items:stretch;min-height:0"><div class="pn col" style="width:min(700px,50%);padding:16px 18px;gap:8px">
      <label class="t" for="names">FIRST NAME AND LAST INITIAL · ONE PER LINE, e.g. Sam T.</label><textarea id="names" data-i="names" class="grow" aria-label="Student names">${esc(U.text)}</textarea>
      <div class="msg" style="color:#a9bcf0">If two students would share a name, change one (for example “Sam Th.” or a nickname).</div></div>
      <div class="pn col grow" style="padding:16px;gap:10px"><div class="row"><div class="orb grow" style="font-weight:800;font-size:20px;letter-spacing:.12em">CLASS LIST</div><div class="orb" style="font-weight:800;font-size:20px;color:var(--gold)">${names.length} <span style="font-size:13px;color:#6b7fc0">STUDENTS</span></div></div>
      <div class="msg">${note}</div><div class="row wrap grow" style="align-content:flex-start;overflow:auto">${names.map((n, i) => `<span class="nm ${seen[key(n)] > 1 ? 'dp' : ''}">${esc(n)}<button data-a="sDel" data-i="${i}" aria-label="Remove ${esc(n)}">×</button></span>`).join('')}</div>
      <button class="btn hot big" data-a="sGoRules" ${okList ? '' : 'disabled'}>NEXT: GAME RULES →</button></div></div>`;
  } else {
    const Z = U.size, NNs = Z * Z, total = Object.values(U.qty).reduce((a, b) => a + b, 0), ok49 = total === NNs, canCreate = ok49 && (U.mode === 'typed' || okList);
    const sw = (on, a) => `<button class="sw ${on ? 'on' : ''}" role="switch" aria-checked="${on}" data-a="${a}"><i></i></button>`;
    body = `<div class="row grow wrap" style="gap:16px;align-items:stretch;min-height:0;overflow:auto"><div class="col" style="width:min(700px,100%)">
      <div class="pn col" style="padding:14px 18px;gap:10px"><div class="orb gold-t" style="font-weight:800;font-size:18px;letter-spacing:.12em">GAME BOARD</div>
        <div class="row wrap"><div class="t grow">GRID SIZE</div>${[4, 5, 6, 7].map(z => `<button class="chip ${U.size === z ? 'on' : ''}" data-a="sSize" data-m="${z}">${z}×${z}</button>`).join('')}</div>
        <div class="msg" style="color:#a9bcf0">${NNs} squares per board. Stasis lasts ${STASIS[Z]} selection${STASIS[Z] === 1 ? '' : 's'}. Choosing a size loads a suggested set of squares, which you can adjust.</div></div>
      <div class="pn col" style="padding:14px 18px;gap:10px"><div class="orb gold-t" style="font-weight:800;font-size:18px;letter-spacing:.12em">TIMERS &amp; GAME FLOW</div>
        <div class="row wrap"><div class="t grow">DECISION TIMER (TARGETS &amp; NAVIGATION)</div>${PICK_TIMERS.map(m => `<button class="chip ${U.pickTimer === m ? 'on' : ''}" data-a="sPick" data-m="${m}">${m ? m + 's' : 'Off'}</button>`).join('')}</div>
        <div class="row"><div class="t grow">SHOW THE LIVE GAME HISTORY</div>${sw(U.showHistory, 'sHist')}</div>
        <div class="row"><div class="t grow">ALLOW STUDENTS TO JOIN LATE</div>${sw(U.lateJoin, 'sLate')}</div></div>
      <div class="pn col" style="padding:14px 18px;gap:10px"><div class="orb gold-t" style="font-weight:800;font-size:18px;letter-spacing:.12em">DEFENCE &amp; ALERTS</div>
        <div class="row wrap"><div class="t grow">DEFENCE TIMER</div>${[5, 10, 15, 20, 0].map(m => `<button class="chip ${U.timer === m ? 'on' : ''}" data-a="sTimer" data-m="${m}">${m ? m + 's' : 'Unlimited'}</button>`).join('')}</div>
        <div class="row"><div class="t grow">SOUND ALERTS</div>${sw(U.sound, 'sSound')}</div>
        <div class="row"><div class="t grow">VISUAL EFFECTS (SHOWN ON EVERY SCREEN)</div>${sw(U.effects, 'sEffects')}</div></div>
      <div class="pn col" style="padding:14px 18px;gap:10px"><div class="orb gold-t" style="font-weight:800;font-size:18px;letter-spacing:.12em">MATHS WORKFLOW</div>
        <div class="row"><div class="t grow">STUDENTS CALCULATE THEIR OWN BALANCES</div>${sw(U.maths, 'sMaths')}</div>
        <div class="row" style="opacity:${U.maths ? 1 : .35}"><div class="t grow">SHOW A HINT AFTER A WRONG ANSWER</div>${sw(U.hints, 'sHints')}</div>
        <div class="row" style="opacity:${U.maths ? 1 : .35}"><div class="t grow">ATTEMPTS BEFORE THE ANSWER IS SHOWN</div>${[1, 2, 3].map(a => `<button class="chip ${U.att === a ? 'on' : ''}" data-a="sAtt" data-m="${a}">${a}</button>`).join('')}</div></div>
      ${U.mode === 'list' ? `<button class="btn g" data-a="sGoClass" style="align-self:flex-start">← BACK TO CLASS LIST</button>` : `<button class="btn g" data-a="sGoClass" style="align-self:flex-start">← BACK</button>`}</div>
      <div class="pn col grow" style="padding:14px 16px;gap:10px;min-width:300px"><div class="row"><div class="orb gold-t grow" style="font-weight:800;font-size:18px;letter-spacing:.12em">BOARD SQUARES</div><div class="orb" style="font-weight:800;font-size:20px;color:${ok49 ? 'var(--ok)' : 'var(--warn)'}">${total} <span style="font-size:13px;color:#6b7fc0">/ ${NNs}</span></div><button class="btn g" data-a="sReset">RESET</button></div>
      <div class="msg ${ok49 ? 'good' : 'warnc'}">${ok49 ? 'Each student’s ' + Z + ' × ' + Z + ' board will have these squares.' : 'Boards are ' + Z + ' × ' + Z + ', so the total must be exactly ' + NNs + '. Currently ' + total + '.'}</div>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:6px">${TYPES.map(k => `<div class="row" style="padding:4px 8px;border-radius:10px;background:#0a1236;border:1px solid #26337a;gap:8px"><span style="width:38px;height:38px;display:flex">${tile(k).replace('class="ic"', 'class="ic" width="38" height="38"').replace('coin ic', 'coin ic" style="width:34px;height:34px;--cell:48px')}</span><div class="grow" style="font:700 15px Rajdhani">${esc(NAME[k])}</div>
        <button class="btn g" style="padding:2px 10px" data-a="sQty" data-k="${k}" data-d="-1" aria-label="Fewer ${esc(NAME[k])}">−</button><div class="orb" style="width:26px;text-align:center;font-weight:800;color:var(--gold)">${U.qty[k]}</div><button class="btn g" style="padding:2px 10px" data-a="sQty" data-k="${k}" data-d="1" aria-label="More ${esc(NAME[k])}">+</button></div>`).join('')}</div>
      <div class="msg err">${esc(U.err)}</div><button class="btn hot big" data-a="sCreate" ${canCreate && !U.busy ? '' : 'disabled'}>CREATE GAME · GET PIN</button></div></div>`;
  }
  return `<div class="screen" style="flex-direction:column">${headBar(label, steps)}${body}<div><button class="btn g" data-a="toLanding">← Cancel</button></div></div>`;
}

// ---------- shared panels ----------
function histPanel(v, extra) {
  const rows = S.hist.slice().reverse(), shown = rows.slice(0, S.histLimit);
  const html = shown.map(h => h.k === 'pick'
    ? `<div class="hr pick" data-k="pick"><div class="co">${esc(h.c)}</div><div class="x">${esc(h.x)}</div></div>`
    : `<div class="hr ${h.k}" data-k="${h.k}"><div class="co">${esc(h.c || '')}</div><div class="k">${h.k === 'attack' ? 'target' : h.k === 'supply' ? 'supply drop' : esc(h.k)}</div><div class="x">${esc(h.x)}</div><div class="a">${esc(h.a)}</div></div>`).join('');
  return `<div class="pn half col" style="padding:14px;gap:10px"><div class="row"><span style="width:12px;height:12px;border-radius:50%;background:#ff4d6d;box-shadow:0 0 12px #ff4d6d"></span><div class="orb grow" style="font-weight:800;font-size:20px;letter-spacing:.14em">LIVE GAME HISTORY</div><div class="t">NEWEST FIRST</div></div>${extra || ''}
  <div class="hist" data-keep="hist">${html || `<div class="center" style="height:auto;flex:1"><div class="orb t" style="font-size:20px">THE GALAXY IS QUIET</div><div class="msg" style="color:#8fa6e8;max-width:380px">Every credit collected, attack and defence will appear here as the game unfolds.</div></div>`}${rows.length > shown.length ? `<button class="btn g" data-a="moreHist">Show older (${rows.length - shown.length} more)</button>` : ''}</div></div>`;
}
function modal(inner, cls) { return `<div class="scrim"><div class="pn modal ${cls || ''}">${inner}</div></div>`; }

// ---------- teacher: lobby ----------
function tLobby(v) {
  const typed = v.mode === 'typed', list = v.players.filter(p => typed ? p.joined : true);
  const joined = v.players.filter(p => p.joined).length, ready = v.players.filter(p => p.joined && p.placed === v.size * v.size).length, unfinished = joined - ready;
  const url = location.host;
  const kids = list.map(p => { const pc = p.joined ? Math.round(p.placed / (v.size * v.size) * 100) : 0, col = !p.joined ? '#6f84c8' : p.placed === v.size * v.size ? 'var(--ok)' : 'var(--warn)', txt = !p.joined ? 'NOT JOINED' : p.placed === v.size * v.size ? 'BOARD COMPLETE' : 'PLACING ' + p.placed + '/' + v.size * v.size;
    return `<button class="kid ${p.joined ? '' : 'off'}" ${p.joined ? `data-a="askKick" data-pid="${p.pid}" data-n="${esc(p.name)}" title="Click to remove ${esc(p.name)} from the lobby"` : 'disabled'}><b>${esc(p.name)}${p.joined && !p.connected ? ' <span style="color:var(--warn);font-size:13px">(offline)</span>' : ''}</b><div class="bar"><div style="width:${pc}%;background:${col}"></div></div><small style="color:${col}">${txt}</small></button>`; }).join('');
  let m = '';
  if (S.confirm && S.confirm.kind === 'kick') m = modal(`<h2>REMOVE STUDENT?</h2><p>Remove ${esc(S.confirm.name)} from the lobby? They’ll go back to the enter-name screen.</p><div class="row" style="margin-top:16px"><button class="btn danger" data-a="doKick">REMOVE</button><button class="btn g" data-a="cancel">CANCEL</button></div>`);
  if (S.confirm && S.confirm.kind === 'start') m = modal(`<h2>START THE GAME?</h2><p><b style="color:var(--gold)">${joined}</b> students have joined.</p>${unfinished ? `<p><b style="color:var(--warn)">${unfinished}</b> boards aren’t finished. Their empty squares will be filled at random.</p>` : '<p>Every board is complete.</p>'}<p>All boards lock and the lobby closes. Students already in can rejoin if they disconnect.</p><div class="row" style="margin-top:18px"><button class="btn hot big grow" data-a="doStart">START NOW</button><button class="btn g big" data-a="cancel">BACK TO LOBBY</button></div>`, 'gold');
  return `<div class="screen"><div class="half">${headBar('Game lobby · students are arranging their boards')}
  <div class="pn gold" style="padding:16px 22px;text-align:center"><div class="t">GAME PIN</div><div class="orb gold-t" style="font-weight:800;font-size:clamp(44px,8vw,78px);letter-spacing:.2em;line-height:1.1">${esc(v.pin)}</div>
  <div style="font:600 19px Rajdhani;color:#dbe6ff;margin-top:6px">Open <b style="color:var(--cy)">${esc(url)}</b> · enter the PIN · ${typed ? 'type your name' : 'tap your name'}</div></div>
  <div class="pn" style="padding:14px 18px"><div class="t">CLASS LIST</div><div style="font:700 20px Rajdhani;margin-top:2px">${typed ? 'Students type their own names. Names appear as students join.' : v.players.length + ' students on the list'}</div></div>
  <div class="grow"></div>
  <div class="pn ok" style="padding:12px 18px;font:600 17px/1.3 Rajdhani;color:#dbe6ff">When you press Start, any squares students haven’t placed are filled at random and every board locks.</div>
  <button class="btn hot big" data-a="askStart" ${joined ? '' : 'disabled'} style="font-size:22px">START GAME · ${joined} JOINED</button></div>
  <div class="pn half col" style="padding:16px"><div class="row"><span style="width:12px;height:12px;border-radius:50%;background:var(--ok);box-shadow:0 0 12px var(--ok)"></span><div class="orb grow" style="font-weight:800;font-size:20px;letter-spacing:.12em">STUDENTS IN THE LOBBY</div><div class="t">${ready} BOARDS COMPLETE</div></div>
  <div class="msg" style="color:#8fa6e8">Click a student to remove them. They return to the enter-name screen.</div><div class="kgrid grow" data-keep="kids">${kids || '<div class="msg" style="color:#8fa6e8">Waiting for students to join…</div>'}</div></div>${m}</div>`;
}

// ---------- teacher: play ----------
function sw(on, a) { return `<button class="sw ${on ? 'on' : ''}" role="switch" aria-checked="${on}" data-a="${a}"><i></i></button>`; }
function countdown(deadline, total, col) {
  return `<div class="orb" style="font-weight:800;font-size:clamp(20px,2.4vw,34px);${col ? 'color:' + col : ''}" data-count="${deadline}">…</div><div class="bar" style="margin-top:4px"><div data-bar="${deadline}" data-total="${total}" style="width:100%"></div></div>`;
}
function targetPopup(v, st) {
  const n = st.targets.length, timed = v.settings.pickTimer > 0, exp = !timed || (Date.now() - S.skew) >= st.deadline;
  const w = n <= 6 ? 300 : n <= 12 ? 230 : n <= 20 ? 195 : n <= 30 ? 165 : 140, fs = n <= 6 ? 36 : n <= 12 ? 30 : n <= 20 ? 25 : n <= 30 ? 21 : 18;
  const undoPick = v.undo && v.undo.label.startsWith('pick');
  return `<div class="scrim full"><div class="pn modal wide gold"><div class="row"><div class="grow"><div class="t" style="color:var(--gold)">${esc(st.type).toUpperCase()}</div><div class="orb" style="font-weight:800;font-size:clamp(22px,3.2vw,44px)">${esc(st.actor)} <span style="color:#a9bcf0">· choose a target</span></div></div>
  ${st.deadline ? `<div style="width:min(300px,32vw)">${countdown(st.deadline, v.settings.pickTimer * 1000, exp ? 'var(--bad)' : '')}</div>` : ''}</div>
  <div class="tgrid" style="--w:${w}px;--fs:${fs}px">${st.targets.map(t => `<button class="btn g tbtn" data-a="target" data-pid="${t.pid}">${esc(t.name)}</button>`).join('')}</div>
  <div class="row wrap"><button class="btn ${exp ? 'hot' : 'g'} ${timed && exp ? 'pulse' : ''}" data-a="randomTarget" ${exp ? '' : `disabled data-expires="${st.deadline}"`}>RANDOM SELECTION</button>${timed && !exp ? '<span class="msg" style="color:#a9bcf0">Available when the timer runs out</span>' : ''}<span class="grow"></span>${undoPick ? '<button class="btn g" data-a="undo">Wrong square? Undo the pick</button>' : ''}</div></div></div>`;
}
function tPlay(v) {
  const st = v.step, n = v.picked.length, Z = v.size, NNs = Z * Z, nohist = !v.settings.showHistory, timed = v.settings.pickTimer > 0;
  const fxBusy = !!(window.GF_FX && GF_FX.busy()), now = Date.now() - S.skew, lock = !!st || v.paused || v.finishing;
  const cells = Array.from({ length: NNs }, (_, i) => { const d = v.picked.includes(i), cur = d && LABEL(i, Z) === v.currentCoord;
    return `<button class="c t1 ${d ? 'd' : ''} ${cur ? 'n' : ''}" ${d || lock ? 'disabled' : `data-a="pick" data-i="${i}"`} aria-label="Select ${LABEL(i, Z)}">${LABEL(i, Z)}</button>`; }).join('');
  let move;
  if (st && st.kind === 'target') move = `<div class="pn gold" style="padding:12px 14px"><div class="t" style="color:var(--gold)">RESOLVING NOW</div><div style="font:700 20px/1.15 Rajdhani;margin:4px 0">${esc(st.actor)} · ${esc(st.type)}</div><div class="msg" style="color:#a9bcf0">${fxBusy ? 'The target list appears when the animation finishes.' : 'Choose their target in the pop-up.'}</div>${st.deadline ? countdown(st.deadline, v.settings.pickTimer * 1000) : ''}</div>`;
  else if (st && st.kind === 'wait') move = `<div class="pn gold" style="padding:12px 14px"><div class="t" style="color:var(--gold)">WAITING FOR CALCULATIONS</div><div style="font:700 19px/1.2 Rajdhani;margin:4px 0">${st.names.map(esc).join(', ')}</div><div class="msg" style="color:#a9bcf0">The next action waits until their new totals are in.</div><button class="btn" style="margin-top:8px" data-a="skipCalc">SKIP CALCULATIONS</button></div>`;
  else if (st) move = `<div class="pn pink" style="padding:12px 14px"><div class="t" style="color:var(--bad)">DEFENCE WINDOW</div><div style="font:700 20px/1.15 Rajdhani;margin:4px 0">${esc(st.victim)} is under attack</div><div class="msg" style="color:#a9bcf0">${esc(st.attacker)}’s ${esc(st.type)}${st.reflected ? ' (reflected ' + st.reflected + '×)' : ''}</div>
    ${st.deadline ? `<div class="bar" style="margin:8px 0"><div data-bar="${st.deadline}" data-total="${v.settings.timer * 1000}" style="width:100%"></div></div><div class="orb" style="font-weight:800;font-size:20px" data-count="${st.deadline}">…</div>` : '<div class="msg warnc" style="margin:6px 0">No time limit. Waiting for a response.</div>'}
    <button class="btn" style="margin-top:6px" data-a="proceed">PROCEED NOW</button></div>`;
  else if (v.finishing) move = `<div class="pn ok" style="padding:12px 14px"><div class="t" style="color:var(--ok)">ALL ACTIONS RESOLVED</div><div style="font:700 19px/1.2 Rajdhani;margin:4px 0 8px">That was the final selection.</div><button class="btn hot" data-a="goAwards">GO TO AWARDS</button></div>`;
  else {
    const navExp = !timed || now >= v.navDeadline, randOff = lock || (v.priority && (!timed || !navExp));
    move = `<div class="pn gold" style="padding:12px 14px"><div class="t" style="color:var(--gold)">${v.lastFlag ? 'LAST SELECTION' : 'YOUR MOVE'}</div><div style="font:700 20px/1.15 Rajdhani;margin:4px 0 6px">${v.priority ? esc(v.priority) + ' chooses next' : n ? 'Pick the next coordinate' : 'Pick the first coordinate'}</div>
    <div class="msg" style="color:#a9bcf0">${v.priority ? 'Navigation Override: click the coordinate they announce.' : 'Click a square, or let the game choose at random. It is revealed on every student’s board at once.'}</div>
    ${v.priority && timed && v.navDeadline ? countdown(v.navDeadline, v.settings.pickTimer * 1000, navExp ? 'var(--bad)' : '') : ''}
    <button class="btn ${v.priority && timed && navExp ? 'hot pulse' : ''}" style="margin-top:8px" data-a="randomPick" ${randOff ? `disabled ${v.priority && timed && !navExp ? `data-expires="${v.navDeadline}"` : ''}` : ''}>${v.priority ? 'RANDOM SELECTION' : 'RANDOM SQUARE'}</button></div>`;
  }
  const tag = v.lastFlag ? 'LAST SELECTION · PICK THE FINAL COORDINATE' : TAG;
  let m = '';
  if (st && st.kind === 'target' && !fxBusy && !v.paused) m = targetPopup(v, st);
  if (S.endAsk) m = modal(`<h2>END THE GAME?</h2><div class="col"><button class="btn hot" style="text-align:left;padding:16px 20px" data-a="endLast"><div class="orb" style="font-size:18px">ONE LAST SELECTION</div><div style="font:600 16px/1.25 Rajdhani;text-transform:none;letter-spacing:0;margin-top:4px">Pick one more coordinate and resolve its actions. Then go to the awards.</div></button>
    <button class="btn g" style="text-align:left;padding:16px 20px" data-a="endNow"><div class="orb" style="font-size:18px">GO STRAIGHT TO THE AWARDS</div><div style="font:600 16px/1.25 Rajdhani;text-transform:none;letter-spacing:0;margin-top:4px;color:#a9bcf0">Finish now. No more squares are picked.</div></button><button class="btn g" style="align-self:flex-start" data-a="cancel">CANCEL</button></div>`, 'gold');
  if (S.settingsOpen) m = modal(`<h2>GAME SETTINGS</h2><div class="col" style="gap:14px"><div><div class="t" style="margin-bottom:6px">DECISION TIMER (TARGETS &amp; NAVIGATION)</div><div class="row wrap">${PICK_TIMERS.map(t => `<button class="chip ${v.settings.pickTimer === t ? 'on' : ''}" data-a="setPick" data-m="${t}">${t ? t + 's' : 'Off'}</button>`).join('')}</div></div>
    <div class="row"><div class="t grow">SHOW THE LIVE GAME HISTORY</div>${sw(v.settings.showHistory, 'toggleHist')}</div><div class="row"><div class="t grow">VISUAL EFFECTS (EVERY SCREEN)</div>${sw(v.settings.effects, 'toggleFxGlobal')}</div><button class="btn hot big" data-a="closeSettings">DONE</button></div>`);
  const paused = v.paused ? modal('<h2>GAME SAVED</h2><p>Students see a “paused” message. You can resume any time.</p><button class="btn hot big" data-a="resumeNow">RESUME GAME</button>') : '';
  const off = v.offline && v.offline.length;
  return `<div class="screen ${nohist ? 'nohist' : ''}"><div class="half">${headBar(tag, `<div class="t">PIN <b class="orb" style="color:var(--gold);font-size:18px">${esc(v.pin)}</b></div>`)}
  <div class="row stats"><div class="pn stat grow" style="flex:1.4"><div class="t">SELECTIONS</div><div class="v">${n} <span style="color:#6b7fc0;font-size:16px">/ ${NNs}</span></div><div class="bar"><div style="width:${Math.round(n / NNs * 100)}%"></div></div></div>
  <div class="pn stat grow" ${off ? `title="Offline: ${esc(v.offline.join(', '))}"` : ''}><div class="t">PLAYERS</div><div class="v">${v.joined}${off ? ` <span class="warnc" style="font-size:13px">${v.offline.length} OFFLINE</span>` : ''}</div></div><div class="pn stat grow"><div class="t">IN STASIS</div><div class="v" style="color:#5be7ff">${v.stasis.length}</div></div>
  <div class="pn stat grow"><div class="t">TIMERS</div><div class="v" style="color:var(--gold);font-size:17px">${v.settings.timer ? v.settings.timer + 's' : '∞'} defence · ${v.settings.pickTimer ? v.settings.pickTimer + 's' : 'no'} decide</div></div></div>
  <div class="row grow stk" style="align-items:flex-start;gap:12px;min-height:0"><div class="pn tg" style="padding:14px;--n:${Z}"><div class="gn">${cells}</div></div>
  <div class="col grow" style="gap:10px;min-height:0">${move}
  <div class="pn" style="padding:10px 14px"><div class="t">NAVIGATION OVERRIDE QUEUE</div>${v.queue.length ? v.queue.map((q, i) => `<div class="row" style="margin-top:5px;font:700 17px Rajdhani"><span class="orb" style="width:24px;height:24px;border-radius:50%;background:${i ? '#26337a' : '#6a3cff'};display:flex;align-items:center;justify-content:center;font-size:12px">${i + 1}</span>${esc(q)}${i ? '' : '<span class="grow" style="text-align:right;color:var(--cy);font-size:12px">CHOOSES NEXT</span>'}</div>`).join('') : '<div class="msg" style="color:#6f84c8">No one in the queue</div>'}</div>
  <div class="pn" style="padding:10px 14px"><div class="t">STASIS TRACKER</div>${v.stasis.length ? v.stasis.map(x => `<div style="margin-top:5px"><div class="row" style="font:700 17px Rajdhani"><span class="grow">${esc(x.name)}</span><span style="color:#5be7ff;font-size:14px">${x.left} left</span></div><div class="bar"><div style="width:${x.left / v.stasisLen * 100}%;background:#5be7ff"></div></div></div>`).join('') : '<div class="msg" style="color:#6f84c8">No one in Stasis</div>'}</div></div></div>
  <div class="row wrap"><button class="btn g" data-a="undo" ${v.undo ? '' : 'disabled'} title="${v.undo ? 'Undo ' + esc(v.undo.label) : 'Nothing to undo yet'}">${v.undo ? 'UNDO · ' + esc(v.undo.label).toUpperCase() : 'UNDO'}</button><button class="btn g" data-a="toggleHist">HISTORY: ${v.settings.showHistory ? 'ON' : 'OFF'}</button><button class="btn g" data-a="openSettings">SETTINGS</button>
  <button class="btn g" style="margin-left:auto" data-a="saveQuit">SAVE AND QUIT</button><button class="btn ${v.lastFlag ? 'hot' : 'g'}" data-a="${v.finishing ? 'goAwards' : 'askEnd'}" ${v.lastFlag && !v.finishing ? 'disabled' : ''}>${v.finishing ? 'GO TO AWARDS' : v.lastFlag ? 'AWAITING LAST SELECTION' : 'END GAME'}</button></div></div>
  ${nohist ? '' : histPanel(v)}${m}${paused}</div>`;
}

// ---------- teacher: awards ----------
function tAwards(v) {
  if (S.apage === 'rank' && v.rankings) return tRankings(v);
  let body;
  if (v.awards) body = resultCards(v.awards.results) + `<div class="row wrap" style="margin-top:14px"><button class="btn big" data-a="showRank">RANKINGS</button><button class="btn hot big grow" data-a="newGame">FINISH · BACK TO START</button></div>`;
  else body = `<div class="msg" style="font-size:19px;color:#dbe6ff">The <b style="color:var(--gold)">Galactic Champion</b> goes to the player with the most total wealth (current credits + banked). Three more awards are drawn at random from the full list, and nobody wins twice.</div>
    <div class="msg err">${esc(S.msg)}</div><button class="btn hot big" data-a="awGo">REVEAL THE AWARDS</button>`;
  return `<div class="screen" style="justify-content:center"><div class="pn col" style="width:min(820px,100%);padding:24px 28px;gap:14px;overflow:auto"><div class="center" style="height:auto;padding:0">${EMB(160)}<div class="orb gold-t" style="font-weight:800;font-size:30px;letter-spacing:.14em">GAME OVER</div></div>${body}</div></div>`;
}
function tRankings(v) {
  const rows = v.rankings, max = Math.max(1, ...rows.map(r => r.total));
  return `<div class="screen" style="justify-content:center"><div class="pn col" style="width:min(900px,100%);padding:22px 26px;gap:12px;max-height:100%"><div class="row"><div class="orb gold-t grow" style="font-weight:800;font-size:26px;letter-spacing:.12em">CLASS RANKINGS</div><div class="t">OVERALL WEALTH · CURRENT CREDITS + BANKED</div></div>
  <div class="row" style="font:700 13px Rajdhani;letter-spacing:.1em;color:var(--mut);padding:0 12px"><span style="width:44px">RANK</span><span class="grow">NAME</span><span style="width:120px;text-align:right;color:var(--gold)">CURRENT CREDITS</span><span style="width:120px;text-align:right;color:#5be7ff">BANKED</span><span style="width:130px;text-align:right">TOTAL</span></div>
  <div class="col grow" data-keep="rank" style="overflow:auto;gap:6px">${rows.map(r => `<div style="padding:8px 12px;border-radius:12px;background:rgba(22,36,90,.6);border:1px solid ${r.rank === 1 ? 'var(--gold)' : '#3a56b8'}"><div class="row"><span class="orb" style="width:44px;font-weight:800;color:${r.rank === 1 ? 'var(--gold)' : '#7da2ff'}">${r.rank}</span><span class="grow" style="font:700 19px Rajdhani">${esc(r.name)}</span><span style="width:120px;text-align:right;font:700 17px Rajdhani;color:var(--gold)">${fmt(r.cash)}</span><span style="width:120px;text-align:right;font:700 17px Rajdhani;color:#5be7ff">${fmt(r.bank)}</span><span class="orb" style="width:130px;text-align:right;font-weight:800;font-size:16px">${fmt(r.total)}</span></div>
  <div style="display:flex;height:6px;border-radius:3px;background:#0a1236;margin-top:5px;overflow:hidden"><div style="width:${r.bank / max * 100}%;background:#5be7ff"></div><div style="width:${r.cash / max * 100}%;background:var(--gold)"></div></div></div>`).join('')}</div>
  <button class="btn hot big" data-a="backAwards">← BACK TO THE AWARDS</button></div></div>`;
}
function resultCards(rs) {
  return `<div class="col" style="gap:10px">${rs.map((r, i) => `<div class="pn award ${i === 0 ? 'gold' : ''}"><div class="t" style="${i === 0 ? 'color:var(--gold)' : ''}">${esc(r.title)}<span style="text-transform:none;letter-spacing:0;color:#a9bcf0;font-weight:600;font-size:15px"> · ${esc(r.crit || '')}</span></div><div class="w ${i === 0 ? 'gold-t' : ''}">${esc(r.name)}</div><div class="msg" style="color:#a9bcf0">${esc(r.detail)}</div></div>`).join('')}</div>`;
}

// ---------- student: lobby / board setup ----------
function remOf(t) { const b = S.board || [], used = b.filter(x => x === t).length; return (S.view.settings.qty[t] || 0) - used; }
function sLobby(v) {
  const Z = v.size, NNs = Z * Z, b = S.board || v.board, placed = b.filter(Boolean).length, sel = S.sel;
  const cells = b.map((t, i) => `<button class="c ${t ? 'f' : 'e'}" ${t ? `draggable="true" data-drag="${t}" data-from="${i}"` : ''} data-drop="${i}" data-a="cell" data-i="${i}" aria-label="Cell ${LABEL(i, Z)}: ${t ? esc(NAME[t]) : 'empty'}"><small>${LABEL(i, Z)}</small>${t ? tile(t) + tip(t, i) : ''}</button>`).join('');
  const pal = TYPES.filter(t => v.settings.qty[t] > 0).map((t, pi) => { const r = remOf(t); return `<button class="p ${sel === t ? 'sel' : ''}" ${r > 0 ? `draggable="true" data-drag="${t}" data-from="-1"` : 'disabled'} data-a="palette" data-t="${t}" aria-label="${esc(NAME[t])}, ${r} left">${tile(t)}<b>×${r}</b>${tipP(t, pi)}</button>`; }).join('');
  const info = sel ? `<div class="t" style="color:var(--gold)">HOLDING · ${esc(NAME[sel]).toUpperCase()}</div><div style="font:600 17px/1.25 Rajdhani;margin-top:2px">${esc(DESC[sel])} Tap an empty cell to place it.</div>` : `<div class="t" style="color:var(--gold)">HOW TO PLACE</div><div style="font:600 17px/1.25 Rajdhani;margin-top:2px">Tap a square, then tap a cell, or drag it into place. Tap a placed square to pick it up again.</div>`;
  return `<div class="screen"><div class="half">
  <div class="pn row" style="padding:10px 18px;min-height:66px"><div class="grow"><div class="t">${esc(v.name)}</div><div class="orb" style="font-weight:800;font-size:20px;letter-spacing:.08em">ARRANGE YOUR BOARD</div></div><div style="width:190px;text-align:right"><div class="orb" style="font-weight:800;font-size:17px;color:var(--gold)">${placed} <span style="color:#6b7fc0;font-size:13px">/ ${NNs} PLACED</span></div><div class="bar gold" style="margin-top:5px"><div style="width:${Math.round(placed / NNs * 100)}%"></div></div></div></div>
  <div class="row stk" style="align-items:flex-start;gap:12px"><div class="pn bg" style="padding:14px;--n:${Z}"><div class="gn">${cells}</div></div>
  <div class="pn grow" style="padding:12px 14px"><div class="t" style="margin-bottom:8px">SQUARES TO PLACE</div><div class="pal">${pal}</div></div></div>
  <div class="row wrap"><button class="btn" data-a="rand" data-m="all">RANDOMISE ALL</button><button class="btn g" data-a="rand" data-m="fill">FILL EMPTY SQUARES</button><button class="btn g" data-a="rand" data-m="clear">CLEAR BOARD</button></div>
  <div class="pn gold" style="padding:10px 16px;min-height:62px">${info}</div></div>
  <div class="pn half col" style="padding:20px;gap:14px"><div class="row"><span style="width:12px;height:12px;border-radius:50%;background:var(--ok);box-shadow:0 0 12px var(--ok)"></span><div class="orb grow" style="font-weight:800;font-size:20px;letter-spacing:.14em">WAITING ROOM</div><div class="t">${v.roster.length} JOINED</div></div>
  <div class="msg" style="padding:14px 16px;border-radius:14px;background:#0a1236;border:1px solid #2b3d86;font-size:18px;color:#dbe6ff">Your teacher will start the game when everyone has arrived. <span style="color:var(--gold)">Any squares you haven’t placed will be placed at random, and all boards lock at the start.</span></div>
  <div class="row wrap grow" style="align-content:flex-start;overflow:auto">${v.roster.map(n => `<span class="nm ${n === v.name ? 'me' : ''}">${esc(n)}${n === v.name ? ' (you)' : ''}</span>`).join('')}</div></div></div>`;
}

// ---------- student: play ----------
function sPlay(v) {
  const Z = v.size, NNs = Z * Z, nohist = !v.settings.showHistory, now = Date.now() - S.skew;
  const last = v.picked.length ? v.picked[v.picked.length - 1] : -1;
  const cells = v.board.map((t, i) => { const d = v.picked.includes(i), cur = i === last; return `<div class="c t1 ${d ? 'd' : ''} ${cur ? 'n' : ''}" tabindex="0" aria-label="${LABEL(i, Z)}: ${esc(NAME[t])}${d ? ' (picked)' : ''}"><small>${LABEL(i, Z)}</small>${tile(t)}${tip(t, i, Z)}</div>`; }).join('');
  const sh = v.inv.shield > 0, rf = v.inv.reflector > 0, tm = v.settings.pickTimer * 1000;
  let bottom;
  if (v.task) bottom = mathsPanel(v);
  else if (v.actor) bottom = `<div class="pn pink alert" style="padding:14px 18px;min-height:132px"><div class="t" style="color:var(--bad)">YOUR ${esc(v.actor.type).toUpperCase()}!</div><div style="font:800 clamp(18px,2vw,26px) Orbitron,sans-serif;margin:6px 0">Announce your target to the class</div><div class="msg" style="color:#dbe6ff">Say who you’re targeting out loud. Your teacher will select them.${v.actor.deadline ? ' If time runs out, a random student is chosen.' : ''}</div>${v.actor.deadline ? countdown(v.actor.deadline, tm, 'var(--bad)') : ''}</div>`;
  else if (v.priority) bottom = `<div class="pn gold alert" style="padding:14px 18px;min-height:132px"><div class="t" style="color:var(--gold)">NAVIGATION OVERRIDE</div><div style="font:800 clamp(18px,2vw,26px) Orbitron,sans-serif;margin:6px 0">You choose the next square!</div><div class="msg" style="color:#dbe6ff">Announce your coordinate to the class.${v.priority.deadline ? ' If time runs out, a random square is chosen.' : ''}</div>${v.priority.deadline ? countdown(v.priority.deadline, tm, 'var(--gold)') : ''}</div>`;
  else bottom = `<div class="pn" style="padding:14px 18px;min-height:132px"><div class="t">${S.flash ? 'NICE ONE' : 'STATUS'}</div><div style="font:600 19px/1.3 Rajdhani;margin-top:4px">${esc(S.flash || (v.notices.length ? v.notices[v.notices.length - 1].text : v.picked.length ? 'Waiting for your teacher to pick the next square…' : 'Your board is locked. Waiting for your teacher to pick the first square…'))}</div></div>`;
  let m = '';
  if (v.defence) m = defenceModal(v);
  else if (v.paused) m = modal('<h2>GAME PAUSED</h2><p>Your teacher has saved the game. Stay on this page. It will carry on when they resume.</p>');
  else if (!S.seenStart && v.auto !== undefined) m = v.late
    ? modal(`<h2>YOU’VE JOINED LATE</h2><p>Your board was placed at random. You start with 0 CC${v.picked.length ? `, and the ${v.picked.length} square${v.picked.length === 1 ? '' : 's'} already picked ${v.picked.length === 1 ? 'is' : 'are'} crossed off` : ''}.</p><button class="btn hot big" data-a="seenStart" style="margin-top:12px">LET’S GO</button>`, 'gold')
    : !v.picked.length ? modal(`<h2>YOUR BOARD IS LOCKED</h2><p>You placed <b style="color:var(--gold)">${NNs - v.auto}</b> squares. <b style="color:#b58cff">${v.auto}</b> were placed at random.</p><p>Your teacher picks a coordinate and that square is revealed on every board. Credits go to your current credits and you work out the new balance. ${nohist ? 'Watch the animations to keep track of the credits moving around.' : 'There is no leaderboard, so follow the history to see where the credits are going.'}</p><button class="btn hot big" data-a="seenStart" style="margin-top:12px">LET’S GO</button>`, 'gold') : '';
  const card = (on, col, icon, title, state) => `<div class="pn row" style="padding:12px 14px;gap:12px;${on ? 'border-color:' + col + '88' : 'opacity:.55'}">${icon}<div><div class="t">${title}</div><div class="orb" style="font-weight:800;font-size:15px;color:${on ? col : '#8fb0ff'}">${state}</div></div></div>`;
  return `<div class="screen ${nohist ? 'nohist' : ''}"><div class="half"><div class="pn row" style="padding:8px 16px;min-height:62px">${EMB(76)}<div class="orb" style="font-weight:800;font-size:20px;letter-spacing:.12em">GALACTIC <span style="color:var(--cy)">FORTUNE</span></div>${v.settings.effects ? `<button class="btn g" style="margin-left:auto;padding:6px 10px" data-a="toggleFxLocal">EFFECTS: ${S.fxLocal ? 'ON' : 'OFF'}</button>` : ''}<div style="${v.settings.effects ? '' : 'margin-left:auto;'}text-align:right"><div class="t">COMMANDER</div><div class="orb" style="font-weight:800;font-size:20px">${esc(v.name)}</div></div></div>
  <div class="row stats"><div class="pn gold row grow stat" style="flex:1.2;gap:12px">${STACK}<div><div class="t">CURRENT CREDITS</div><div class="v gold-t orb" style="color:var(--gold)">${fmt(v.cash)} <span style="font-size:14px">CC</span></div></div></div>
  <div class="pn stat grow"><div class="t">BANKED · SAFE</div><div class="v" style="color:#5be7ff">${fmt(v.bank)}</div></div><div class="pn stat grow"><div class="t">TOTAL WEALTH</div><div class="v">${fmt(v.total)}</div></div></div>
  <div class="row stk" style="align-items:flex-start;gap:12px"><div class="pn sg" style="padding:14px;--n:${Z}"><div class="gn">${cells}</div></div>
  <div class="col grow" style="gap:10px">${card(sh, '#5be7ff', '<svg width="40" height="40" viewBox="0 0 24 24" fill="' + (sh ? '#5be7ff22' : 'none') + '" stroke="' + (sh ? '#5be7ff' : '#8fb0ff') + '" stroke-width="1.8" aria-hidden="true"><path d="M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z"/></svg>', 'ENERGY SHIELD', sh ? 'READY' + (v.inv.shield > 1 ? ' ×' + v.inv.shield : '') : 'NOT FOUND')}
  ${card(rf, '#8fb0ff', '<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#8fb0ff" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M7 3v18M20 5l-9 7 9 7M16 19h4v-4"/></svg>', 'REFLECTOR', rf ? 'READY' + (v.inv.reflector > 1 ? ' ×' + v.inv.reflector : '') : 'NOT FOUND')}
  <div class="pn row" style="padding:12px 14px;gap:12px"><div style="width:40px;height:40px;border-radius:50%;border:3px solid ${v.stasisLeft ? '#7fd1ff' : '#5ef0b0'};box-shadow:0 0 14px ${v.stasisLeft ? '#7fd1ff' : '#5ef0b0'}aa"></div><div><div class="t">STATUS</div><div class="orb" style="font-weight:800;font-size:15px;color:${v.stasisLeft ? '#7fd1ff' : '#5ef0b0'}">${v.stasisLeft ? 'STASIS · ' + v.stasisLeft + ' LEFT' : 'ACTIVE'}</div></div></div></div></div>
  ${bottom}</div>${nohist ? '' : histPanel(v)}${m}</div>`;
}
function mathsPanel(v) {
  const t = v.task;
  const q = t.steps.length > 1 ? 'Your balance has changed more than once. Add it all up in one go.' : t.op === 'add' ? 'You gained ' + fmt(t.amt) + ' CC.' : t.op === 'sub' ? 'You lost ' + fmt(t.amt) + ' CC.' : 'Hyperdrive Boost! Your current credits double.';
  const fb = t.reveal ? `<div class="t" style="color:var(--cy)">HERE’S THE WORKING</div>${t.work.map(l => `<div style="font:600 16px/1.3 Rajdhani;color:#dbe6ff">${esc(l)}</div>`).join('')}`
    : t.hint ? `<div class="t" style="color:var(--warn)">HINT · HAVE ANOTHER GO</div><div style="font:600 16px/1.3 Rajdhani;color:#dbe6ff">${esc(t.hint)}</div>`
    : `<div class="t">NO PENALTY FOR MISTAKES</div><div style="font:600 16px/1.3 Rajdhani;color:#a9bcf0">Work it out, then press Check. You have ${t.max} ${t.max === 1 ? 'attempt' : 'attempts'}.</div>`;
  const input = t.reveal ? `<span class="orb" style="font-weight:800;color:var(--ok)">${fmt(t.after)}</span><button class="btn hot" data-a="calcDismiss" style="margin-left:auto">CONTINUE</button>`
    : `<input id="ans" data-i="ans" inputmode="numeric" autocomplete="off" placeholder="New balance" value="${esc(S.inputs.ans || '')}" style="width:150px" aria-label="Your new balance"><button class="btn" data-a="calcCheck">CHECK</button>`;
  return `<div class="pn pink row mp" style="padding:12px 16px;gap:16px;min-height:132px;align-items:stretch"><div class="col" style="width:min(400px,55%);gap:6px;justify-content:space-between"><div class="t" style="color:var(--bad)">YOUR CALCULATION${t.more ? ' · +' + t.more + ' more' : ''}</div>${t.merges ? `<div class="msg warnc">Updated: ${t.merges} new amount${t.merges > 1 ? 's' : ''} added to this calculation.</div>` : ''}${v.waitingOnMe ? '<div class="msg warnc">The game is waiting for you. Finish this to carry on!</div>' : ''}<div style="font:600 18px/1.15 Rajdhani">${esc(q)}</div>
  <div class="row"><span class="orb" style="font-weight:800;font-size:15px;color:var(--gold);word-break:break-word">${esc(t.expr)} =</span>${input}</div><div class="msg err">${esc(S.msg)}</div></div><div class="grow" style="border-left:1px solid #2b3d86;padding-left:14px;overflow:auto">${fb}</div></div>`;
}
function defenceModal(v) {
  const d = v.defence;
  return modal(`<div class="t" style="color:var(--bad)">INCOMING ATTACK${d.reflected ? ' · REFLECTED ' + d.reflected + '×' : ''}</div><h2 style="color:#fff">${esc(d.attacker)} is attacking you with ${esc(d.type)}!</h2>
  ${d.deadline ? `<div class="bar" style="margin:10px 0"><div data-bar="${d.deadline}" data-total="${v.settings.timer * 1000}" style="width:100%;background:linear-gradient(90deg,#ff6fae,#ffa04d)"></div></div><div class="orb" style="font-weight:800;font-size:22px;color:var(--bad)" data-count="${d.deadline}">…</div>` : '<p class="warnc">No time limit. Choose how to respond.</p>'}
  <div class="col" style="margin-top:14px"><button class="btn big" data-a="defend" data-c="shield" ${d.canShield ? '' : 'disabled'}>ENERGY SHIELD · BLOCK IT</button>
  <button class="btn big" data-a="defend" data-c="reflect" ${d.canReflect ? '' : 'disabled'}>REFLECTOR · SEND IT BACK</button><button class="btn g big" data-a="defend" data-c="accept">TAKE THE HIT</button></div>
  ${d.typeId === 's4' ? '<p style="color:#a9bcf0;font-size:16px">A Reflector can’t be used against Quantum Swap.</p>' : ''}`, 'alert');
}
function sAwards(v) {
  if (S.apage === 'summary' && v.summary) return sSummary(v);
  const body = v.awards ? resultCards(v.awards.results) : '<div class="msg" style="font-size:20px;color:#dbe6ff">The game is over! Your teacher is revealing the awards…</div>';
  return `<div class="screen" style="justify-content:center"><div class="pn col" style="width:min(720px,100%);padding:24px 28px;gap:14px;overflow:auto"><div class="center" style="height:auto;padding:0">${EMB(150)}<div class="orb gold-t" style="font-weight:800;font-size:30px;letter-spacing:.14em">GAME OVER</div></div>
  <div class="pn gold" style="padding:14px 18px;text-align:center"><div class="t">YOUR FINAL WEALTH</div><div class="orb gold-t" style="font-weight:800;font-size:36px">${fmt(v.total)} CC</div><div class="msg" style="color:#a9bcf0">${fmt(v.cash)} current + ${fmt(v.bank)} banked</div></div>${body}
  <div class="row wrap"><button class="btn big" data-a="showSummary">GAME SUMMARY</button><button class="btn hot big grow" data-a="leaveGame">JOIN A NEW GAME</button></div></div></div>`;
}
function sSummary(v) {
  const s = v.summary, kv = (l, x, col) => `<div class="row" style="padding:5px 0;border-bottom:1px solid #1c2748"><span class="grow" style="font:600 17px Rajdhani;color:#dbe6ff">${l}</span><span class="orb" style="font-weight:800;font-size:15px;color:${col || '#fff'}">${typeof x === 'number' ? fmt(x) : x}</span></div>`;
  const box = (t, big, col, rows) => `<div class="pn col" style="padding:14px 18px;gap:2px;flex:1;min-width:260px"><div class="t" style="color:${col}">${t}</div>${big === null ? '' : `<div class="orb" style="font-weight:800;font-size:28px;color:${col};margin-bottom:6px">${fmt(big)} CC</div>`}${rows}</div>`;
  return `<div class="screen" style="justify-content:center"><div class="pn col" style="width:min(1000px,100%);padding:22px 26px;gap:12px;overflow:auto"><div class="row"><div class="orb gold-t grow" style="font-weight:800;font-size:26px;letter-spacing:.12em">YOUR GAME SUMMARY</div><div class="t">${esc(v.name)}</div></div>
  <div class="pn gold" style="padding:12px 18px;text-align:center"><div class="t">FINAL WEALTH</div><div class="orb gold-t" style="font-weight:800;font-size:32px">${fmt(s.final.total)} CC</div><div class="msg" style="color:#a9bcf0">${fmt(s.final.cash)} current + ${fmt(s.final.bank)} banked</div></div>
  <div class="row wrap" style="align-items:stretch">
  ${box('CREDITS IN', s.gained.total, 'var(--ok)', kv('Collected from squares', s.gained.collected) + kv('Stolen from other players', s.gained.stolen) + kv('Supply Drops received', s.gained.supply) + kv('Hyperdrive Boost gains', s.gained.hyper) + kv('Collected from Black Holes', s.gained.blackhole) + kv('Gained in Quantum Swaps', s.gained.swap))}
  ${box('CREDITS OUT', s.lost.total, 'var(--bad)', kv('Stolen from you by Heists', s.lost.heist) + kv('Lost to Nova Blasts', s.lost.nova) + kv('Lost to Meteor Strikes', s.lost.meteor) + kv('Paid into Black Holes', s.lost.blackhole) + kv('Lost in Quantum Swaps', s.lost.swap))}
  ${box('BANKED', s.banked, '#5be7ff', kv('Total banked in the Vault', s.banked) + kv('Highest credits in hand at once', s.peak, 'var(--gold)') + kv('Biggest recovery after hitting zero', s.comeback))}</div>
  <div class="pn col" style="padding:14px 18px;gap:2px"><div class="t" style="color:var(--gold)">WHAT HAPPENED TO YOU</div><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));column-gap:24px">${kv('Times you were targeted', s.targeted) + kv('Times you were robbed', s.robbed) + kv('Times you went back to zero CC', s.zero) + kv('Times in Stasis', s.stasis) + kv('Attacks you made', s.attacksMade) + kv('Successful thefts', s.thefts) + kv('Energy Shields used', s.shields) + kv('Reflectors used', s.reflectors)}</div></div>
  <button class="btn hot big" data-a="backAwards">← BACK TO THE AWARDS</button></div></div>`;
}

// ---------- countdown ----------
function tick() {
  const nowT = Date.now() - S.skew; let again = false;
  document.querySelectorAll('[data-expires]').forEach(e => { if (nowT >= +e.dataset.expires) again = true; });
  if (again && !tick._r) { tick._r = true; setTimeout(() => { tick._r = false; render(); }, 50); }
  document.querySelectorAll('[data-count]').forEach(e => { const ms = +e.dataset.count - (Date.now() - S.skew); e.textContent = Math.max(0, Math.ceil(ms / 1000)) + 's'; });
  document.querySelectorAll('[data-bar]').forEach(e => { const ms = +e.dataset.bar - (Date.now() - S.skew); e.style.width = Math.max(0, Math.min(100, ms / +e.dataset.total * 100)) + '%'; });
}
setInterval(tick, 200);

// ---------- board editing ----------
function sendBoard() {
  S.pending++;
  post('/api/board', { pin: S.ses.pin, pid: S.ses.pid, ptoken: S.ses.ptoken, cells: S.board }).then(r => {
    S.pending = Math.max(0, S.pending - 1);
    if (r.error) toast(r.error);
    if (S.pending === 0 && S.view) { S.board = S.view.board.slice(); render(); }
  });
}
function putCell(t, to, from) {
  const b = S.board.slice();
  if (from >= 0) { const o = b[to]; b[to] = t; b[from] = o; }
  else { if (remOf(t) <= 0) return; b[to] = t; }
  S.board = b; if (S.sel && remOf(S.sel) <= 0) S.sel = null;
  sendBoard(); render();
}

// ---------- actions ----------
async function doAndToast(p) { const r = await p; if (r && r.error) toast(r.error); return r; }
const A = {
  goJoin() { S.msg = ''; S.screen = 'join'; S.join = { step: 'pin', pin: '', typed: '', err: '', info: null }; render(); },
  goTSetup() { S.msg = ''; S.screen = 'tsetup'; resetSetup(); render(); },
  toLanding() { S.screen = 'landing'; S.msg = ''; render(); },
  async resume() { const s = JSON.parse(localStorage.getItem('gf1') || 'null'); if (!s) return; S.ses = s; const r = await tp('/api/t/resume'); if (r.error) { S.ses = null; saveSes(); S.msg = 'That saved game is no longer available.'; render(); return; } S.ses.parked = false; saveSes(); connect(); render(); },
  async joinPin() { const J = S.join; if (!/^\d{6}$/.test(J.pin)) { J.err = 'The PIN has 6 digits.'; render(); return; } J.err = ''; await loadInfo(J.pin); },
  async joinAs(el) { await joinName(el.dataset.n); },
  async joinTyped() { await joinName(S.join.typed); },
  // setup
  sMode(el) { const U = S.setup; U.mode = el.dataset.m; U.step = U.mode === 'typed' ? 'rules' : 'class'; render(); },
  sGoClass() { const U = S.setup; U.step = U.mode === 'list' ? 'class' : 'choose'; render(); },
  sGoRules() { const U = S.setup, names = setupNames(), seen = new Set(names.map(key)); if (U.mode === 'typed' || (U.mode === 'list' && names.length && seen.size === names.length)) { U.step = 'rules'; render(); } },
  sDel(el) { const U = S.setup, n = setupNames(); n.splice(+el.dataset.i, 1); U.text = n.join('\n'); render(); },
  sTimer(el) { S.setup.timer = +el.dataset.m; render(); }, sAtt(el) { S.setup.att = +el.dataset.m; render(); },
  sSound() { S.setup.sound = !S.setup.sound; render(); }, sEffects() { S.setup.effects = !S.setup.effects; render(); }, sMaths() { S.setup.maths = !S.setup.maths; render(); }, sHints() { S.setup.hints = !S.setup.hints; render(); },
  sQty(el) { const U = S.setup, q = U.qty, k = el.dataset.k; q[k] = Math.max(0, Math.min(U.size * U.size, q[k] + +el.dataset.d)); render(); },
  sReset() { S.setup.qty = Object.assign({}, PRESETS[S.setup.size]); render(); },
  sSize(el) { const U = S.setup; U.size = +el.dataset.m; U.qty = Object.assign({}, PRESETS[U.size]); render(); },
  sPick(el) { S.setup.pickTimer = +el.dataset.m; render(); }, sHist() { S.setup.showHistory = !S.setup.showHistory; render(); }, sLate() { S.setup.lateJoin = !S.setup.lateJoin; render(); },
  async sCreate() {
    const U = S.setup; U.busy = true; U.err = ''; render();
    const r = await post('/api/create', { mode: U.mode, names: U.mode === 'list' ? setupNames() : [], settings: { size: U.size, pickTimer: U.pickTimer, showHistory: U.showHistory, lateJoin: U.lateJoin, timer: U.timer, effects: U.effects, sound: U.sound, maths: U.maths, hints: U.hints, attempts: U.att, qty: U.qty } });
    U.busy = false;
    if (r.error) { U.err = r.error; render(); return; }
    S.ses = { role: 'teacher', pin: r.pin, token: r.token }; saveSes(); resetSetup(); connect();
  },
  // teacher lobby
  askKick(el) { S.confirm = { kind: 'kick', pid: el.dataset.pid, name: el.dataset.n }; render(); },
  async doKick() { const c = S.confirm; S.confirm = null; await doAndToast(tp('/api/t/remove', { pid: c.pid })); render(); },
  askStart() { S.confirm = { kind: 'start' }; render(); },
  async doStart() { S.confirm = null; await doAndToast(tp('/api/t/start')); },
  cancel() { S.confirm = null; S.endAsk = false; S.settingsOpen = false; render(); },
  // teacher play
  async pick(el) { await doAndToast(tp('/api/t/pick', { idx: +el.dataset.i })); },
  async target(el) { await doAndToast(tp('/api/t/target', { pid: el.dataset.pid })); },
  toggleFxLocal() { S.fxLocal = !S.fxLocal; localStorage.setItem('gf_fx', S.fxLocal ? '1' : '0'); if (!S.fxLocal && window.GF_FX) GF_FX.clear(); render(); },
  toggleFx() { S.fxLocal = !S.fxLocal; localStorage.setItem('gf_fx', S.fxLocal ? '1' : '0'); if (!S.fxLocal && window.GF_FX) GF_FX.clear(); render(); },
  async undo() { const r = await tp('/api/t/undo'); if (r.error) toast(r.error); },
  async randomPick() { await doAndToast(tp('/api/t/randompick')); },
  async randomTarget() { await doAndToast(tp('/api/t/randomtarget')); },
  openSettings() { S.settingsOpen = true; render(); }, closeSettings() { S.settingsOpen = false; render(); },
  async setPick(el) { await doAndToast(tp('/api/t/settings', { patch: { pickTimer: +el.dataset.m } })); },
  async toggleHist() { await doAndToast(tp('/api/t/settings', { patch: { showHistory: !S.view.settings.showHistory } })); },
  async toggleFxGlobal() { await doAndToast(tp('/api/t/settings', { patch: { effects: !S.view.settings.effects } })); },
  async skipCalc() { await doAndToast(tp('/api/t/skipcalc')); },
  async leaveGame() { closeEs(); S.ses = null; saveSes(); S.view = null; S.screen = 'join'; S.join = { step: 'pin', pin: '', typed: '', err: '', info: null }; S.sel = null; render(); },
  async proceed() { await doAndToast(tp('/api/t/proceed')); },
  askEnd() { S.endAsk = true; render(); },
  async endLast() { S.endAsk = false; await doAndToast(tp('/api/t/end', { choice: 'last' })); render(); },
  async endNow() { S.endAsk = false; await doAndToast(tp('/api/t/end', { choice: 'awards' })); render(); },
  async goAwards() { await doAndToast(tp('/api/t/end', { choice: 'awards' })); },
  async saveQuit() { const r = await tp('/api/t/pause'); if (r.error) { toast(r.error); return; } S.ses.parked = true; saveSes(); S.ses = null; closeEs(); S.view = null; S.screen = 'landing'; S.msg = 'Game saved. Press “Resume my game” when you’re ready to carry on.'; render(); },
  async resumeNow() { await doAndToast(tp('/api/t/resume')); },
  moreHist() { S.histLimit += 250; render(); },
  async awGo() { S.msg = ''; const r = await tp('/api/t/awards', {}); if (r.error) { S.msg = r.error; render(); } },
  showRank() { S.apage = 'rank'; render(); }, showSummary() { S.apage = 'summary'; render(); }, backAwards() { S.apage = 'main'; render(); },
  async newGame() { try { await tp('/api/t/finish'); } catch (e) {} closeEs(); S.ses = null; saveSes(); S.view = null; S.screen = 'landing'; S.awardPick = []; S.msg = ''; render(); },
  // student board
  cell(el) { const i = +el.dataset.i; if (!S.board) return;
    if (S.sel) { putCell(S.sel, i, -1); return; }
    if (S.board[i]) { const b = S.board.slice(); S.sel = b[i]; b[i] = null; S.board = b; sendBoard(); render(); } },
  palette(el) { const t = el.dataset.t; if (remOf(t) > 0) { S.sel = S.sel === t ? null : t; render(); } },
  async rand(el) { S.sel = null; S.pending++; const r = await sp('/api/board/random', { mode: el.dataset.m }); S.pending = Math.max(0, S.pending - 1); if (r.error) toast(r.error); if (S.pending === 0 && S.view) S.board = S.view.board.slice(); render(); },
  // student play
  seenStart() { S.seenStart = true; render(); },
  async defend(el) { await doAndToast(sp('/api/s/defend', { choice: el.dataset.c })); },
  async calcCheck() { const r = await sp('/api/s/calc', { value: S.inputs.ans || '' });
    if (r.error) { S.msg = r.error; render(); return; }
    S.msg = ''; S.inputs.ans = '';
    if (r.correct) { S.flash = r.first ? 'Correct on the first try! New balance recorded.' : 'Correct! New balance recorded.'; clearTimeout(A._f); A._f = setTimeout(() => { S.flash = ''; render(); }, 3000); }
    render(); },
  async calcDismiss() { S.inputs.ans = ''; S.msg = ''; await sp('/api/s/dismiss'); }
};
async function joinName(name) {
  S.join.err = ''; const r = await post('/api/join', { pin: S.join.pin, name });
  if (r.error) { S.join.err = r.error; if (S.join.info) loadInfo(S.join.pin); render(); return; }
  S.ses = { role: 'student', pin: S.join.pin, pid: r.pid, ptoken: r.ptoken, name: r.name }; saveSes(); S.seenStart = false; S.sel = null; connect();
}
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]'); if (!el || el.disabled) return;
  if (el.dataset.a === 'defend' || el.dataset.a) { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); actx.resume && actx.resume(); } catch (er) {} }
  const f = A[el.dataset.a]; if (f) f(el);
});
document.addEventListener('input', e => {
  const k = e.target.dataset && e.target.dataset.i; if (!k) return;
  const v = e.target.value;
  if (k === 'pin') { S.join.pin = v.replace(/\D/g, '').slice(0, 6); S.join.err = ''; e.target.value = S.join.pin; }
  else if (k === 'typed') { S.join.typed = v; S.join.err = ''; render(); }
  else if (k === 'names') { S.setup.text = v; render(); }
  else if (k === 'ans') { S.inputs.ans = v; if (S.msg) { S.msg = ''; render(); } }
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter') return;
  const id = e.target.id;
  if (id === 'pin') { e.preventDefault(); A.joinPin(); }
  else if (id === 'tn' && typedPreview(S.join.typed)) { e.preventDefault(); A.joinTyped(); }
  else if (id === 'ans') { e.preventDefault(); A.calcCheck(); }
});
document.addEventListener('dragstart', e => {
  const el = e.target.closest && e.target.closest('[data-drag]'); if (!el) return;
  S.drag = { t: el.dataset.drag, from: +el.dataset.from }; e.dataTransfer.setData('text/plain', S.drag.t); e.dataTransfer.effectAllowed = 'move';
});
document.addEventListener('dragover', e => { if (e.target.closest && e.target.closest('[data-drop]')) e.preventDefault(); });
document.addEventListener('drop', e => {
  const el = e.target.closest && e.target.closest('[data-drop]'); if (!el || !S.drag) return;
  e.preventDefault(); const d = S.drag; S.drag = null; if (S.board) putCell(d.t, +el.dataset.drop, d.from);
});

if (window.GF_FX) GF_FX.onIdle(() => { if (S.view) render(); });
// ---------- boot ----------
(function boot() {
  let s = null; try { s = JSON.parse(localStorage.getItem('gf1') || 'null'); } catch (e) {}
  if (s && s.pin) { S.ses = s; if (s.role === 'teacher' && s.parked) { S.ses = null; S.screen = 'landing'; render(); return; } connect(); render(); }
  else render();
})();
})();
