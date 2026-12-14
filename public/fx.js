// Galactic Fortune: dramatic visual effects for the teacher screen. Pure DOM + Web Animations.
(function () {
'use strict';
const fmt = n => Number(n).toLocaleString('en-AU');
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const layer = document.createElement('div'); layer.id = 'fx'; document.body.appendChild(layer);
const reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
const rnd = Math.random, W = () => window.innerWidth, H = () => window.innerHeight;
let queue = [], busy = false, gen = 0, idleCb = null;
const K = 1.35;   // every effect runs 35% longer than the original timings

function node(html, css, cls) { const d = document.createElement('div'); d.className = cls || 'fxabs'; if (css) d.style.cssText = css; if (html != null) d.innerHTML = html; layer.appendChild(d); return d; }
function an(n, frames, o) { o = Object.assign({ fill: 'both', easing: 'ease-out' }, o); if (o.delay) o.delay *= K; if (o.duration) o.duration *= K; try { return n.animate(frames, o); } catch (e) { return null; } }
function later(fn, ms) { const g = gen; setTimeout(() => { if (g === gen) try { fn(); } catch (e) {} }, ms * K); }
// fade a node in at `at` ms and out after `dur` ms
function show(n, at, dur, from) {
  an(n, [{ opacity: 0, transform: (from || 'translateY(18px) scale(.9)') }, { opacity: 1, transform: 'none', offset: Math.min(.3, 350 / dur) }, { opacity: 1, transform: 'none', offset: 1 - Math.min(.25, 300 / dur) }, { opacity: 0, transform: 'none' }], { delay: at, duration: dur, easing: 'linear' });
}
function title(main, sub, col, at, dur, top) {
  const n = node('<b>' + esc(main) + '</b>' + (sub ? '<span>' + esc(sub) + '</span>' : ''), 'top:' + (top == null ? 7 : top) + '%;color:' + (col || '#ffd25e'), 'fxtxt');
  show(n, at, dur); return n;
}
function dim(total, strength) {
  const d = node('', 'inset:0;background:radial-gradient(circle at 50% 45%,rgba(2,3,14,' + (strength || .55) + '),rgba(2,3,14,' + ((strength || .55) + .2) + '))');
  an(d, [{ opacity: 0 }, { opacity: 1, offset: .1 }, { opacity: 1, offset: .88 }, { opacity: 0 }], { duration: total, easing: 'linear' }); return d;
}
function coin(label, name, css) { return node('<b>' + esc(label) + '</b>' + (name ? '<small>' + esc(name) + '</small>' : ''), css || '', 'fxcoin'); }
function flash(at, dur, col) { const f = node('', 'inset:0;background:' + (col || '#fff')); an(f, [{ opacity: 0 }, { opacity: .85, offset: .2 }, { opacity: 0 }], { delay: at, duration: dur, easing: 'ease-out' }); }
function ring(cx, cy, size, col, at, dur) { const r = node('', 'left:' + (cx - size / 2) + 'px;top:' + (cy - size / 2) + 'px;width:' + size + 'px;height:' + size + 'px;border-radius:50%;border:6px solid ' + col + ';box-shadow:0 0 30px ' + col); an(r, [{ transform: 'scale(.05)', opacity: .9 }, { transform: 'scale(1.6)', opacity: 0 }], { delay: at, duration: dur }); }
function burst(cx, cy, n, label, at, spread) {
  for (let i = 0; i < n; i++) { const a = rnd() * 6.283, d = (spread || 260) * (.4 + rnd() * .8), c = coin(label || '', '', ''); an(c, [{ transform: 'translate(' + cx + 'px,' + cy + 'px) scale(.2)', opacity: 1 }, { transform: 'translate(' + (cx + Math.cos(a) * d) + 'px,' + (cy + Math.sin(a) * d + 80) + 'px) scale(.9) rotate(' + (rnd() * 360) + 'deg)', opacity: 0 }], { delay: at + rnd() * 120, duration: 1000 + rnd() * 400 }); }
}

const E = {
  bh(f) { const T = 5200, w = W(), h = H(), cx = w / 2, cy = h * .46, R = Math.min(w, h) * .34;
    dim(T, .6);
    const hole = node('<svg viewBox="-100 -100 200 200" width="100%" height="100%"><defs><radialGradient id="fxbh" cx="50%" cy="50%" r="50%"><stop offset=".3" stop-color="#000"/><stop offset=".42" stop-color="#6a3cff"/><stop offset=".6" stop-color="#ff9f43" stop-opacity=".8"/><stop offset="1" stop-color="#ff9f43" stop-opacity="0"/></radialGradient></defs><circle r="98" fill="url(#fxbh)"/><ellipse rx="95" ry="26" fill="none" stroke="#ffd25e" stroke-width="3" opacity=".8" transform="rotate(-20)"/><ellipse rx="78" ry="18" fill="none" stroke="#38e1ff" stroke-width="2" opacity=".7" transform="rotate(25)"/><circle r="34" fill="#000"/></svg>', 'left:' + (cx - R) + 'px;top:' + (cy - R) + 'px;width:' + 2 * R + 'px;height:' + 2 * R + 'px');
    an(hole, [{ transform: 'scale(0) rotate(0deg)', opacity: 0 }, { transform: 'scale(1) rotate(200deg)', opacity: 1, offset: .16 }, { transform: 'scale(1.05) rotate(560deg)', offset: .55 }, { transform: 'scale(1.3) rotate(720deg)', offset: .64 }, { transform: 'scale(1) rotate(900deg)', offset: .76 }, { transform: 'scale(0) rotate(1300deg)', opacity: 0 }], { duration: T, easing: 'linear' });
    title('BLACK HOLE', f.who + ' opens a black hole', '#b58cff', 300, 2800);
    const donors = f.donors || [], n = Math.min(donors.length, 30);
    for (let i = 0; i < n; i++) { const a = rnd() * 6.283, dist = R * 1.2 + rnd() * Math.max(w, h) * .45, x = Math.max(30, Math.min(w - 30, cx + Math.cos(a) * dist)), y = Math.max(30, Math.min(h - 30, cy + Math.sin(a) * dist)), c = coin('−100', i < 14 ? donors[i] : '');
      an(c, [{ transform: 'translate(' + x + 'px,' + y + 'px) scale(1)', opacity: 0 }, { opacity: 1, offset: .12 }, { transform: 'translate(' + cx + 'px,' + cy + 'px) scale(.1) rotate(540deg)', opacity: .9 }], { delay: 900 + i * (1700 / Math.max(n, 1)), duration: 1100, easing: 'cubic-bezier(.55,0,.95,.45)' }); }
    for (let i = 0; i < 16; i++) { const c = coin('+'); const ex = w / 2 + (rnd() - .5) * 240;
      an(c, [{ transform: 'translate(' + cx + 'px,' + cy + 'px) scale(.2)', opacity: 0 }, { opacity: 1, offset: .15 }, { transform: 'translate(' + ex + 'px,' + (h * .84) + 'px) scale(1)', opacity: 1 }], { delay: 3300 + i * 70, duration: 800, easing: 'cubic-bezier(.3,.6,.3,1)' }); }
    const win = node('<b>' + esc(f.who) + '</b><span>collects ' + fmt(f.total) + ' CC</span>', 'left:0;right:0;bottom:4%;color:#ffd25e', 'fxtxt'); show(win, 3300, 1700); return T; },
  shield(f) { const T = 3000, w = W(), h = H(), S = Math.min(w, h) * .6; dim(T, .45);
    const sh = node('<svg viewBox="-100 -100 200 200" width="100%" height="100%"><defs><radialGradient id="fxsh"><stop offset="0" stop-color="#5be7ff" stop-opacity=".15"/><stop offset="1" stop-color="#5be7ff" stop-opacity=".55"/></radialGradient></defs><path d="M0 -92 80 -48V10C80 58 44 84 0 98-44 84-80 58-80 10V-48Z" fill="url(#fxsh)" stroke="#aef3ff" stroke-width="5"/><path d="M0 -66 56 -34V8C56 42 30 60 0 70-30 60-56 42-56 8V-34Z" fill="none" stroke="#5be7ff" stroke-width="3" opacity=".8"/><path d="M-22 4 -6 22 26 -16" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></svg>', 'left:' + (w / 2 - S / 2) + 'px;top:' + (h * .46 - S / 2) + 'px;width:' + S + 'px;height:' + S + 'px;filter:drop-shadow(0 0 40px #5be7ff)');
    an(sh, [{ transform: 'scale(.1)', opacity: 0 }, { transform: 'scale(1.15)', opacity: 1, offset: .2 }, { transform: 'scale(1)', offset: .3 }, { transform: 'scale(1.03)', opacity: 1, offset: .7 }, { transform: 'scale(1.5)', opacity: 0 }], { duration: T, easing: 'ease-out' });
    ring(w / 2, h * .46, S * 1.4, '#5be7ff', 450, 900); ring(w / 2, h * .46, S * 1.9, '#aef3ff', 700, 1000);
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283, s = node('', 'left:' + (w / 2) + 'px;top:' + (h * .46) + 'px;width:26px;height:26px;background:#aef3ff;clip-path:polygon(50% 0,100% 100%,0 100%);box-shadow:0 0 12px #5be7ff'); an(s, [{ transform: 'translate(0,0) scale(.3)', opacity: 0 }, { opacity: 1, offset: .7 }, { transform: 'translate(' + Math.cos(a) * S * .9 + 'px,' + Math.sin(a) * S * .9 + 'px) rotate(' + (rnd() * 720) + 'deg) scale(1.2)', opacity: 0 }], { delay: 2100, duration: 800 }); }
    title('ENERGY SHIELD', f.who + ' blocks ' + f.attacker + '’s ' + f.atk, '#5be7ff', 150, 2600, 78); return T; },
  reflect(f) { const T = 3400, w = W(), h = H(), cy = h * .46, mx = w * .55, mh = h * .62; dim(T, .5);
    const m = node('<svg viewBox="0 0 60 200" width="100%" height="100%" preserveAspectRatio="none"><defs><linearGradient id="fxm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="#8fb0ff"/><stop offset=".6" stop-color="#e6f0ff"/><stop offset="1" stop-color="#5b7cff"/></linearGradient></defs><path d="M12 0H60L48 200H0Z" fill="url(#fxm)" stroke="#fff" stroke-width="3"/><path d="M26 10 18 180" stroke="#fff" stroke-width="6" opacity=".6"/></svg>', 'left:' + (mx - 30) + 'px;top:' + (cy - mh / 2) + 'px;width:60px;height:' + mh + 'px;filter:drop-shadow(0 0 30px #8fb0ff)');
    an(m, [{ transform: 'scaleY(0)', opacity: 0 }, { transform: 'scaleY(1)', opacity: 1 }], { duration: 500 });
    const beam = (col, at, org) => { const b = node('', 'left:0;top:' + (cy - 7) + 'px;width:' + (mx - 20) + 'px;height:14px;border-radius:7px;background:linear-gradient(90deg,transparent,' + col + ');box-shadow:0 0 24px ' + col + ';transform-origin:' + org); an(b, [{ transform: 'scaleX(0)', opacity: 1 }, { transform: 'scaleX(1)', opacity: 1, offset: .75 }, { transform: 'scaleX(1)', opacity: 0 }], { delay: at, duration: 900, easing: 'ease-in' }); };
    beam('#ff6fae', 500, 'left center'); flash(1250, 400, '#cfe0ff'); beam('#5be7ff', 1250, 'right center');
    const t = node('<b>REFLECTED!</b>', 'left:' + (mx + 40) + 'px;top:' + (cy - 60) + 'px;color:#fff;font-size:clamp(30px,6vw,90px)', 'fxtxt'); t.style.right = 'auto'; t.style.textAlign = 'left'; show(t, 1200, 1800, 'scale(.3) rotate(-8deg)');
    title(f.who + ' REFLECTS IT', f.attacker + '’s ' + f.atk + ' bounces back', '#8fb0ff', 150, 3000, 76); return T; },
  heist(f) { const T = 4200, w = W(), h = H(), sx = w * .5, sy = h * .2; dim(T, .45);
    // Timeline: 0-1100 ship flies in | 1100-2700 beam + coins (ship holds still) | 2800-3900 ship leaves, nothing left behind
    const ship = node('<svg viewBox="0 0 120 70" width="100%" height="100%"><defs><linearGradient id="fxs" x1="0" x2="1"><stop offset="0" stop-color="#ffca67"/><stop offset="1" stop-color="#e87936"/></linearGradient></defs><path d="M4 35 40 20H88L116 35 88 50H40Z" fill="url(#fxs)" stroke="#fff3b0" stroke-width="2"/><ellipse cx="62" cy="26" rx="18" ry="9" fill="#5be7ff" opacity=".8"/><path d="M4 35-8 28V42Z" fill="#ff6fae"/></svg>', 'left:' + (sx - 130) + 'px;top:' + (sy - 40) + 'px;width:260px;height:150px;filter:drop-shadow(0 0 24px #ffb92e)');
    an(ship, [{ transform: 'translateX(-' + (w * .7) + 'px)', offset: 0 }, { transform: 'translateX(0)', offset: 1100 / 3900 }, { transform: 'translateX(0) translateY(6px)', offset: 1900 / 3900 }, { transform: 'translateX(0)', offset: 2800 / 3900 }, { transform: 'translateX(' + (w * .8) + 'px)', offset: 1 }], { duration: 3900, easing: 'linear' });
    const beam = node('', 'left:' + (sx - 110) + 'px;top:' + (sy + 90) + 'px;width:220px;height:' + (h * .55) + 'px;background:linear-gradient(180deg,rgba(255,226,138,.6),rgba(255,226,138,.05));clip-path:polygon(40% 0,60% 0,100% 100%,0 100%);transform-origin:top');
    an(beam, [{ opacity: 0, transform: 'scaleY(0)' }, { opacity: 1, transform: 'scaleY(1)', offset: .12 }, { opacity: 1, transform: 'scaleY(1)', offset: .8 }, { opacity: 0, transform: 'scaleY(.9)' }], { delay: 1100, duration: 1600, easing: 'linear' });
    if (f.amt > 0) for (let i = 0; i < 12; i++) { const c = coin(''), x = sx + (rnd() - .5) * 200;
      an(c, [{ transform: 'translate(' + x + 'px,' + (h * .78) + 'px) scale(1)', opacity: 0 }, { opacity: 1, offset: .15 }, { transform: 'translate(' + sx + 'px,' + (sy + 70) + 'px) scale(.2)', opacity: 0 }], { delay: 1250 + i * 75, duration: 600, easing: 'ease-in' }); }
    title('STARSHIP HEIST', f.amt > 0 ? f.thief + ' steals ' + fmt(f.amt) + ' CC from ' + f.victim : f.thief + ' found ' + f.victim + ' with no credits', '#ffb92e', 300, 3700, 72); return T; },
  nova(f) { const T = 3600, w = W(), h = H(), cx = w / 2, cy = h * .46; flash(0, 600, '#fff');
    const frozen = f.frozen !== false;
    const fr = !frozen ? null : node('', 'inset:0;box-shadow:inset 0 0 18vmin 6vmin rgba(130,215,255,.85),inset 0 0 40vmin 10vmin rgba(60,140,255,.35);background:radial-gradient(circle,transparent 45%,rgba(150,225,255,.25))'); if (fr) an(fr, [{ opacity: 0 }, { opacity: 1, offset: .35 }, { opacity: 1, offset: .85 }, { opacity: 0 }], { delay: 300, duration: T - 300, easing: 'linear' });
    for (let i = 0; i < 3; i++) ring(cx, cy, Math.min(w, h) * 1.1, i % 2 ? '#ffd25e' : '#ff8a4d', 100 + i * 220, 1100);
    const st = node('<svg viewBox="-100 -100 200 200" width="100%" height="100%"><g stroke="#fff3b0" stroke-width="7" stroke-linecap="round"><path d="M0-95V95M-95 0H95M-67-67 67 67M-67 67 67-67"/></g><circle r="28" fill="#fff"/></svg>', 'left:' + (cx - 160) + 'px;top:' + (cy - 160) + 'px;width:320px;height:320px;filter:drop-shadow(0 0 40px #ff8a4d)'); an(st, [{ transform: 'scale(0) rotate(0)', opacity: 1 }, { transform: 'scale(1.6) rotate(90deg)', opacity: 1, offset: .35 }, { transform: 'scale(2.4) rotate(140deg)', opacity: 0 }], { duration: 1200 });
    for (let i = 0; i < (frozen ? 18 : 0); i++) { const f2 = node('<svg viewBox="-10 -10 20 20" width="100%" height="100%"><path d="M0-9V9M-8-4.5 8 4.5M-8 4.5 8-4.5" stroke="#d8f3ff" stroke-width="1.6" stroke-linecap="round"/></svg>', 'left:' + (rnd() * w) + 'px;top:-40px;width:' + (24 + rnd() * 30) + 'px;height:' + (24 + rnd() * 30) + 'px'); an(f2, [{ transform: 'translateY(0) rotate(0)', opacity: 0 }, { opacity: .9, offset: .2 }, { transform: 'translateY(' + (h + 80) + 'px) rotate(' + (rnd() * 360) + 'deg)', opacity: .3 }], { delay: 700 + rnd() * 1200, duration: 2200 + rnd() * 600, easing: 'linear' }); }
    title('NOVA BLAST', frozen ? f.victim + ' ENTERS STASIS · hit by ' + f.attacker : f.victim + ' loses their credits · Stasis already used', frozen ? '#7fd1ff' : '#ffb27a', 500, 2900, 72); return T; },
  swap(f) { const T = 3800, w = W(), h = H(), cy = h * .46, R = Math.min(w, h) * .14; dim(T, .5);
    const orb = (col, name, amt, x) => node('<b>' + esc(name) + '</b><span>' + fmt(amt) + ' CC</span>', 'left:' + (x - R) + 'px;top:' + (cy - R) + 'px;width:' + 2 * R + 'px;height:' + 2 * R + 'px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,' + col + ' 60%,#1a0f5c);box-shadow:0 0 50px ' + col + ';color:#fff;text-align:center;display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:Orbitron,sans-serif;text-shadow:0 2px 6px #000;font-size:' + Math.max(12, R * .17) + 'px', 'fxabs');
    const xa = w * .22, xb = w * .78, a = orb('#38e1ff', f.a, f.av, xa), b = orb('#b58cff', f.b, f.bv, xb), dx = xb - xa;
    an(a, [{ transform: 'scale(0)' }, { transform: 'scale(1)', offset: .15 }, { transform: 'translate(' + dx * .5 + 'px,-' + h * .22 + 'px) scale(.8)', offset: .5 }, { transform: 'translate(' + dx + 'px,0) scale(1)', offset: .85 }, { transform: 'translate(' + dx + 'px,0) scale(0)' }], { duration: T - 200, easing: 'ease-in-out' });
    an(b, [{ transform: 'scale(0)' }, { transform: 'scale(1)', offset: .15 }, { transform: 'translate(-' + dx * .5 + 'px,' + h * .22 + 'px) scale(.8)', offset: .5 }, { transform: 'translate(-' + dx + 'px,0) scale(1)', offset: .85 }, { transform: 'translate(-' + dx + 'px,0) scale(0)' }], { duration: T - 200, easing: 'ease-in-out' });
    later(() => { a.querySelector('span').textContent = fmt(f.bv) + ' CC'; b.querySelector('span').textContent = fmt(f.av) + ' CC'; }, 1700);
    title('QUANTUM SWAP', f.a + ' ↔ ' + f.b + ' trade current credits', '#8fb0ff', 250, 3300, 70); return T; },
  hyper(f) { const T = 3000, w = W(), h = H(), cx = w / 2, cy = h * .46; dim(T, .5);
    for (let i = 0; i < 44; i++) { const a = i / 44 * 360, l = node('', 'left:' + cx + 'px;top:' + cy + 'px;width:' + (3 + rnd() * 4) + 'px;height:' + (h * .35) + 'px;background:linear-gradient(180deg,#fff,#ffa04d,transparent);transform-origin:top center;border-radius:4px'); an(l, [{ transform: 'rotate(' + a + 'deg) translateY(' + (h * .05) + 'px) scaleY(.2)', opacity: 0 }, { opacity: 1, offset: .3 }, { transform: 'rotate(' + a + 'deg) translateY(' + (h * .75) + 'px) scaleY(1.6)', opacity: 0 }], { delay: rnd() * 900, duration: 900 + rnd() * 400, iterations: 2, easing: 'ease-in' }); }
    const x2 = node('×2', 'left:0;right:0;top:' + (cy - h * .17) + 'px;text-align:center;font:800 ' + (h * .3) + 'px Orbitron,sans-serif;color:#ffd25e;text-shadow:0 0 50px #ff9f43,0 0 100px #ff6b00'); an(x2, [{ transform: 'scale(.1)', opacity: 0 }, { transform: 'scale(1.3)', opacity: 1, offset: .25 }, { transform: 'scale(1)', opacity: 1, offset: .35 }, { transform: 'scale(1)', opacity: 1, offset: .85 }, { transform: 'scale(1.6)', opacity: 0 }], { delay: 300, duration: T - 400, easing: 'ease-out' });
    title('HYPERDRIVE BOOST', f.who + '’s credits double' + (f.amt ? ' · +' + fmt(f.amt) + ' CC' : ''), '#ffa04d', 200, 2600, 72); return T; },
  vault(f) { const T = 3000, w = W(), h = H(), cx = w / 2, cy = h * .46, R = Math.min(w, h) * .27; dim(T, .5);
    for (let i = 0; i < 12; i++) { const c = coin(''), x = cx + (rnd() - .5) * R; an(c, [{ transform: 'translate(' + x + 'px,-40px)', opacity: 1 }, { transform: 'translate(' + x + 'px,' + cy + 'px) scale(.5)', opacity: 0 }], { delay: i * 70, duration: 800, easing: 'ease-in' }); }
    const d = node('<svg viewBox="-100 -100 200 200" width="100%" height="100%"><circle r="96" fill="#2a3a7a" stroke="#ffd25e" stroke-width="6"/><circle r="80" fill="#14204e" stroke="#8fb0ff" stroke-width="3"/><g id="fxw" stroke="#ffd25e" stroke-width="7" stroke-linecap="round"><path d="M0-52V52M-52 0H52M-37-37 37 37M-37 37 37-37"/></g><circle r="16" fill="#ffd25e"/><g fill="#ffd25e"><circle cx="0" cy="-88" r="5"/><circle cx="0" cy="88" r="5"/><circle cx="-88" cy="0" r="5"/><circle cx="88" cy="0" r="5"/></g></svg>', 'left:' + (cx - R) + 'px;top:' + (cy - R) + 'px;width:' + 2 * R + 'px;height:' + 2 * R + 'px;filter:drop-shadow(0 0 36px #ffd25e)');
    an(d, [{ transform: 'scale(2.2)', opacity: 0 }, { transform: 'scale(2.2)', opacity: 0, offset: .25 }, { transform: 'scale(.95)', opacity: 1, offset: .42 }, { transform: 'scale(1)', opacity: 1, offset: .5 }, { transform: 'scale(1)', opacity: 1, offset: .88 }, { transform: 'scale(1)', opacity: 0 }], { duration: T, easing: 'ease-in' });
    const wh = d.querySelector('#fxw'); if (wh && wh.animate) an(wh, [{ transform: 'rotate(0)' }, { transform: 'rotate(360deg)' }], { delay: 1300, duration: 800 });
    title('GALACTIC VAULT', f.amt > 0 ? f.who + ' banks ' + fmt(f.amt) + ' CC safely' : f.who + ' has nothing to bank', '#ffd25e', 250, 2600, 72); return T; },
  meteor(f) { const T = 2900, w = W(), h = H(), cx = w / 2, cy = h * .5; dim(T, .4);
    const m = node('<div style="position:absolute;right:50%;top:50%;width:46vmin;height:12vmin;margin-top:-6vmin;background:linear-gradient(270deg,#ffb92e,rgba(255,111,53,.5),transparent);transform:rotate(-30deg);transform-origin:right center;border-radius:50%;filter:blur(6px)"></div><div style="position:absolute;left:-7vmin;top:-7vmin;width:14vmin;height:14vmin;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff3b0,#ff9f43 45%,#7a2a00);box-shadow:0 0 60px #ff6b00"></div>', 'left:0;top:0;width:0;height:0');
    an(m, [{ transform: 'translate(' + (cx - w * .5) + 'px,' + (-h * .2) + 'px)', opacity: 0 }, { opacity: 1, offset: .1 }, { transform: 'translate(' + cx + 'px,' + cy + 'px)', opacity: 1, offset: .95 }, { transform: 'translate(' + cx + 'px,' + cy + 'px)', opacity: 0 }], { duration: 900, easing: 'ease-in' });
    flash(850, 500, '#ffd9a0'); ring(cx, cy, Math.min(w, h) * .9, '#ff9f43', 850, 1000); burst(cx, cy, 22, '', 850, Math.min(w, h) * .45);
    an(layer, [{ transform: 'translate(0,0)' }, { transform: 'translate(-14px,10px)' }, { transform: 'translate(12px,-8px)' }, { transform: 'translate(-8px,6px)' }, { transform: 'translate(0,0)' }], { delay: 850, duration: 450, fill: 'none' });
    title('METEOR STRIKE', f.who + (f.amt ? ' loses ' + fmt(f.amt) + ' CC' : ' had no credits to lose'), '#ff9f43', 1000, 1700, 72); return T; },
  supply(f) { const T = 3400, w = W(), h = H(), cx = w / 2, cy = h * .5; dim(T, .4);
    const c = node('<svg viewBox="-60 -110 120 190" width="100%" height="100%"><path d="M-55-40C-55-95 55-95 55-40Z" fill="#ff6fae" stroke="#fff" stroke-width="3"/><path d="M-18-40C-18-90 18-90 18-40" fill="none" stroke="#fff" stroke-width="2"/><path d="M-55-40 -22 22M55-40 22 22M0-40V22" stroke="#fff" stroke-width="2"/><rect x="-26" y="22" width="52" height="40" rx="4" fill="#ffb92e" stroke="#fff3b0" stroke-width="3"/><path d="M-26 42H26M0 22V62" stroke="#a86a00" stroke-width="4"/></svg>', 'left:' + (cx - 100) + 'px;top:' + (cy - 190) + 'px;width:200px;height:320px;filter:drop-shadow(0 0 24px #ffb92e)');
    an(c, [{ transform: 'translate(0,-' + h * .6 + 'px) rotate(-6deg)', opacity: 1 }, { transform: 'translate(0,-' + h * .3 + 'px) rotate(6deg)', offset: .3 }, { transform: 'translate(0,-' + h * .1 + 'px) rotate(-4deg)', offset: .45 }, { transform: 'translate(0,0) rotate(0)', opacity: 1, offset: .6 }, { transform: 'translate(0,0) scale(1.4)', opacity: 0 }], { duration: 2400, easing: 'ease-in-out' });
    burst(cx, cy + 60, 24, '+', 1450, Math.min(w, h) * .4); flash(1450, 400, '#ffe28a');
    title('SUPPLY DROP', f.from + ' sends ' + f.to + ' ' + fmt(f.amt) + ' CC', '#5ef0b0', 1350, 1900, 72); return T; },
  nav(f) { const T = 2800, w = W(), h = H(), cx = w / 2, cy = h * .46, R = Math.min(w, h) * .22; dim(T, .45);
    const c = node('<svg viewBox="-100 -100 200 200" width="100%" height="100%"><circle r="94" fill="#0e1a45" stroke="#38e1ff" stroke-width="6"/><circle r="78" fill="none" stroke="#8fb0ff" stroke-width="2" stroke-dasharray="3 9"/><text y="-62" text-anchor="middle" fill="#fff" font-size="16" font-family="Orbitron,sans-serif">N</text></svg>', 'left:' + (cx - R) + 'px;top:' + (cy - R) + 'px;width:' + 2 * R + 'px;height:' + 2 * R + 'px;filter:drop-shadow(0 0 30px #38e1ff)');
    show(c, 0, T - 200, 'scale(.3)');
    const nd = node('<svg viewBox="-100 -100 200 200" width="100%" height="100%"><path d="M0-80 14 0 0 80-14 0Z" fill="#ffd25e" stroke="#fff" stroke-width="3"/><path d="M0-80 14 0H-14Z" fill="#ff6fae"/></svg>', 'left:' + (cx - R) + 'px;top:' + (cy - R) + 'px;width:' + 2 * R + 'px;height:' + 2 * R + 'px');
    an(nd, [{ transform: 'rotate(0deg) scale(.3)', opacity: 0 }, { opacity: 1, offset: .1 }, { transform: 'rotate(1125deg) scale(1)', opacity: 1, offset: .75 }, { transform: 'rotate(1125deg) scale(1)', opacity: 0 }], { duration: T - 200, easing: 'cubic-bezier(.2,.8,.2,1)' });
    title('NAVIGATION OVERRIDE', f.who + ' chooses the next coordinate', '#38e1ff', 200, 2400, 72); return T; },
  champion(f) { const T = 7000, w = W(), h = H(); dim(T, .5);
    const sp = node('', 'left:' + (w / 2 - w * .2) + 'px;top:0;width:' + w * .4 + 'px;height:100%;background:linear-gradient(180deg,rgba(255,240,170,.45),rgba(255,240,170,0));clip-path:polygon(40% 0,60% 0,100% 100%,0 100%)'); an(sp, [{ opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 1, offset: .9 }, { opacity: 0 }], { duration: T, easing: 'linear' });
    const cols = ['#ffd25e', '#38e1ff', '#ff6fae', '#8b5cff', '#5ef0b0', '#fff'];
    for (let i = 0; i < 110; i++) { const p = node('', 'left:' + (rnd() * w) + 'px;top:-30px;width:' + (8 + rnd() * 8) + 'px;height:' + (14 + rnd() * 10) + 'px;background:' + cols[i % cols.length]); an(p, [{ transform: 'translateY(0) rotate(0)', opacity: 1 }, { transform: 'translateY(' + (h + 60) + 'px) rotate(' + (360 + rnd() * 720) + 'deg) translateX(' + ((rnd() - .5) * 200) + 'px)', opacity: 1 }], { delay: rnd() * 2500, duration: 2800 + rnd() * 1800, easing: 'linear' }); }
    const t = node('<span style="font-size:clamp(18px,3vw,40px);color:#fff;letter-spacing:.3em">GALACTIC CHAMPION</span><b style="font-size:clamp(40px,10vw,150px);background:linear-gradient(180deg,#fff3b0,#ffc83d 55%,#c88a10);-webkit-background-clip:text;background-clip:text;color:transparent;text-shadow:none;filter:drop-shadow(0 0 30px #ffb92e)">' + esc(f.name) + '</b>', 'top:30%', 'fxtxt'); show(t, 500, T - 900, 'scale(.4)'); return T; }
};

const skipBtn = document.createElement('button');
skipBtn.textContent = 'SKIP ▶'; skipBtn.style.cssText = 'position:absolute;right:14px;bottom:14px;pointer-events:auto;display:none;font:700 14px Rajdhani,sans-serif;letter-spacing:.1em;color:#fff;background:rgba(16,26,71,.9);border:1px solid #5b7cff;border-radius:10px;padding:8px 14px;cursor:pointer;z-index:2';
skipBtn.onclick = () => { gen++; layer.innerHTML = ''; layer.appendChild(skipBtn); busy = false; pump(); };
layer.appendChild(skipBtn);
function pump() {
  if (busy) return;
  if (!queue.length) { skipBtn.style.display = 'none'; if (idleCb) try { idleCb(); } catch (e) {} return; }
  busy = true; skipBtn.style.display = 'block'; const f = queue.shift(), g = gen; let ms = 0;
  try { ms = (E[f.t] ? E[f.t](f) : 0) || 0; } catch (e) { ms = 0; }
  setTimeout(() => { if (g !== gen) return; layer.innerHTML = ''; layer.appendChild(skipBtn); busy = false; pump(); }, ms * K + 150);
}
window.GF_FX = {
  push(f) { if (reduce || !E[f.t]) return; if (queue.length >= 3) queue.shift(); queue.push(f); pump(); },
  clear() { gen++; queue = []; busy = false; layer.innerHTML = ''; layer.appendChild(skipBtn); skipBtn.style.display = 'none'; },
  busy() { return busy || queue.length > 0; },
  onIdle(cb) { idleCb = cb; },
  types: Object.keys(E)
};
})();
