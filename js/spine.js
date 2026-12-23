(function () {
'use strict';
var F = window.F, M = F.motion, store = F.store, root = document.documentElement;
var box = F.$('spine'), cv = F.$('spine-canvas'), tip = F.$('spine-tip'), ctx = cv.getContext('2d');
if (!ctx) return;
var N = 48, DT = 1 / 960, DRAG = 2.3, SMOOTH = 62, FLARE = .2;
var src = null, lanes = [], beads = [], at = new Map(), litKey = '';
var W = 0, H = 0, dpr = 1, size = 0, gap = 14, base = 0, thick = 6, xr = 0, xl = 0, xlEnd = 0;
var head = null, tail = null, partKey = '', fontReady = false, seen = true;
var px = -1, py = -1, wasY = -1, inside = false, hot = -1, chosen = -1;
var raf = 0, last = 0, born = 0, carry = 0, hop = 0, hopV = 0;
var ink = '#1b2126', paper = '#e5e8ea', seal = '#a04a4f', acc = new Float32Array(N + 1);

function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function glide(t) { return t <= 0 ? 0 : t >= 1 ? 1 : 1 - (1 + 9 * t) * Math.exp(-9 * t); }
function blend(a, b, t) {
  var x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16);
  if (a.length !== 7 || b.length !== 7 || x !== x || y !== y) return a;
  function ch(s) { return Math.round((x >> s & 255) * t + (y >> s & 255) * (1 - t)); }
  return 'rgb(' + ch(16) + ',' + ch(8) + ',' + ch(0) + ')';
}
function flare(u) { var s = clamp(Math.min(u, 1 - u) / FLARE, 0, 1); return s * s * s * (s * (s * 6 - 15) + 10); }

function adopt() {
  var fresh = !src, groups = Object.keys(F.GMETA), by = Object.create(null);
  src = F.DATA; lanes = []; beads = []; at.clear(); hot = chosen = -1; litKey = '';
  src.forEach(function (d) { (by[d.group] || (by[d.group] = [])).push(d); });
  groups.forEach(function (g) {
    if (!by[g]) return;
    var l = { i: lanes.length, y: new Float32Array(N + 1), v: new Float32Array(N + 1), env: new Float32Array(N + 1), off: 0, open: fresh && M.ok() ? 0 : 1, want: 1, glow: 1, held: false, grabU: .5, pull: 0, side: 0, live: false, due: 0, force: 0, beads: [] };
    lanes.push(l);
    by[g].forEach(function (d, k) {
      var b = { d: d, l: l, k: k, u: FLARE + .01 + (.98 - FLARE * 2) * (k + .5) / by[g].length, on: true, s: 1, a: 1, x: 0, y: 0 };
      at.set(d.id, beads.length); l.beads.push(b); beads.push(b);
    });
  });
  if (fresh) born = 0;
  colours(); layout();
}
function colours() {
  var cs = getComputedStyle(root), seenTone = Object.create(null);
  ink = cs.getPropertyValue('--ink').trim() || ink;
  paper = cs.getPropertyValue('--canvas').trim() || paper;
  seal = cs.getPropertyValue('--seal').trim() || seal;
  beads.forEach(function (b) { var p = b.d.pigment; b.tone = seenTone[p] || (seenTone[p] = cs.getPropertyValue('--p-' + p).trim() || ink); });
}

function part(text, joinLeft) {
  var m = document.createElement('canvas'), c = m.getContext('2d', { willReadFrequently: true }), font = size + 'px Amiri', pad = Math.ceil(size * .35), adv, w, h, img, px32, seenAt, stack, low = [], i, p, id, top, x, col, lo = -1, hi = -1, pass, grown, dots, dc, out;
  c.font = font; adv = c.measureText(text).width;
  w = m.width = Math.ceil((adv + pad * 2) * dpr); h = m.height = Math.ceil(H * dpr);
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.font = font; c.direction = 'rtl'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = ink;
  c.fillText(text, pad, base);
  img = c.getImageData(0, 0, w, h); px32 = img.data;
  col = Math.round((joinLeft ? pad + 2 : pad + adv - 2) * dpr);
  for (i = 0; i < h; i++) if (px32[(i * w + col) * 4 + 3] > 120) { if (lo < 0) lo = i; hi = i; }
  seenAt = new Int32Array(w * h); stack = [];
  for (i = 0; i < w * h; i++) {
    if (seenAt[i] || px32[i * 4 + 3] < 128) continue;
    id = low.length + 1; low.push(0); stack.push(i); seenAt[i] = id;
    while (stack.length) {
      p = stack.pop(); x = p % w; low[id - 1] = Math.max(low[id - 1], Math.floor(p / w));
      if (x > 0 && !seenAt[p - 1] && px32[(p - 1) * 4 + 3] > 127) { seenAt[p - 1] = id; stack.push(p - 1); }
      if (x < w - 1 && !seenAt[p + 1] && px32[(p + 1) * 4 + 3] > 127) { seenAt[p + 1] = id; stack.push(p + 1); }
      if (p >= w && !seenAt[p - w] && px32[(p - w) * 4 + 3] > 127) { seenAt[p - w] = id; stack.push(p - w); }
      if (p < w * (h - 1) && !seenAt[p + w] && px32[(p + w) * 4 + 3] > 127) { seenAt[p + w] = id; stack.push(p + w); }
    }
  }
  for (pass = 0; pass < 2; pass++) {
    grown = seenAt.slice();
    for (i = w; i < w * (h - 1); i++) if (!seenAt[i] && px32[i * 4 + 3]) grown[i] = seenAt[i - 1] || seenAt[i + 1] || seenAt[i - w] || seenAt[i + w];
    seenAt = grown;
  }
  dots = document.createElement('canvas'); dots.width = w; dots.height = h; dc = dots.getContext('2d');
  out = dc.createImageData(w, h);
  for (i = 0; i < w * h; i++) {
    if (!seenAt[i] || low[seenAt[i] - 1] / dpr > base - size * .03) continue;
    out.data[i * 4 + 3] = px32[i * 4 + 3]; px32[i * 4 + 3] = 0;
  }
  c.putImageData(img, 0, 0);
  dc.putImageData(out, 0, 0);
  dc.globalCompositeOperation = 'source-in'; dc.fillStyle = seal; dc.fillRect(0, 0, w, h);
  top = lo < 0 ? base - size * .06 : lo / dpr;
  return { body: m, dots: dots, adv: adv, pad: pad, w: w / dpr, h: h / dpr, y: lo < 0 ? base - size * .03 : (lo + hi + 1) / 2 / dpr, t: lo < 0 ? size * .06 : (hi + 1) / dpr - top };
}
function layout() {
  if (!W || !H || !lanes.length) return;
  var n = lanes.length, key, inset;
  size = Math.round(Math.min(H / 1.36, W * .19));
  base = Math.round(H * .66);
  gap = Math.min(Math.max(10.5, size * .108), H * .62 / n);
  lanes.forEach(function (l, i) { l.off = (i - (n - 1) * .72 - .22) * gap; });
  if (!fontReady) return;
  key = [size, H, dpr, ink, seal].join('|');
  if (key !== partKey) { partKey = key; head = part('\u0641\u0647\u0640', true); tail = part('\u0640\u0631\u0633\u062a', false); thick = clamp((head.t + tail.t) / 2, 2, size * .14); }
  inset = size * .05;
  xr = W - inset - head.adv + 1; xlEnd = inset + tail.adv - 1;
  if (!born) { born = performance.now(); if (M.ok()) lanes.forEach(function (l, i) { l.due = born + 1050 + i * 55; l.force = 5; l.mute = true; }); }
}

function rest(l, u) {
  var e = flare(u), n = lanes.length, line = head.y + (tail.y - head.y) * u;
  return line + (l.i - (n - 1) / 2) * ((head.t + (tail.t - head.t) * u) / n) * (1 - e * l.open) + l.off * l.open * e;
}
function bendAt(l, u) { var j = clamp(u * N, 0, N), a = Math.floor(j), b = Math.min(N, a + 1); return l.y[a] + (l.y[b] - l.y[a]) * (j - a); }
function shape(l) {
  var a = clamp(l.grabU, .06, .94), j, t;
  for (j = 0; j <= N; j++) { t = j / N; l.y[j] = l.pull * (t <= a ? t / a : (1 - t) / (1 - a)); l.v[j] = 0; }
}
function nudge(l, u, force) {
  var c = clamp(u, .08, .92) * N, j, q;
  for (j = 1; j < N; j++) { q = (j - c) / 3.6; l.v[j] += force * 190 * Math.exp(-q * q); }
  l.live = true; hopV -= Math.abs(force) * 7;
  wake();
}
function release(l) {
  if (!l.held) return;
  l.held = false; l.live = true; hopV -= Math.abs(l.pull) * 5;
  ring(l, l.grabU, Math.abs(l.pull) / (gap * 1.2));
  wake();
}
function simulate(l, steps) {
  var c = 2 * N * (4.3 + l.i * .42), k = Math.min(c, 740), y = l.y, v = l.v, s, j, big = 0, fast = 0;
  k *= k;
  for (s = 0; s < steps; s++) {
    for (j = 1; j < N; j++) acc[j] = k * (y[j - 1] - 2 * y[j] + y[j + 1]) - DRAG * v[j] + SMOOTH * (v[j - 1] - 2 * v[j] + v[j + 1]);
    for (j = 1; j < N; j++) { v[j] += acc[j] * DT; y[j] += v[j] * DT; }
  }
  for (j = 1; j < N; j++) { big = Math.max(big, Math.abs(y[j])); fast = Math.max(fast, Math.abs(v[j])); }
  if (big < .06 && fast < 3) { y.fill(0); v.fill(0); l.live = false; }
}

function trace(l, sign, back) {
  var j, k, x, y, nx, ny, u;
  for (j = 0; j <= N; j++) {
    k = back ? N - j : j; u = k / N;
    x = xr + (xl - xr) * u; y = rest(l, u) + (sign ? sign * l.env[k] : l.y[k]);
    if (!j) { if (back) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
    else { ctx.quadraticCurveTo(nx, ny, (nx + x) / 2, (ny + y) / 2); if (j === N) ctx.lineTo(x, y); }
    nx = x; ny = y;
  }
}
function nuqta(x, y, r) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4);
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(-r, -r, r * 2, r * 2, r * .42); else ctx.rect(-r, -r, r * 2, r * 2);
  ctx.restore();
}
function paint(now) {
  raf = 0;
  if (!head || !W) return;
  var calm = !M.ok(), dt = Math.min(.034, Math.max(.001, (now - last) / 1000)), busy = false, steps, k = calm ? 1 : 1 - Math.exp(-dt * 8.5), quick = calm ? 1 : 1 - Math.exp(-dt * 16), age = calm ? 9e9 : now - born, s = glide(age / 1150), g, r0 = clamp(size * .027, 2.5, 4.4), n = lanes.length;
  last = now;
  xl = xr - 26 + (xlEnd - xr + 26) * s;
  if (s < 1) busy = true;
  carry += dt; steps = Math.floor(carry / DT); carry -= steps * DT;
  if (!calm) {
    hopV += (-210 * hop - 15 * hopV) * dt; hop += hopV * dt; hop = clamp(hop, -size * .1, size * .05);
    if (Math.abs(hop) > .05 || Math.abs(hopV) > 1) busy = true; else hop = hopV = 0;
  } else hop = 0;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.lineJoin = 'round'; ctx.lineCap = 'butt';
  g = ctx.createLinearGradient(xr, 0, xl, 0);
  g.addColorStop(0, ink); g.addColorStop(.1, ink); g.addColorStop(.26, blend(ink, paper, .62)); g.addColorStop(.74, blend(ink, paper, .62)); g.addColorStop(.9, ink); g.addColorStop(1, ink);
  lanes.forEach(function (l) {
    var want = age < 420 ? 0 : l.want, j, m = 0, fall = Math.exp(-dt * 7);
    if (want !== l.want) busy = true;
    l.open += (want - l.open) * k;
    if (Math.abs(want - l.open) > .002) busy = true; else l.open = want;
    if (l.due) {
      busy = true;
      if (now >= l.due) { l.due = 0; if (!calm) { nudge(l, .3, l.force); if (!l.mute) ring(l, .3, .7); } l.mute = false; }
    }
    if (l.held) { l.pull += (l.to - l.pull) * quick; shape(l); if (Math.abs(l.to - l.pull) > .05) busy = true; }
    else if (l.live) { if (calm) { l.y.fill(0); l.v.fill(0); l.live = false; } else { simulate(l, steps); busy = true; } }
    for (j = 0; j <= N; j++) { l.env[j] = Math.max(Math.abs(l.held ? 0 : l.y[j]), l.env[j] * fall); if (l.env[j] > m) m = l.env[j]; }
    if (m > .5) { busy = true; ctx.globalAlpha = .075; ctx.fillStyle = ink; ctx.beginPath(); trace(l, 1, false); trace(l, -1, true); ctx.closePath(); ctx.fill(); }
    ctx.globalAlpha = 1; ctx.strokeStyle = g; ctx.lineWidth = Math.max(thick / n + .35, size > 100 ? 1.45 : 1.15) + (l.held ? .5 : 0);
    ctx.beginPath(); trace(l, 0, false); ctx.stroke();
  });
  beads.forEach(function (b, i) {
    var l = b.l, on = b.on && age > 420, pop = calm ? 1 : clamp((age - 620 - (b.u + l.i * .07) * 380) / 420, 0, 1), v = store.visits[b.d.id], near = 0, want, dx, dy, r;
    if (pop < 1) busy = true;
    pop = pop <= 0 ? 0 : 1 + 2.2 * Math.pow(pop - 1, 3) + 1.2 * Math.pow(pop - 1, 2);
    b.x = xr + (xl - xr) * b.u; b.y = rest(l, b.u) + bendAt(l, b.u);
    if (inside && !calm) { dx = (px - b.x) / 34; dy = (py - b.y) / 26; near = Math.exp(-dx * dx - dy * dy) * .55; }
    want = !on ? 0 : i === hot ? 1.75 : i === chosen ? 1.6 : 1 + near;
    b.s += (want - b.s) * quick;
    if (Math.abs(want - b.s) > .004) busy = true; else b.s = want;
    r = (r0 + Math.min(1.3, (v ? v.n : 0) * .1)) * b.s * pop;
    if (r < .15) return;
    nuqta(b.x, b.y, r + 1.7); ctx.fillStyle = paper; ctx.fill();
    nuqta(b.x, b.y, r); ctx.fillStyle = i === chosen ? seal : b.tone; ctx.fill();
  });
  ctx.drawImage(head.body, xr - 1 - head.pad, 0, head.w, head.h);
  ctx.drawImage(tail.body, xl + 1 - tail.adv - tail.pad, 0, tail.w, tail.h);
  ctx.drawImage(head.dots, xr - 1 - head.pad, hop, head.w, head.h);
  ctx.drawImage(tail.dots, xl + 1 - tail.adv - tail.pad, hop * 1.25, tail.w, tail.h);
  if (hot >= 0) placeTip(false);
  if (busy && seen) raf = requestAnimationFrame(paint);
}
function wake() { if (raf || !head || !W || !seen) return; last = performance.now() - 16; raf = requestAnimationFrame(paint); }
function resize() {
  W = cv.clientWidth; H = cv.clientHeight; dpr = Math.min(2.5, window.devicePixelRatio || 1);
  if (!W || !H) return;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  layout();
  if (head) { cancelAnimationFrame(raf); last = performance.now() - 16; paint(performance.now()); }
}

