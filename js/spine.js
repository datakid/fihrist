(function () {
'use strict';
var F = window.F, M = F.motion, store = F.store, root = document.documentElement;
var box = F.$('spine'), cv = F.$('spine-canvas'), tip = F.$('spine-tip'), ctx = cv.getContext('2d');
if (!ctx) return;
var src = null, list = [], at = new Map(), n = 0, X = [], cur = [], fade = [], base = [], lit = [], tint = [];
var W = 0, H = 0, dpr = 1, bar = 2, px = -1, hot = -1, chosen = -1, raf = 0, last = 0, born = 0, REACH = 58, INTRO = 620;

function adopt() {
  var rank = Object.create(null);
  src = F.DATA;
  Object.keys(F.GMETA).forEach(function (k, i) { rank[k] = i; });
  list = src.slice().sort(function (a, b) { return rank[a.group] - rank[b.group] || a.folio - b.folio; });
  n = list.length; at.clear();
  cur = new Float32Array(n); fade = new Float32Array(n); X = new Float32Array(n);
  base = list.map(function (d, i) {
    var v = store.visits[d.id];
    at.set(d.id, i);
    return .34 + .11 * Math.sin(i * .52) + .07 * Math.sin(i * 1.9) + Math.min(.3, (v ? v.n : 0) * .03);
  });
  lit = new Uint8Array(n).fill(1);
  hot = chosen = -1; born = performance.now();
  layout(); ink();
}
function layout() {
  if (!n || !W) return;
  var cuts = 0, i, x = 0, gap, pitch, rtl = root.dir === 'rtl', c;
  for (i = 1; i < n; i++) if (list[i].group !== list[i - 1].group) cuts++;
  gap = cuts ? Math.min(18, W * .14 / cuts) : 0;
  pitch = (W - gap * cuts) / n;
  bar = Math.max(1, Math.min(5, pitch * .3));
  for (i = 0; i < n; i++) {
    if (i && list[i].group !== list[i - 1].group) x += gap;
    c = x + pitch / 2; X[i] = rtl ? W - c : c; x += pitch;
  }
}
function ink() {
  var cs = getComputedStyle(root), seen = Object.create(null);
  tint = list.map(function (d) { return seen[d.pigment] || (seen[d.pigment] = cs.getPropertyValue('--p-' + d.pigment).trim() || '#888'); });
}
function paint(now) {
  var still = true, calm = !M.ok(), k = calm ? 1 : 1 - Math.exp(-Math.min(.05, (now - last) / 1000) * 13), i, g, o, d, h, age = now - born;
  last = now;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  for (i = 0; i < n; i++) {
    g = lit[i] ? base[i] : .07; o = lit[i] ? .82 : .2;
    if (px >= 0) { d = (X[i] - px) / REACH; d = Math.exp(-d * d); g += ((lit[i] ? .92 : .4) - g) * d; o += (1 - o) * d; }
    if (i === chosen || i === hot) { g = 1; o = 1; }
    if (!calm && age < INTRO * i / n) { g = 0; still = false; }
    cur[i] += (g - cur[i]) * k; fade[i] += (o - fade[i]) * k;
    if (Math.abs(g - cur[i]) > .003 || Math.abs(o - fade[i]) > .01) still = false;
    h = Math.max(bar, cur[i] * H);
    ctx.globalAlpha = fade[i]; ctx.fillStyle = tint[i];
    if (bar > 1.6 && ctx.roundRect) { ctx.beginPath(); ctx.roundRect(X[i] - bar / 2, H - h, bar, h, bar / 2); ctx.fill(); }
    else ctx.fillRect(X[i] - bar / 2, H - h, bar, h);
  }
  raf = still ? 0 : requestAnimationFrame(paint);
}
function wake() { if (raf || !n || !W) return; last = performance.now() - 16; raf = requestAnimationFrame(paint); }
function size() {
  W = cv.clientWidth; H = cv.clientHeight; dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  layout();
  if (n && W) { cancelAnimationFrame(raf); raf = 0; last = performance.now() - 16; paint(performance.now()); }
}
function point(e) {
  if (!n) return;
  var i, best = Infinity, d, half;
  px = Math.max(0, Math.min(W, e.clientX - cv.getBoundingClientRect().left));
  for (i = 0; i < n; i++) { d = Math.abs(X[i] - px); if (d < best) { best = d; hot = i; } }
  F.setText(tip, F.L(list[hot]));
  half = tip.offsetWidth / 2;
  tip.style.setProperty('--pigment', list[hot].pig);
  tip.style.transform = 'translateX(' + (Math.max(half, Math.min(W - half, X[hot])) - half) + 'px)';
  box.classList.add('is-live');
  wake();
}
function leave() { px = -1; hot = -1; box.classList.remove('is-live'); wake(); }

cv.addEventListener('pointermove', point, { passive: true });
cv.addEventListener('pointerdown', point, { passive: true });
cv.addEventListener('pointerleave', leave);
cv.addEventListener('pointercancel', leave);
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
    var i = r && r.d ? at.get(r.d.id) : undefined;
    chosen = i === undefined ? -1 : i;
    wake();
  }
};
size();
})();
