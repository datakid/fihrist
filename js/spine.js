(function () {
'use strict';
var F = window.F, M = F.motion, tabsEl = F.$('tabs'), seekEl = F.$('seek');
var STIFF = 1500, DAMP = 10, live = new Map(), raf = 0, last = 0, over = null;

function draw(path, y) { path.setAttribute('d', 'M0 8Q50 ' + (8 + y * 2).toFixed(2) + ' 100 8'); }
function tick(now) {
  var dt = Math.min(.032, Math.max(.004, (now - last) / 1000)) / 4;
  raf = 0; last = now;
  live.forEach(function (s, path) {
    for (var i = 0; i < 4; i++) { s.v += (-STIFF * s.y - DAMP * s.v) * dt; s.y += s.v * dt; }
    if (!path.isConnected || (Math.abs(s.y) < .05 && Math.abs(s.v) < 2)) { draw(path, 0); live.delete(path); }
    else draw(path, s.y);
  });
  if (live.size) raf = requestAnimationFrame(tick);
}
function pluck(tab, force) {
  var path = tab.querySelector('path'), s;
  if (!path || !M.ok()) return;
  s = live.get(path);
  if (!s) { s = { y: 0, v: 0 }; live.set(path, s); }
  s.v = force;
  if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
}

tabsEl.addEventListener('pointerover', function (e) {
  var tab = e.target.closest('.tab');
  if (tab === over) return;
  over = tab;
  if (tab && e.pointerType === 'mouse' && tab.getAttribute('aria-selected') !== 'true') pluck(tab, 115);
}, { passive: true });
tabsEl.addEventListener('pointerleave', function () { over = null; });

F.spine = {
  sync: function (order) {
    var on = !!(order && seekEl.value.trim() && !F.eng), by = Object.create(null), recent = on ? F.recentIds() : [], total = Object.create(null);
    F.tabList().forEach(function (x) { total[x.id] = x.n; });
    if (on) order.forEach(function (r) {
      if (!r.d) return;
      by.all = (by.all || 0) + 1;
      by[r.d.group] = (by[r.d.group] || 0) + 1;
      if (F.isPinned(r.d.id)) by.pinned = (by.pinned || 0) + 1;
      if (recent.indexOf(r.d.id) !== -1) by.recent = (by.recent || 0) + 1;
    });
    tabsEl.querySelectorAll('.tab').forEach(function (tab) {
      var id = tab.dataset.tab, n = on ? by[id] || 0 : total[id], key = on + ':' + n;
      if (tab._key === key) return;
      if (tab._key && on && n) pluck(tab, 70);
      tab._key = key;
      tab.style.setProperty('--hit', on ? String(n / Math.max(1, total[id])) : '0');
      tab.classList.toggle('is-void', on && !n);
      F.setText(tab.querySelector('.tab__n'), F.num(n));
    });
  },
  mark: function () {}
};
})();