var tipX = 0, tipY = 0, tipW = 0, tipH = 0;
function placeTip(snap) {
  var b = beads[hot], x, y;
  if (!b) return;
  x = Math.round(clamp(b.x - tipW / 2, 0, W - tipW)); y = Math.round(rest(b.l, b.u) - tipH - 16);
  if (y < -14) y = Math.round(rest(b.l, b.u) + 18);
  if (!snap && x === tipX && y === tipY) return;
  tipX = x; tipY = y;
  if (snap) tip.style.transition = 'none';
  tip.style.transform = 'translate(' + x + 'px,' + y + 'px)';
  if (snap) { void tip.offsetWidth; tip.style.transition = ''; }
}

var audio = null, bus = null, notes = Object.create(null), RAST = [0, 200, 350, 500, 700, 900, 1050], rungAt = 0;
function tone(deg) {
  if (notes[deg]) return notes[deg];
  var sr = audio.sampleRate, f = 98 * Math.pow(2, Math.floor(deg / 7) + RAST[deg % 7] / 1200), span = sr / f - .5, p = Math.floor(span), fr = span - p, len = Math.round(sr * 1.9), buf = audio.createBuffer(1, len, sr), d = buf.getChannelData(0), seed = new Float32Array(p + 2), nip = Math.round(p * .19), hold = Math.pow(.001, 1 / (f * clamp(3.1 - deg * .05, 1.3, 3))), j, a, b;
  for (j = 0; j < p + 2; j++) seed[j] = Math.random() * 2 - 1;
  for (a = 0; a < 3; a++) for (j = 1; j < p + 2; j++) seed[j] = seed[j] * .55 + seed[j - 1] * .45;
  for (j = 0; j < p + 2; j++) d[j] = seed[j] - (j >= nip ? seed[j - nip] * .85 : 0);
  for (j = p + 2; j < len; j++) { a = (d[j - p] + d[j - p - 1]) * .5; b = (d[j - p - 1] + d[j - p - 2]) * .5; d[j] = hold * (a + (b - a) * fr); }
  for (j = 0; j < 40; j++) d[j] *= j / 40;
  for (j = 0; j < 4000; j++) d[len - 1 - j] *= j / 4000;
  return (notes[deg] = buf);
}
function body() {
  var warm = audio.createBiquadFilter(), wood = audio.createBiquadFilter(), air = audio.createBiquadFilter(), room = audio.createConvolver(), wet = audio.createGain(), press = audio.createDynamicsCompressor(), len = Math.round(audio.sampleRate * 1.3), ir = audio.createBuffer(2, len, audio.sampleRate), c, j, d;
  for (c = 0; c < 2; c++) { d = ir.getChannelData(c); for (j = 0; j < len; j++) d[j] = (Math.random() * 2 - 1) * Math.pow(1 - j / len, 3.6); }
  bus = audio.createGain(); bus.gain.value = .34;
  warm.type = 'peaking'; warm.frequency.value = 125; warm.Q.value = 1.1; warm.gain.value = 6;
  wood.type = 'peaking'; wood.frequency.value = 410; wood.Q.value = 1.4; wood.gain.value = 4;
  air.type = 'lowpass'; air.frequency.value = 4600;
  room.buffer = ir; wet.gain.value = .16;
  bus.connect(warm); warm.connect(wood); wood.connect(air); air.connect(press); air.connect(room); room.connect(wet); wet.connect(press); press.connect(audio.destination);
}
function ready() {
  var C = window.AudioContext || window.webkitAudioContext;
  if (!store.sound || !C) return false;
  if (!audio) { audio = new C(); body(); }
  if (audio.state === 'suspended') audio.resume();
  return audio.state === 'running';
}
function ring(l, u, force) {
  var now = performance.now(), s, vol, pan, k = 0, best = 9;
  if (!store.sound || !audio || audio.state !== 'running' || now - rungAt < 9) return;
  rungAt = now;
  l.beads.forEach(function (b) { var d = Math.abs(b.u - u); if (d < best) { best = d; k = b.k; } });
  s = audio.createBufferSource(); s.buffer = tone(clamp((lanes.length - 1 - l.i) * 3 + k, 0, 34));
  vol = audio.createGain(); vol.gain.value = .25 + .75 * clamp(force, 0, 1);
  s.connect(vol);
  if (audio.createStereoPanner) { pan = audio.createStereoPanner(); pan.pan.value = clamp((.5 - u) * .9, -.6, .6); vol.connect(pan); pan.connect(bus); } else vol.connect(bus);
  s.start();
}
function strum(force, mute) {
  var now = performance.now();
  lanes.forEach(function (l, i) { if (l.want) { l.due = now + 1 + i * 46; l.force = force; l.mute = !!mute; } });
  wake();
}

