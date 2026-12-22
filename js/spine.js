(function () {
'use strict';
var F = window.F, M = F.motion, store = F.store, root = document.documentElement;
var box = F.$('spine'), cv = F.$('spine-canvas'), tip = F.$('spine-tip'), ctx = cv.getContext('2d');
if (!ctx) return;
var TAU = Math.PI * 2, REACH = 11, GROW = 460;
var src = null, list = [], at = new Map(), cuts = [], n = 0, W = 0, H = 0, dpr = 1, foot = 0, pitch = 10;
var X, top, thick, amp, when, grip, fade, lit, tint = [], line = '#222', mark = '#b8402f';
var px = -1, py = 0, hot = -1, chosen = -1, raf = 0, last = 0, born = 0;

function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function adopt() {
  var rank = Object.create(null), i;
  src = F.DATA;
  Object.keys(F.GMETA).forEach(function (k, j) { rank[k] = j; });
  list = src.slice().sort(function (a, b) { return rank[a.group] - rank[b.group] || a.folio - b.folio; });
  n = list.length; at.clear();
  X = new Float32Array(n); top = new Float32Array(n); thick = new Float32Array(n);
  amp = new Float32Array(n); when = new Float64Array(n); grip = new Float32Array(n);
  fade = new Float32Array(n); lit = new Uint8Array(n).fill(1);
  hot = chosen = -1; born = performance.now();
  for (i = 0; i < n; i++) {
    at.set(list[i].id, i);
    fade[i] = .8; amp[i] = M.ok() ? 2.6 : 0; when[i] = born + 260 + delay(i);
  }
  layout(); ink();
}
function delay(i) { return n > 1 ? i / (n - 1) * 380 : 0; }
function layout() {
  if (!n || !W) return;
  var i, x = 0, gap, rtl = root.dir === 'rtl', t, v, breaks = 0, c;
  foot = H - 26; cuts = [];
  for (i = 1; i < n; i++) if (list[i].group !== list[i - 1].group) breaks++;
  gap = breaks ? Math.min(22, W * .16 / breaks) : 0;
  pitch = (W - gap * breaks) / n;
  for (i = 0; i < n; i++) {
    if (i && list[i].group !== list[i - 1].group) { cuts.push(i); x += gap; }
    c = x + pitch / 2; x += pitch;
    X[i] = rtl ? W - c : c;
    t = n > 1 ? i / (n - 1) : 0;
    v = store.visits[list[i].id];
    top[i] = 7 + (foot - 7) * .56 * Math.pow(t, 1.35);
    thick[i] = Math.max(.8, Math.min(pitch * .42, 3 - 1.7 * t + Math.min(1, (v ? v.n : 0) * .08)));
    grip[i] = (top[i] + foot) / 2;
  }
  cuts.push(n);
}
function ink() {
  var cs = getComputedStyle(root), seen = Object.create(null);
  tint = list.map(function (d) { return seen[d.pigment] || (seen[d.pigment] = cs.getPropertyValue('--p-' + d.pigment).trim() || '#888'); });
  line = cs.getPropertyValue('--ink').trim() || line;
  mark = cs.getPropertyValue('--seal').trim() || mark;
}
function gem(x, y, r) { ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.closePath(); ctx.fill(); }
function bend() { return hot < 0 || px < 0 || !M.ok() ? 0 : clamp(px - X[hot], -REACH, REACH); }
function string(i, off) {
  ctx.beginPath(); ctx.moveTo(X[i], top[i]);
  ctx.quadraticCurveTo(X[i] + off * 2, grip[i], X[i], foot);
}
function paint(now) {
  var still = true, calm = !M.ok(), k = calm ? 1 : 1 - Math.exp(-Math.min(.05, (now - last) / 1000) * 14), i, a, age, t, off, want, g, full, from = 0;
  last = now;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.lineCap = 'round';
  for (i = 0; i < n; i++) {
    t = n > 1 ? i / (n - 1) : 0; off = 0; a = 0; full = top[i];
    if (!calm) {
      g = clamp((now - born - delay(i)) / GROW, 0, 1);
      if (g < 1) { still = false; g = 1 - Math.pow(1 - g, 3); top[i] = foot + (full - foot) * g; }
      age = (now - when[i]) / 1000;
      if (age < 0) still = false;
      else if (amp[i] > 0) {
        a = amp[i] * Math.exp(-age * (2.4 + t * 2.2));
        if (a < .12) { amp[i] = 0; a = 0; }
        else { off = a * Math.cos(age * TAU * (7.5 + t * 5)); still = false; }
      }
    }
    if (i === hot) { off = bend(); a = 0; }
    want = !lit[i] ? .16 : i === hot || i === chosen ? 1 : .8;
    fade[i] += (want - fade[i]) * k;
    if (Math.abs(want - fade[i]) > .01) still = false;
    ctx.strokeStyle = ctx.fillStyle = tint[i];
    if (a > .8) {
      ctx.globalAlpha = fade[i] * .16;
      ctx.beginPath(); ctx.moveTo(X[i], top[i]);
      ctx.quadraticCurveTo(X[i] + a * 2, grip[i], X[i], foot);
      ctx.quadraticCurveTo(X[i] - a * 2, grip[i], X[i], top[i]);
      ctx.fill();
    }
    ctx.globalAlpha = fade[i];
    ctx.lineWidth = thick[i];
    string(i, off); ctx.stroke();
    gem(X[i], top[i], Math.min(3.6, Math.max(1.6, pitch * .28)));
    top[i] = full;
  }
  ctx.globalAlpha = 1; ctx.fillStyle = line;
  cuts.forEach(function (to) {
    var p = X[from], q = X[to - 1], half = Math.min(6, pitch / 2);
    ctx.fillRect(Math.min(p, q) - half, foot, Math.abs(q - p) + half * 2, 2.5);
    from = to;
  });
  if (chosen >= 0) { ctx.fillStyle = mark; gem(X[chosen], foot + 1.2, 5.5); }
  raf = still ? 0 : requestAnimationFrame(paint);
}
function wake() { if (raf || !n || !W) return; last = performance.now() - 16; raf = requestAnimationFrame(paint); }
function size() {
  W = cv.clientWidth; H = cv.clientHeight; dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  layout();
  if (n && W) { cancelAnimationFrame(raf); raf = 0; last = performance.now() - 16; paint(performance.now()); }
}

var audio = null, out = null, notes = Object.create(null), RAST = [0, 200, 350, 500, 700, 900, 1050], ringAt = 0;
function tone(i) {
  var s = i % 28, f, len, period, buf, data, j, sr;
  if (notes[s]) return notes[s];
  sr = audio.sampleRate;
  f = 130.81 * Math.pow(2, Math.floor(s / 7) + RAST[s % 7] / 1200);
  period = Math.max(2, Math.round(sr / f)); len = Math.round(sr * 1.3);
  buf = audio.createBuffer(1, len, sr); data = buf.getChannelData(0);
  for (j = 0; j < period; j++) data[j] = Math.random() * 2 - 1;
  for (j = 1; j < period; j++) data[j] = (data[j] + data[j - 1]) * .5;
  for (j = period; j < len; j++) data[j] = (data[j - period] + data[Math.max(0, j - period - 1)]) * .4975;
  for (j = 0; j < 2000; j++) data[len - 1 - j] *= j / 2000;
  return (notes[s] = buf);
}
function ready() {
  var C = window.AudioContext || window.webkitAudioContext;
  if (!store.sound || !C) return false;
  if (!audio) { audio = new C(); out = audio.createGain(); out.gain.value = .16; out.connect(audio.destination); }
  if (audio.state === 'suspended') audio.resume();
  return audio.state === 'running';
}
function ring(i) {
  var now = performance.now(), s;
  if (!store.sound || !audio || audio.state !== 'running' || now - ringAt < 14) return;
  ringAt = now; s = audio.createBufferSource(); s.buffer = tone(i); s.connect(out); s.start();
}
function pluck(i, force, y) {
  if (!M.ok()) return;
  amp[i] = clamp(force, -REACH, REACH) || 3; amp[i] = Math.max(2.4, Math.abs(amp[i])); when[i] = performance.now();
  if (y !== undefined) grip[i] = clamp(y, top[i] + 6, foot - 6);
}
function point(e) {
  if (!n) return;
  var r = cv.getBoundingClientRect(), was = hot, wasPx = px, i, best = Infinity, d, half, dir;
  px = clamp(e.clientX - r.left, 0, W); py = e.clientY - r.top;
  for (i = 0; i < n; i++) { d = Math.abs(X[i] - px); if (d < best) { best = d; hot = i; } }
  if (was !== hot) {
    if (was >= 0) {
      dir = hot > was ? 1 : -1;
      for (i = was; i !== hot; i += dir) { pluck(i, Math.min(REACH, 4 + Math.abs(px - wasPx) * .35), py); ring(i); }
    } else ring(hot);
    F.setText(tip, F.L(list[hot]));
    half = tip.offsetWidth / 2;
    tip.style.transform = 'translateX(' + Math.round(Math.max(half, Math.min(W - half, X[hot])) - half) + 'px)';
    box.classList.add('is-live');
  }
  grip[hot] = clamp(py, top[hot] + 6, foot - 6);
  wake();
}
function leave() {
  if (hot >= 0) { var i = hot, b = bend(); hot = -1; pluck(i, b); }
  px = -1; hot = -1; box.classList.remove('is-live'); wake();
}

cv.addEventListener('pointermove', point, { passive: true });
cv.addEventListener('pointerdown', function (e) { ready(); point(e); }, { passive: true });
cv.addEventListener('pointerleave', leave);
cv.addEventListener('pointercancel', leave);
addEventListener('pointerdown', function () { if (store.sound) ready(); }, { passive: true });
addEventListener('keydown', function () { if (store.sound) ready(); });
cv.addEventListener('click', function (e) {
  point(e);
  var row = hot >= 0 && F.rows[list[hot].id], seek = F.$('seek');
  if (!row) return;
  if (F.eng) F.disengage(true);
  if (F.order().indexOf(row) === -1) {
    seek.value = '';
    if (store.tab !== 'all') F.setTab('all'); else F.render({ resetActive: true });
  }
  F.setActive(row, {});
});
new MutationObserver(function () { if (n) { ink(); size(); } }).observe(root, { attributes: true, attributeFilter: ['data-theme', 'dir'] });
var mq = matchMedia('(prefers-color-scheme: dark)');
if (mq.addEventListener) mq.addEventListener('change', function () { if (n) { ink(); wake(); } });
if ('ResizeObserver' in window) new ResizeObserver(size).observe(cv); else addEventListener('resize', size);

F.spine = {
  sync: function (order) {
    if (src !== F.DATA) adopt();
    lit.fill(order ? 0 : 1);
    if (order) order.forEach(function (r) { var i = r.d ? at.get(r.d.id) : undefined; if (i !== undefined) lit[i] = 1; });
    F.spine.mark(F.getActive());
  },
  mark: function (r) {
    var i = r && r.d ? at.get(r.d.id) : undefined, next = i === undefined ? -1 : i;
    if (next !== chosen && next >= 0) pluck(next, 6);
    chosen = next;
    wake();
  },
  wakeSound: function () { if (ready() || audio) setTimeout(function () { ring(7); }, 60); }
};
size();
})();
