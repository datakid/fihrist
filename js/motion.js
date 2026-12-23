(function () {
'use strict';
var F = window.F, store = F.store, root = document.documentElement;
var M = F.motion = {};
var mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
var EASE_OUT = 'cubic-bezier(.16,1,.3,1)';
var SPRING = 'cubic-bezier(.34,1.3,.64,1)';
var GLIDE = 'cubic-bezier(.22,.9,.24,1)';
try {
  if (window.CSS && CSS.supports && CSS.supports('animation-timing-function', 'linear(0, 1)')) {
    SPRING = 'linear(0,.135 5%,.397 10%,.653 15%,.846 20%,.965 25%,1.025 30%,1.045 35%,1.043 40%,1.02 50%,1.003 60%,.999 75%,1)';
    GLIDE = 'linear(0,.076 5%,.228 10%,.391 15%,.537 20%,.658 25%,.751 30%,.822 35%,.874 40%,.939 50%,.971 60%,.987 70%,.994 80%,.997 90%,1)';
  }
} catch (e) {}
M.EASE_OUT = EASE_OUT;
M.SPRING = SPRING;
M.GLIDE = GLIDE;

M.ok = function () { return !(mqReduce.matches || store.motion === 'reduced'); };
M.apply = function () {
  if (store.motion === 'reduced') root.setAttribute('data-motion', 'reduced'); else root.removeAttribute('data-motion');
};
if (mqReduce.addEventListener) mqReduce.addEventListener('change', M.apply);

var reads = [], writes = [], queued = false;
function flush() {
  var r = reads, w = writes, i;
  queued = false; reads = []; writes = [];
  for (i = 0; i < r.length; i++) r[i]();
  for (i = 0; i < w.length; i++) w[i]();
}
M.frame = function (readFn, writeFn) {
  if (readFn) reads.push(readFn);
  if (writeFn) writes.push(writeFn);
  if (!queued) { queued = true; requestAnimationFrame(flush); }
};
M.measure = function (readFn) { M.frame(readFn, null); };

function stop(node) {
  var a = node && node._anim;
  if (a) { try { a.cancel(); } catch (e) {} node._anim = null; }
}
M.cancel = function (el) {
  if (!el) return;
  stop(el);
  if (el._spring) { el._spring.stop(); el._spring = null; }
  if (el._slide) { try { el._slide.cancel(); } catch (e) {} el._slide = null; }
};

function listBase(list) { var r = list ? list.getBoundingClientRect() : { left: 0, top: 0 }; return { x: r.left, y: r.top }; }
function spot(node, base) { var r = node.getBoundingClientRect(); return { x: r.left - base.x, y: r.top - base.y }; }

M.snap = function (list, nodes) {
  var m = new Map(), base = listBase(list), i;
  for (i = 0; i < nodes.length; i++) if (nodes[i].isConnected) m.set(nodes[i], spot(nodes[i], base));
  return m;
};
M.flip = function (nodes, mutateFn, opts) {
  opts = opts || {};
  var holder = opts.holder || function (n) { return n; };
  var list = opts.list || null;
  if (!M.ok()) { mutateFn(); return Promise.resolve(); }
  var first = opts.snap || M.snap(list, nodes), i, n;
  for (i = 0; i < nodes.length; i++) { n = holder(nodes[i]); if (n.anim) { try { n.anim.cancel(); } catch (e) {} n.anim = null; } }
  mutateFn();
  var next = opts.next || nodes;
  if (!first.size) {
    var cap = opts.cap || 10, stag = opts.stagger || 0, run = [], j;
    for (j = 0; j < next.length && j < 14; j++) {
      run.push(next[j].animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, delay: stag ? Math.min(j, cap) * stag : 0, easing: 'ease-out', fill: 'backwards' }).finished.catch(function () {}));
    }
    return Promise.all(run);
  }
  return new Promise(function (resolve) {
    var last = new Map(), lbase = { x: 0, y: 0 };
    M.frame(function () {
      var j, m;
      lbase = listBase(list);
      for (j = 0; j < next.length; j++) { m = next[j]; if (m.isConnected) last.set(m, spot(m, lbase)); }
    }, function () {
      var plays = [], k = 0, fresh = 0, node, dx, dy, h, anim, del, vh = window.innerHeight, lo = -240 - lbase.y, hi = vh + 120 - lbase.y, ft, lt;
      for (var p = 0; p < next.length; p++) {
        node = next[p];
        if (!last.has(node)) continue;
        lt = last.get(node); ft = first.has(node) ? first.get(node) : lt;
        if ((lt.y < lo || lt.y > hi) && (ft.y < lo || ft.y > hi)) continue;
        if (k >= (opts.max || 60)) break;
        h = holder(node);
        if (first.has(node)) {
          dx = ft.x - lt.x; dy = ft.y - lt.y;
          if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue;
          anim = node.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: 'none' }], { duration: opts.duration || 320, easing: GLIDE });
        } else {
          del = opts.stagger ? Math.min(fresh, opts.cap || 10) * opts.stagger : 0;
          fresh++;
          anim = node.animate([{ opacity: 0, transform: 'translateY(6px) scale(.985)' }, { opacity: 1, transform: 'none' }], { duration: 220, delay: del, easing: GLIDE, fill: 'backwards' });
        }
        h.anim = anim; plays.push(anim.finished.catch(function () {})); k++;
        (function (a, hh) { a.onfinish = function () { if (hh.anim === a) hh.anim = null; }; })(anim, h);
      }
      Promise.all(plays).then(resolve);
    });
  });
};