function aim() {
  var best = Infinity, lane = null, u, i, next = -1, d;
  if (px >= xl - 14 && px <= xr + 14) {
    u = clamp((px - xr) / (xl - xr), 0, 1);
    lanes.forEach(function (l) { if (!l.want) return; d = Math.abs(rest(l, clamp(u, FLARE, 1 - FLARE)) - py); if (d < best) { best = d; lane = l; } });
    if (lane) for (best = Infinity, i = 0; i < beads.length; i++) if (beads[i].l === lane && beads[i].on) { d = Math.abs(beads[i].x - px); if (d < best) { best = d; next = i; } }
  }
  return next;
}
function point(e) {
  if (!head || !beads.length) return;
  var r = cv.getBoundingClientRect(), was = hot, first = !inside, u, limit = gap * 1.2, b;
  px = e.clientX - r.left; wasY = first ? e.clientY - r.top : py; py = e.clientY - r.top; inside = true;
  u = (px - xr) / (xl - xr);
  hot = aim();
  if (M.ok()) lanes.forEach(function (l) {
    if (u < .03 || u > .97 || l.open < .5) { release(l); l.side = 0; return; }
    var y = rest(l, u), d = py - y, side = d < 0 ? -1 : 1;
    if (!l.held && !first && l.side && side !== l.side) { l.held = true; l.grabU = u; l.pull = bendAt(l, u); l.to = d; }
    l.side = side;
    if (!l.held) return;
    l.grabU = u; l.to = clamp(d, -limit, limit);
    if (Math.abs(d) >= limit) { l.pull = Math.abs(l.pull) < limit * .55 ? l.to * .8 : l.pull; shape(l); release(l); }
  });
  if (hot !== was) {
    if (hot >= 0) {
      b = beads[hot];
      if (was >= 0 && beads[was].l === b.l && !b.l.held && M.ok()) { nudge(b.l, b.u, 2.6); ring(b.l, b.u, .45); }
      F.setText(tip, F.L(b.d)); tipW = tip.offsetWidth; tipH = tip.offsetHeight;
      placeTip(was < 0); box.classList.add('is-live');
    } else box.classList.remove('is-live');
  }
  wake();
}
function leave() {
  lanes.forEach(function (l) { release(l); l.side = 0; });
  inside = false; hot = -1; box.classList.remove('is-live'); wake();
}

