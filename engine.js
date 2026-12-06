'use strict';
// Galactic Fortune game engine. Pure game logic, no network code.
const crypto = require('crypto');

const SPECIAL = { s1:'Starship Heist', s2:'Nova Blast', s3:'Supply Drop', s4:'Quantum Swap', s5:'Navigation Override', s6:'Energy Shield', s7:'Reflector', s8:'Meteor Strike', s9:'Hyperdrive Boost', s10:'Galactic Vault', s11:'Black Hole' };
const CASH = { c5000:5000, c3000:3000, c1000:1000, c200:200 };
const DEFAULT_QTY = { c5000:1, c3000:2, c1000:10, c200:25, s1:1, s2:1, s3:1, s4:1, s5:1, s6:1, s7:1, s8:1, s9:1, s10:1, s11:1 };
const AWARDS = {
  thief:   { crit:'Most credits stolen from other players', title:'Master Thief',       m: s => s.stolen,    sec: s => s.stolenCount, text: v => fmt(v)+' CC stolen' },
  wanted:  { crit:'Targeted by attacks more than anyone else', title:'Most Wanted',        m: s => s.targeted,  sec: s => s.lost,        text: v => v+(v===1?' time':' times')+' targeted' },
  comeback:{ crit:'Greatest recovery after hitting zero current credits', title:'Comeback Champion',  m: s => s.comeback,  sec: s => s.maxCash,     text: v => fmt(v)+' CC rebuilt after hitting zero' },
  roller:  { crit:'Highest single current-credits balance reached', title:'High Roller',        m: s => s.maxCash,   sec: s => s.collected,   text: v => fmt(v)+' CC in hand at once' },
  spender: { crit:'Most credits lost to attacks and negative events', title:'Big Spender',        m: s => s.lost,      sec: s => s.targeted,    text: v => fmt(v)+' CC lost' },
  finder:  { crit:'Most credits collected from credit squares', title:'Fortune Finder',     m: s => s.collected, sec: s => s.maxCash,     text: v => fmt(v)+' CC collected from squares' },
  double:  { crit:'Greatest total gain from Hyperdrive Boosts', title:'Double Trouble',     m: s => s.hyper,     sec: s => s.maxCash,     text: v => fmt(v)+' CC gained from Hyperdrive' },
  survivor:{ crit:'Most credits kept after Black Hole contributions', title:'Black Hole Survivor',m: s => s.bhRetained,sec: s => s.maxCash,     text: v => fmt(v)+' CC kept after Black Holes' }
};
function fmt(n){ return Number(n).toLocaleString('en-AU'); }
const LABEL = i => 'ABCDEFG'[i%7] + (Math.floor(i/7)+1);
const uid = () => crypto.randomBytes(8).toString('hex');
const err = m => ({ error: m });
const ok = x => Object.assign({ ok: true }, x || {});
function shuffle(a){ for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
const key = s => String(s).toLowerCase().replace(/\s+/g,' ').replace(/\.$/,'').trim();
function cleanName(raw){ return String(raw==null?'':raw).replace(/[<>&"]/g,'').replace(/\s+/g,' ').trim().slice(0,24); }
function typedName(raw){
  const p = cleanName(raw).split(' ').filter(Boolean);
  if (p.length < 2 || !/^[A-Za-z'’\-]+$/.test(p[0])) return null;
  return p[0][0].toUpperCase()+p[0].slice(1) + ' ' + p.slice(1).map(w => w[0].toUpperCase()+'.').join(' ');
}

function cleanSettings(s){
  s = s || {};
  const timer = [0,5,10,15,20].includes(+s.timer) ? +s.timer : 10;
  const qty = {};
  let total = 0;
  for (const k of Object.keys(DEFAULT_QTY)) { const v = s.qty && Number.isInteger(+s.qty[k]) ? Math.max(0, Math.min(49, +s.qty[k])) : DEFAULT_QTY[k]; qty[k] = v; total += v; }
  return { timer, effects: s.effects !== false, sound: s.sound !== false, maths: s.maths !== false, hints: s.hints !== false,
    attempts: [1,2,3].includes(+s.attempts) ? +s.attempts : 2, qty: total === 49 ? qty : Object.assign({}, DEFAULT_QTY) };
}

function createGame(pin, opts){
  opts = opts || {};
  let roster = [];
  if (opts.mode === 'list') {
    const seen = new Set();
    for (const n of (opts.names || [])) { const c = cleanName(n); if (c && !seen.has(key(c))) { seen.add(key(c)); roster.push(c); } }
  }
  const mode = opts.mode === 'list' && roster.length ? 'list' : 'typed';
  return { pin, teacherToken: uid(), created: Date.now(), updated: Date.now(), mode, roster, settings: cleanSettings(opts.settings),
    phase:'lobby', paused:false, players:{}, order:[], removed:{}, picked:[], pickedBy:{}, hist:[], seq:0, queue:[], step:null, acts:[], stasisSet:[],
    lastFlag:false, finishing:false, awards:null, currentCoord:'', autoCalc:false, ended:false };
}

function newPlayer(name){
  return { id: uid(), name, token: uid(), board: Array(49).fill(null), locked:false, auto:0, cash:0, bank:0, shield:0, reflector:0,
    stasisLeft:0, stasisUsed:false, tasks:[], notices:[], conn:0, connected:false,
    stats:{ supplyIn:0, bhGain:0, swapGain:0, swapLoss:0, lostHeist:0, lostNova:0, lostMeteor:0, lostBH:0, bankedTotal:0, attacksMade:0, robbed:0, zeroCount:0, stasis:0, shieldsUsed:0, reflectorsUsed:0, stolen:0, stolenCount:0, targeted:0, lost:0, collected:0, hyper:0, maxCash:0, comeback:0, hadCash:false, zeroed:false, peak:0, bhRetained:0 } };
}

function joinPlayer(g, rawName){
  let name;
  if (g.mode === 'list') {
    const k = key(cleanName(rawName));
    name = g.roster.find(n => key(n) === k);
    if (!name) return err('That name isn’t on the class list.');
  } else {
    name = typedName(rawName);
    if (!name) return err('Type your first name and last initial, like Sam T.');
  }
  const ex = Object.values(g.players).find(p => key(p.name) === key(name));
  if (ex) {
    if (ex.connected) return err(g.mode === 'list'
      ? '“'+name+'” is already in the game on another device. If you lost connection, wait a few seconds and try again.'
      : '“'+name+'” has already joined. If that’s you, wait a few seconds and try again. If it’s someone else, add your middle initial too (for example Sam J. T.).');
    ex.token = uid();
    return ok({ pid: ex.id, ptoken: ex.token, name, rejoin: true });
  }
  if (g.phase !== 'lobby') return err('The game has already started. Ask your teacher.');
  const p = newPlayer(name);
  g.players[p.id] = p; g.order.push(p.id);
  return ok({ pid: p.id, ptoken: p.token, name });
}

function removePlayer(g, pid){
  if (g.phase !== 'lobby') return err('Players can only be removed in the lobby.');
  if (!g.players[pid]) return err('No such player.');
  delete g.players[pid]; g.order = g.order.filter(x => x !== pid); g.removed[pid] = true;
  return ok();
}

// ---------- board setup ----------
function placedCount(p){ return p.board.filter(Boolean).length; }
function setBoard(g, p, cells){
  if (g.phase !== 'lobby' || p.locked) return err('Your board is locked.');
  if (!Array.isArray(cells) || cells.length !== 49) return err('Bad board.');
  const cnt = {};
  for (const c of cells) {
    if (c === null) continue;
    if (!Object.prototype.hasOwnProperty.call(g.settings.qty, c)) return err('Bad square.');
    cnt[c] = (cnt[c] || 0) + 1;
    if (cnt[c] > g.settings.qty[c]) return err('Too many of one square.');
  }
  p.board = cells.map(c => c || null);
  return ok();
}
function fullDeck(g){ const d = []; for (const t of Object.keys(g.settings.qty)) for (let i=0;i<g.settings.qty[t];i++) d.push(t); return d; }
function fillBoard(g, p){
  const rem = Object.assign({}, g.settings.qty);
  for (const c of p.board) if (c) rem[c]--;
  const deck = []; for (const t of Object.keys(rem)) for (let i=0;i<rem[t];i++) deck.push(t);
  shuffle(deck);
  p.board = p.board.map(c => c || deck.pop());
}
function randomBoard(g, p, mode){
  if (g.phase !== 'lobby' || p.locked) return err('Your board is locked.');
  if (mode === 'clear') p.board = Array(49).fill(null);
  else if (mode === 'fill') fillBoard(g, p);
  else p.board = shuffle(fullDeck(g));
  return ok();
}

function startGame(g){
  if (g.phase !== 'lobby') return err('Already started.');
  if (!g.order.length) return err('No students have joined yet.');
  for (const id of g.order) { const p = g.players[id]; p.auto = 49 - placedCount(p); fillBoard(g, p); p.locked = true; }
  g.phase = 'play';
  addHist(g, 'info', 'The game has begun. Good luck, commanders!', '', '');
  return ok();
}

// ---------- helpers ----------
function addHist(g, kind, text, amt, coord, fx){
  const h = { id: ++g.seq, c: coord === undefined ? g.currentCoord : coord, k: kind, x: text, a: amt || '', t: Date.now() };
  if (fx) h.f = fx;
  g.hist.push(h);
}
function note(p, text){ p.notices.push({ id: uid(), text }); if (p.notices.length > 8) p.notices.shift(); }
function setCash(p, v){
  const s = p.stats, prev = p.cash; p.cash = v;
  if (v === 0 && prev > 0) s.zeroCount++;
  if (v > s.maxCash) s.maxCash = v;
  if (v > 0) s.hadCash = true;
  if (s.zeroed) { if (v > s.peak) s.peak = v; s.comeback = Math.max(s.comeback, s.peak); }
  if (v === 0 && s.hadCash) { s.zeroed = true; s.peak = 0; }
}
function clearTasks(g){ for (const p of Object.values(g.players)) p.tasks = []; }
function exprOf(before, steps){
  let s = fmt(before), compound = false;
  for (const st of steps) {
    if (st.op === 'mul') { if (compound) s = '(' + s + ')'; s += ' × ' + st.amt; compound = false; }
    else { s += (st.op === 'add' ? ' + ' : ' − ') + fmt(st.amt); compound = true; }
  }
  return s;
}
function evalSteps(before, steps){ let v = before; for (const st of steps) v = st.op === 'add' ? v + st.amt : st.op === 'sub' ? v - st.amt : v * st.amt; return v; }
// One pending calculation per student: if they haven't started it yet, new gains and losses are added into it.
function addTask(g, p, op, before, amt, after){
  if (!g.settings.maths || g.autoCalc) return;
  const last = p.tasks[p.tasks.length - 1];
  if (last && !last.reveal && last.att === 0) {
    const steps = last.steps.concat([{ op, amt }]);
    if (evalSteps(last.before, steps) === after) { last.steps = steps; last.after = after; last.merges++; last.expr = exprOf(last.before, steps); return; }
  }
  const steps = [{ op, amt }];
  p.tasks.push({ id: uid(), before, steps, after, expr: exprOf(before, steps), att: 0, hint: '', reveal: false, work: null, merges: 0 });
}
const players = g => g.order.map(id => g.players[id]).filter(Boolean);
function gain(g, p, amt){ const b = p.cash; setCash(p, b + amt); addTask(g, p, 'add', b, amt, b + amt); }

// ---------- coordinate selection ----------
function pickCoordinate(g, idx){
  if (g.phase !== 'play') return err('The game isn’t running.');
  if (g.paused) return err('The game is paused.');
  if (g.step || g.acts.length) return err('Finish the current action first.');
  if (g.finishing) return err('The game is over. Go to the awards.');
  if (!Number.isInteger(idx) || idx < 0 || idx > 48) return err('Bad square.');
  if (g.picked.includes(idx)) return err('That coordinate has already been picked.');
  const isFinal = g.picked.length === 48 || g.lastFlag === true;
  const label = LABEL(idx);
  g.picked.push(idx); g.currentCoord = label;
  addHist(g, 'pick', label + ' selected', '', label);
  if (g.queue.length) { const q = g.players[g.queue.shift()]; if (q) addHist(g, 'nav', q.name + ' used Navigation Override to choose ' + label, '', undefined, { t: 'nav', who: q.name }); }
  if (isFinal) { g.autoCalc = true; clearTasks(g); addHist(g, 'info', 'Final selection! Calculations are automatic from here.', ''); }
  g.stasisSet = players(g).filter(p => p.stasisLeft > 0).map(p => p.id);
  const acts = [];
  for (const p of players(g)) {
    if (g.stasisSet.includes(p.id)) continue;
    const t = p.board[idx];
    if (CASH[t]) {
      p.stats.collected += CASH[t]; gain(g, p, CASH[t]);
      addHist(g, 'gain', p.name + ' collected ' + fmt(CASH[t]) + ' CC', '+' + fmt(CASH[t]));
    } else if (t === 's6') { p.shield++; note(p, 'You collected an Energy Shield. Keep it secret!'); }   // protection is in hand straight away,
    else if (t === 's7') { p.reflector++; note(p, 'You collected a Reflector. Keep it secret!'); } // before any attack this turn
    else acts.push({ pid: p.id, type: t });
  }
  g.acts = shuffle(acts);
  if (g.lastFlag) g.lastFlag = 'picked';
  runActs(g);
  return ok();
}

function validTargets(g, actor, type){
  return players(g).filter(q => q.id !== actor.id && q.locked && (
    type === 's2' ? (!q.stasisUsed && q.stasisLeft === 0) :
    (type === 's3' || type === 's4') ? q.stasisLeft === 0 : true)).map(q => q.id);
}

function blockersOf(g, ids){ return ids.filter(id => g.players[id] && g.players[id].tasks.length > 0); }
function gate(g, ids, resume){
  const b = blockersOf(g, ids); if (!b.length) return false;
  g.step = { kind: 'wait', ids: b, resume, id: uid() }; return true;
}
function resumeWait(g){
  const st = g.step; if (!st || st.kind !== 'wait') return;
  st.ids = blockersOf(g, st.ids); if (st.ids.length) return;
  g.step = null; const r = st.resume;
  if (r.type === 'attack') { g.step = r.st; applyAttack(g); return; }
  const p = g.players[r.pid];
  if (p && doAct(g, p, r.t) === 'wait') return;
  runActs(g);
}
function skipCalcs(g){
  if (!g.step || g.step.kind !== 'wait') return err('Nobody is calculating right now.');
  for (const id of g.step.ids) if (g.players[id]) g.players[id].tasks = [];
  resumeWait(g); return ok();
}
function runActs(g){
  while (g.acts.length) {
    const a = g.acts.shift(), p = g.players[a.pid];
    if (!p) continue;
    if (doAct(g, p, a.type) === 'wait') return;
  }
  finishPick(g);
}

function doAct(g, p, t){
  switch (t) {
    case 's1': case 's2': case 's3': case 's4': {
      const targets = validTargets(g, p, t);
      if (!targets.length) { addHist(g, 'info', p.name + ' had no valid target for ' + SPECIAL[t]); return; }
      g.step = { kind: 'target', actor: p.id, type: t, id: uid() };
      return 'wait';
    }
    case 's5': g.queue.push(p.id); addHist(g, 'nav', p.name + ' found Navigation Override and will choose the next coordinate', '', undefined, { t: 'nav', who: p.name }); return;
    case 's6': p.shield++; note(p, 'You collected an Energy Shield. Keep it secret!'); return;
    case 's7': p.reflector++; note(p, 'You collected a Reflector. Keep it secret!'); return;
    case 's8': case 's9': case 's10':
      // Credit-changing actions wait until that student has finished their calculations.
      if (gate(g, [p.id], { type: 'act', pid: p.id, t })) return 'wait';
      return doCash(g, p, t);
    case 's11':
      if (gate(g, players(g).map(q => q.id), { type: 'act', pid: p.id, t })) return 'wait';
      return doCash(g, p, t);
  }
}
function doCash(g, p, t){
  if (t === 's8') {
    const c = p.cash; p.stats.lost += c; p.stats.lostMeteor += c; setCash(p, 0);
    addHist(g, 'meteor', p.name + ' was hit by a Meteor Strike' + (c ? ' and lost ' + fmt(c) + ' CC' : ' (no credits to lose)'), c ? '−' + fmt(c) : '', undefined, { t: 'meteor', who: p.name, amt: c });
  } else if (t === 's9') {
    const b = p.cash; setCash(p, b * 2); p.stats.hyper += b; addTask(g, p, 'mul', b, 2, b * 2);
    addHist(g, 'hyper', p.name + '’s Hyperdrive Boost doubled their credits', b ? '+' + fmt(b) : '', undefined, { t: 'hyper', who: p.name, amt: b });
  } else if (t === 's10') {
    const c = p.cash; p.bank += c; p.stats.bankedTotal += c; setCash(p, 0);
    addHist(g, 'vault', p.name + (c ? ' banked ' + fmt(c) + ' CC in the Galactic Vault' : ' visited the Galactic Vault with nothing to bank'), c ? fmt(c) : '', undefined, { t: 'vault', who: p.name, amt: c });
  } else if (t === 's11') {
    let n = 0; const donors = [];
    for (const q of players(g)) {
      if (q.id === p.id || q.cash < 100) continue;
      const b = q.cash; setCash(q, b - 100); q.stats.lost += 100; q.stats.lostBH += 100; q.stats.bhRetained += q.cash; addTask(g, q, 'sub', b, 100, b - 100); n++; donors.push(q.name);
      addHist(g, 'loss', q.name + ' lost 100 CC to the Black Hole', '−100');
    }
    if (n) { p.stats.bhGain += n * 100; gain(g, p, n * 100); }
    addHist(g, 'blackhole', p.name + '’s Black Hole collected ' + fmt(n * 100) + ' CC from ' + n + (n === 1 ? ' player' : ' players'), n ? '+' + fmt(n * 100) : '', undefined, { t: 'bh', who: p.name, total: n * 100, donors });
  }
}

function chooseTarget(g, tid){
  const st = g.step;
  if (!st || st.kind !== 'target') return err('No target is needed right now.');
  const actor = g.players[st.actor], target = g.players[tid];
  if (!actor || !target || !validTargets(g, actor, st.type).includes(tid)) return err('That student can’t be targeted.');
  if (st.type === 's3') {
    target.stats.supplyIn += 1000;
    gain(g, target, 1000);
    addHist(g, 'supply', actor.name + ' sent a 1,000 CC Supply Drop to ' + target.name, '1,000', undefined, { t: 'supply', from: actor.name, to: target.name, amt: 1000 });
    g.step = null; runActs(g); return ok();
  }
  target.stats.targeted++; actor.stats.attacksMade++;
  addHist(g, 'attack', actor.name + ' targets ' + target.name + ' with ' + SPECIAL[st.type]);
  g.step = { kind: 'defence', type: st.type, attacker: actor.id, victim: tid, reflected: 0, id: uid(), deadline: deadline(g) };
  return ok();
}
function deadline(g){ return g.settings.timer ? Date.now() + g.settings.timer * 1000 : 0; }

function defend(g, pid, choice){
  const st = g.step;
  if (!st || st.kind !== 'defence' || st.victim !== pid) return err('You have nothing to defend right now.');
  const V = g.players[st.victim], A = g.players[st.attacker], name = SPECIAL[st.type];
  if (choice === 'shield') {
    if (V.shield < 1) return err('You don’t have an Energy Shield.');
    V.shield--; V.stats.shieldsUsed++; addHist(g, 'shield', V.name + ' used an Energy Shield. ' + A.name + '’s ' + name + ' was blocked.', '', undefined, { t: 'shield', who: V.name, attacker: A.name, atk: name });
    g.step = null; runActs(g); return ok();
  }
  if (choice === 'reflect') {
    if (st.type === 's4') return err('A Reflector can’t be used against Quantum Swap.');
    if (V.reflector < 1) return err('You don’t have a Reflector.');
    V.reflector--; V.stats.reflectorsUsed++; addHist(g, 'reflect', V.name + ' used a Reflector. ' + A.name + '’s ' + name + ' bounced back!', '', undefined, { t: 'reflect', who: V.name, attacker: A.name, atk: name });
    st.attacker = V.id; st.victim = A.id; st.reflected++; st.id = uid(); st.deadline = deadline(g);
    return ok();
  }
  return applyAttack(g);
}
function defenceTimeout(g, id){
  if (!g.step || g.step.kind !== 'defence' || g.step.id !== id) return err('stale');
  return applyAttack(g);
}
function forceProceed(g){
  if (!g.step || g.step.kind !== 'defence') return err('Nothing to proceed with.');
  return applyAttack(g);
}

function applyAttack(g){
  const st = g.step;
  if (gate(g, [st.attacker, st.victim], { type: 'attack', st })) return ok();
  const A = g.players[st.attacker], V = g.players[st.victim];
  if (st.type === 's1') {
    const amt = V.cash; setCash(V, 0); V.stats.lost += amt; V.stats.lostHeist += amt; if (amt) V.stats.robbed++;
    if (amt) { const b = A.cash; setCash(A, b + amt); A.stats.stolen += amt; A.stats.stolenCount++; addTask(g, A, 'add', b, amt, b + amt); }
    addHist(g, 'heist', amt ? A.name + ' stole ' + fmt(amt) + ' CC from ' + V.name : A.name + '’s Starship Heist found ' + V.name + ' with no credits', amt ? fmt(amt) : '', undefined, { t: 'heist', thief: A.name, victim: V.name, amt });
  } else if (st.type === 's2') {
    const amt = V.cash; V.stats.lost += amt; V.stats.lostNova += amt; V.stats.stasis++; setCash(V, 0); V.stasisLeft = 3; V.stasisUsed = true;
    addHist(g, 'stasis', V.name + ' was hit by ' + A.name + '’s Nova Blast' + (amt ? ', lost ' + fmt(amt) + ' CC and' : '') + ' enters Stasis for 3 selections', amt ? '−' + fmt(amt) : '', undefined, { t: 'nova', victim: V.name, attacker: A.name });
  } else if (st.type === 's4') {
    const a = A.cash, b = V.cash; setCash(A, b); setCash(V, a);
    A.stats.lost += Math.max(0, a - b); V.stats.lost += Math.max(0, b - a);
    A.stats.swapLoss += Math.max(0, a - b); V.stats.swapLoss += Math.max(0, b - a); A.stats.swapGain += Math.max(0, b - a); V.stats.swapGain += Math.max(0, a - b);
    addHist(g, 'swap', A.name + ' swapped current credits with ' + V.name + ': ' + A.name + ' now has ' + fmt(b) + ' CC, ' + V.name + ' now has ' + fmt(a) + ' CC', fmt(a) + ' ↔ ' + fmt(b), undefined, { t: 'swap', a: A.name, b: V.name, av: a, bv: b });
  }
  g.step = null; runActs(g); return ok();
}

function finishPick(g){
  for (const id of g.stasisSet) {
    const p = g.players[id]; if (!p) continue;
    p.stasisLeft = Math.max(0, p.stasisLeft - 1);
    if (p.stasisLeft === 0) addHist(g, 'return', p.name + ' returned from Stasis');
  }
  g.stasisSet = [];
  if (g.picked.length >= 49) { g.finishing = true; g.phase = 'awards'; clearTasks(g); }
  else if (g.lastFlag === 'picked') g.finishing = true;
}

// ---------- end of game ----------
function endGame(g, choice){
  if (g.phase !== 'play') return err('The game isn’t running.');
  if (choice === 'last') { if (g.step || g.acts.length) return err('Finish the current action first.'); g.lastFlag = true; return ok(); }
  if (choice === 'cancel') { if (g.lastFlag === true) g.lastFlag = false; return ok(); }
  if (choice === 'awards') {
    if (g.step || g.acts.length) return err('Finish the current action first.');
    if (g.lastFlag === true) return err('Pick the final coordinate first.');
    g.phase = 'awards'; g.autoCalc = true; clearTasks(g); return ok();
  }
  return err('Unknown choice.');
}
function totalOf(p){ return p.cash + p.bank; }
function pickWinner(cands, m, sec){
  const best = cands.slice().sort((a, b) => (m(b.stats, b) - m(a.stats, a)) || (sec(b.stats, b) - sec(a.stats, a)));
  const top = best.filter(p => m(p.stats, p) === m(best[0].stats, best[0]) && sec(p.stats, p) === sec(best[0].stats, best[0]));
  return top[Math.floor(Math.random() * top.length)];
}
function computeAwards(g){
  if (g.phase !== 'awards') return err('Not at the awards yet.');
  if (g.awards) return ok();
  const results = [], won = new Set(), all = players(g);
  const champ = pickWinner(all, (st, p) => totalOf(p), (st, p) => p.bank);
  if (champ) { won.add(champ.id); results.push({ id: 'champion', title: 'Galactic Champion', crit: 'Highest total wealth (current credits + banked credits)', name: champ.name, detail: fmt(totalOf(champ)) + ' CC total wealth' }); }
  // Three more awards are drawn at random. Nobody wins twice; an award nobody earned is skipped.
  let n = 0;
  for (const k of shuffle(Object.keys(AWARDS))) {
    if (n >= 3) break;
    const cands = all.filter(p => !won.has(p.id)); if (!cands.length) break;
    const d = AWARDS[k], w = pickWinner(cands, d.m, d.sec);
    if (d.m(w.stats, w) <= 0) continue;
    won.add(w.id); n++;
    results.push({ id: k, title: d.title, crit: d.crit, name: w.name, detail: d.text(d.m(w.stats, w)) });
  }
  g.awards = { results };
  return ok();
}
function rankings(g){
  const rows = players(g).map(p => ({ name: p.name, cash: p.cash, bank: p.bank, total: totalOf(p) }))
    .sort((a, b) => b.total - a.total || b.bank - a.bank || a.name.localeCompare(b.name));
  let r = 0; rows.forEach((x, i) => { if (i === 0 || x.total !== rows[i - 1].total) r = i + 1; x.rank = r; });
  return rows;
}
function summaryOf(p){
  const s = p.stats, lostTotal = s.lostHeist + s.lostNova + s.lostMeteor + s.lostBH + s.swapLoss;
  const gainedTotal = s.collected + s.stolen + s.supplyIn + s.hyper + s.bhGain + s.swapGain;
  return { gained: { total: gainedTotal, collected: s.collected, stolen: s.stolen, supply: s.supplyIn, hyper: s.hyper, blackhole: s.bhGain, swap: s.swapGain },
    banked: s.bankedTotal, lost: { total: lostTotal, heist: s.lostHeist, nova: s.lostNova, meteor: s.lostMeteor, blackhole: s.lostBH, swap: s.swapLoss },
    targeted: s.targeted, attacksMade: s.attacksMade, robbed: s.robbed, thefts: s.stolenCount, zero: s.zeroCount, stasis: s.stasis, shields: s.shieldsUsed, reflectors: s.reflectorsUsed, peak: s.maxCash, comeback: s.comeback,
    final: { cash: p.cash, bank: p.bank, total: totalOf(p) } };
}

// ---------- maths ----------
function working(t){
  const f = fmt, L = [];
  if (t.steps.length === 1) {
    const st = t.steps[0], sym = st.op === 'add' ? '+' : st.op === 'sub' ? '−' : '×';
    L.push(f(t.before) + ' ' + sym + ' ' + f(st.amt));
    if (st.op === 'mul') {
      const th = Math.floor(t.before / 1000) * 1000, rem = t.before - th;
      if (th && rem) { L.push(f(th) + ' × 2 = ' + f(th * 2)); L.push(f(rem) + ' × 2 = ' + f(rem * 2)); L.push(f(th * 2) + ' + ' + f(rem * 2) + ' = ' + f(t.after)); }
    } else if (t.before % 100 === 0 && st.amt % 100 === 0) L.push('In hundreds: ' + t.before / 100 + ' ' + sym + ' ' + st.amt / 100 + ' = ' + t.after / 100);
  } else {
    L.push(t.expr);
    let v = t.before;
    for (const st of t.steps) { const nv = evalSteps(v, [st]); L.push(f(v) + ' ' + (st.op === 'add' ? '+' : st.op === 'sub' ? '−' : '×') + ' ' + f(st.amt) + ' = ' + f(nv)); v = nv; }
  }
  L.push('New balance: ' + f(t.after) + ' CC');
  return L;
}
const CLUES = { add: 'Line up the digits by place value. Add the hundreds first, then the thousands.', sub: 'Take it away place by place. Start with the hundreds digit.', mul: 'Doubling means adding a number to itself. Double the thousands and the hundreds separately, then add.', multi: 'Work from left to right, one step at a time. Write down the running total after each step.' };
function clueFor(t){ const ops = new Set(t.steps.map(x => x.op)); return t.steps.length > 1 ? (ops.has('mul') ? CLUES.multi : ops.size === 1 && ops.has('add') ? 'Add the amounts one at a time, or add all the hundreds first and then the thousands.' : CLUES.multi) : CLUES[t.steps[0].op]; }
function calcAnswer(g, p, value){
  const t = p.tasks[0];
  if (!t) return err('Nothing to calculate.');
  if (t.reveal) return err('Press Continue.');
  const n = Number(String(value == null ? '' : value).replace(/[,\s]/g, ''));
  if (String(value).trim() === '' || !Number.isFinite(n)) return err('Type your answer as a number.');
  if (n === t.after) { const first = t.att === 0; p.tasks.shift(); resumeWait(g); return ok({ correct: true, first }); }
  t.att++;
  if (t.att >= g.settings.attempts) { t.reveal = true; t.work = working(t); }
  else if (g.settings.hints) t.hint = clueFor(t);
  return ok({ correct: false });
}
function calcDismiss(g, p){ const t = p.tasks[0]; if (t && t.reveal) { p.tasks.shift(); resumeWait(g); } return ok(); }

// ---------- views ----------
const names = (g, ids) => ids.map(i => g.players[i] && g.players[i].name).filter(Boolean);
function publicBits(g){
  return { pin: g.pin, phase: g.phase, paused: g.paused, mode: g.mode, picked: g.picked, currentCoord: g.currentCoord,
    queue: names(g, g.queue), stasis: players(g).filter(p => p.stasisLeft > 0).map(p => ({ name: p.name, left: p.stasisLeft })),
    lastFlag: g.lastFlag === true, finishing: g.finishing, awards: g.awards, joined: players(g).length,
    settings: { timer: g.settings.timer, effects: g.settings.effects, sound: g.settings.sound, maths: g.settings.maths, hints: g.settings.hints, attempts: g.settings.attempts, qty: g.settings.qty } };
}
function stepInfo(g){
  const st = g.step; if (!st) return null;
  if (st.kind === 'target') {
    const a = g.players[st.actor];
    return { kind: 'target', actor: a.name, type: SPECIAL[st.type], typeId: st.type, targets: validTargets(g, a, st.type).map(id => ({ pid: id, name: g.players[id].name })) };
  }
  if (st.kind === 'wait') return { kind: 'wait', names: st.ids.map(id => g.players[id] && g.players[id].name).filter(Boolean), id: st.id };
  return { kind: 'defence', victim: g.players[st.victim].name, attacker: g.players[st.attacker].name, type: SPECIAL[st.type], deadline: st.deadline, reflected: st.reflected, id: st.id };
}
// Teacher view: never includes balances or inventory.
function teacherView(g){
  const v = publicBits(g);
  v.role = 'teacher';
  v.players = g.mode === 'list'
    ? g.roster.map(n => { const p = Object.values(g.players).find(q => key(q.name) === key(n)); return { name: n, joined: !!p, pid: p && p.id, connected: !!(p && p.connected), placed: p ? placedCount(p) : 0 }; })
    : players(g).map(p => ({ name: p.name, joined: true, pid: p.id, connected: p.connected, placed: placedCount(p) }));
  v.step = stepInfo(g);
  v.priority = g.queue.length ? names(g, [g.queue[0]])[0] : '';
  v.lastPicked = g.lastFlag === 'picked';
  v.ready = !g.step && !g.acts.length;
  if (g.awards) v.rankings = rankings(g);
  v.histTotal = g.hist.length;
  return v;
}
function studentView(g, p){
  const v = publicBits(g);
  v.role = 'student'; v.pid = p.id; v.name = p.name;
  v.board = p.board; v.locked = p.locked; v.placed = placedCount(p); v.auto = p.auto;
  v.roster = players(g).map(q => q.name);
  const shown = p.tasks.length ? p.tasks[0].before : p.cash;
  v.cash = g.phase === 'awards' ? p.cash : shown; v.bank = p.bank; v.total = v.cash + v.bank;
  v.inv = { shield: p.shield, reflector: p.reflector };
  v.stasisLeft = p.stasisLeft;
  const t = p.tasks[0];
  v.task = t ? { op: t.steps.length === 1 ? t.steps[0].op : 'multi', amt: t.steps[0].amt, steps: t.steps, expr: t.expr, merges: t.merges, before: t.before, att: t.att, max: g.settings.attempts, hint: t.hint, reveal: t.reveal, work: t.work, after: t.reveal ? t.after : null, id: t.id, more: p.tasks.length - 1 } : null;
  const st = g.step;
  v.defence = st && st.kind === 'defence' && st.victim === p.id
    ? { type: SPECIAL[st.type], typeId: st.type, attacker: g.players[st.attacker].name, deadline: st.deadline, canShield: p.shield > 0, canReflect: p.reflector > 0 && st.type !== 's4', reflected: st.reflected, id: st.id } : null;
  v.waitingOnMe = !!(st && st.kind === 'wait' && st.ids.includes(p.id));
  v.actor = st && st.kind === 'target' && st.actor === p.id ? { type: SPECIAL[st.type] } : null;
  v.notices = p.notices.slice(-4);
  if (g.phase === 'awards') v.summary = summaryOf(p);
  return v;
}

module.exports = { skipCalcs, SPECIAL, AWARDS, DEFAULT_QTY, LABEL, createGame, joinPlayer, removePlayer, setBoard, randomBoard, startGame, pickCoordinate, chooseTarget, defend, defenceTimeout, forceProceed, endGame, computeAwards, calcAnswer, calcDismiss, teacherView, studentView, placedCount };