function liveRect(ind) {
  var cs = getComputedStyle(ind), m;
  try { m = new DOMMatrixReadOnly(cs.transform === 'none' ? '' : cs.transform); } catch (e) { m = { m11: 1, m22: 1, m41: 0, m42: 0 }; }
  return { x: m.m41, y: m.m42, w: (parseFloat(cs.width) || 0) * m.m11, h: (parseFloat(cs.height) || 0) * m.m22 };
}
function near(a, b) {
  return Math.abs(a.x - b.x) < .5 && Math.abs(a.y - b.y) < .5 && Math.abs(a.w - b.w) < .5 && Math.abs(a.h - b.h) < .5;
}
function slideRead(ind, target, xy) {
  ind._want = target; ind._xy = xy;
  ind._next = target && target.isConnected ? { x: target.offsetLeft, y: xy ? target.offsetTop : 0, w: target.offsetWidth, h: xy ? target.offsetHeight : 0 } : null;
}
function endMove(ind) {
  clearTimeout(ind._wc);
  ind.classList.remove('is-moving');
}
function slideWrite(ind, xy, now) {
  var to = ind._next, from;
  ind._next = null;
  if (!to || !to.w) {
    if (ind._slide) { try { ind._slide.cancel(); } catch (e) {} ind._slide = null; }
    endMove(ind);
    ind.style.opacity = '0'; ind._at = null;
    return;
  }
  if (now && ind._slide && ind._at && near(to, ind._at)) return;
  from = ind._slide ? liveRect(ind) : ind._at;
  var t = 'translate(' + to.x + 'px,' + to.y + 'px)';
  var tween = from && M.ok() && !now && ind.style.opacity !== '0' && !near(from, to);
  if (ind._slide) { try { ind._slide.cancel(); } catch (e) {} ind._slide = null; }
  ind.style.transform = t; ind.style.width = to.w + 'px'; if (xy) ind.style.height = to.h + 'px';
  ind.style.opacity = '1';
  if (tween) {
    var sy = xy && to.h ? from.h / to.h : 1;
    var f0 = { transform: 'translate(' + from.x + 'px,' + from.y + 'px) scale(' + from.w / to.w + ',' + sy + ')' }, f1 = { transform: t + ' scale(1,1)' };
    var dur = Math.round(Math.min(300, 190 + Math.hypot(to.x - from.x, to.y - from.y) * .16));
    var anim = ind.animate([f0, f1], { duration: dur, easing: GLIDE });
    ind._slide = anim;
    ind.classList.add('is-moving');
    var done = function () { if (ind._slide === anim) { ind._slide = null; endMove(ind); } };
    anim.onfinish = done; anim.oncancel = function () { if (ind._slide === anim) ind._slide = null; };
  } else endMove(ind);
  ind._at = to;
}
function settle(ind) {
  if (ind._want === undefined || !ind.isConnected) return;
  slideRead(ind, ind._want, ind._xy);
  var n = ind._next;
  if (n && n.w && ind._at && near(n, ind._at)) { ind._next = null; return; }
  slideWrite(ind, ind._xy, true);
}
var followRO = 'ResizeObserver' in window ? new ResizeObserver(function (entries) {
  var hosts = [], list = [], i, t, h;
  for (i = 0; i < entries.length; i++) {
    t = entries[i].target;
    h = t._inkSet ? t : t.parentNode;
    if (h && h._inkSet && hosts.indexOf(h) < 0) hosts.push(h);
  }
  hosts.forEach(function (x) { x._inkSet.forEach(function (ind) { list.push(ind); }); });
  for (i = 0; i < list.length; i++) settle(list[i]);
}) : null;
M.follow = function (ind) {
  var box = ind && ind.parentNode, c;
  if (!followRO || !box) return;
  if (!box._inkSet) { box._inkSet = new Set(); followRO.observe(box, { box: 'border-box' }); }
  box._inkSet.add(ind);
  for (c = box.firstElementChild; c; c = c.nextElementSibling) {
    if (c !== ind && !c._inkSeen) { c._inkSeen = true; followRO.observe(c, { box: 'border-box' }); }
  }
};
M.slide = function (ind, target, axis, now) {
  if (!ind) return;
  var xy = axis === 'xy';
  ind._want = target; ind._xy = xy;
  if (now) { slideRead(ind, target, xy); slideWrite(ind, xy, true); return; }
  if (ind._queued) return;
  ind._queued = true;
  M.frame(function () { slideRead(ind, ind._want, ind._xy); }, function () { ind._queued = false; slideWrite(ind, ind._xy, false); });
};
M.slideMany = function (list, axis) {
  var xy = axis === 'xy', i;
  for (i = 0; i < list.length; i++) slideRead(list[i][0], list[i][1], xy);
  for (i = 0; i < list.length; i++) slideWrite(list[i][0], xy, true);
};

M.spring = function (el, from, to, o) {
  o = o || {};
  var k = o.stiffness || 520, c = o.damping || 38, v = o.velocity || 0, x = from, last = 0, raf = 0, dead = false;
  var h = { stop: function () { dead = true; if (raf) cancelAnimationFrame(raf); raf = 0; } };
  if (el) { if (el._spring) el._spring.stop(); el._spring = h; }
  function done() { if (el && el._spring === h) el._spring = null; if (o.onDone) o.onDone(); }
  if (!M.ok()) { if (o.onUpdate) o.onUpdate(to); done(); return h; }
  function tick(t) {
    if (dead) return;
    var dt = last ? Math.min(.032, (t - last) / 1000) : .016, a;
    last = t;
    a = -k * (x - to) - c * v;
    v += a * dt; x += v * dt;
    if (Math.abs(v) < .01 && Math.abs(x - to) < .5) { if (o.onUpdate) o.onUpdate(to); done(); return; }
    if (o.onUpdate) o.onUpdate(x);
    raf = requestAnimationFrame(tick);
  }
  raf = requestAnimationFrame(tick);
  return h;
};

M.apply();
})();