cv.addEventListener('pointermove', point, { passive: true });
cv.addEventListener('pointerdown', function (e) {
  ready(); point(e);
  if (hot >= 0 && M.ok()) { nudge(beads[hot].l, beads[hot].u, 5); ring(beads[hot].l, beads[hot].u, .9); }
}, { passive: true });
cv.addEventListener('pointerleave', leave);
cv.addEventListener('pointercancel', leave);
addEventListener('pointerdown', function () { if (store.sound) ready(); }, { passive: true });
addEventListener('keydown', function () { if (store.sound) ready(); });
cv.addEventListener('click', function (e) {
  point(e);
  if (hot < 0) { strum(7); return; }
  var row = F.rows[beads[hot].d.id], seek = F.$('seek');
  if (!row) return;
  if (F.eng) F.disengage(true);
  if (F.order().indexOf(row) === -1) {
    seek.value = '';
    if (store.tab !== 'all') F.setTab('all'); else F.render({ resetActive: true });
  }
  F.setActive(row, {});
});
new MutationObserver(function () { if (lanes.length) { colours(); resize(); } }).observe(root, { attributes: true, attributeFilter: ['data-theme', 'data-density'] });
var mq = matchMedia('(prefers-color-scheme: dark)');
if (mq.addEventListener) mq.addEventListener('change', function () { if (lanes.length) { colours(); resize(); } });
if ('ResizeObserver' in window) new ResizeObserver(resize).observe(cv); else addEventListener('resize', resize);
if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { seen = en[en.length - 1].isIntersecting; if (seen) wake(); }).observe(cv);
function fontDone() { fontReady = true; resize(); }
if (document.fonts && document.fonts.load) document.fonts.load('100px Amiri', '\u0641\u0647\u0631\u0633\u062a').then(fontDone, fontDone); else fontDone();

F.spine = {
  sync: function (order) {
    if (src !== F.DATA) adopt();
    var ids = null, key;
    if (order) { ids = Object.create(null); order.forEach(function (r) { if (r.d) ids[r.d.id] = 1; }); }
    lanes.forEach(function (l) { l.want = 0; });
    beads.forEach(function (b) { b.on = !ids || !!ids[b.d.id]; if (b.on) b.l.want = 1; });
    key = beads.map(function (b) { return b.on ? 1 : 0; }).join('');
    if (litKey && key !== litKey && M.ok()) lanes.forEach(function (l) { if (l.want) nudge(l, .5, 2.2); });
    litKey = key;
    F.spine.mark(F.getActive(), true);
  },
  mark: function (r, quiet) {
    var i = r && r.d ? at.get(r.d.id) : undefined, next = i === undefined ? -1 : i;
    if (next !== chosen && next >= 0 && !quiet && M.ok()) { nudge(beads[next].l, beads[next].u, 4); ring(beads[next].l, beads[next].u, .5); }
    chosen = next;
    wake();
  },
  wakeSound: function () { if (ready() || audio) setTimeout(function () { strum(6); }, 140); }
};
resize();
})();
