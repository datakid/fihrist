(function () {
'use strict';
var F = window.F, store = F.store, el = F.el, svg = F.svg, M = F.motion, T = F.T, L = F.L;
var root = document.documentElement, seekEl = F.$('seek'), mac = /Mac|iP/.test(navigator.platform);
var veil = el('div', 'menu-veil', document.body), box = el('div', 'menu', document.body);
var state = null, fade = null;
veil.hidden = true; box.hidden = true; box.tabIndex = -1; box.setAttribute('role', 'menu');
F.pointer = 'mouse';
addEventListener('pointerdown', function (e) { F.pointer = e.pointerType || 'mouse'; }, { capture: true, passive: true });

function keys(x) { return mac ? x : x.replace('⌥', 'Alt ').replace('⌘', 'Ctrl '); }
function rtl() { return root.dir === 'rtl'; }

function pickRow(it, node) {
  if (it.label) el('span', 'menu__t', node).textContent = it.label;
  var set = el('span', it.wide ? 'menu__set menu__set--wide' : 'menu__set', node);
  it.buttons = it.picks.map(function (p) {
    var b = el('button', 'menu__p', set, p.icon ? svg(p.icon) : null);
    b.type = 'button'; b.tabIndex = -1; b.setAttribute('role', 'menuitemradio');
    if (p.icon) { b.setAttribute('aria-label', it.label + ': ' + p.label); b.title = p.label; } else b.textContent = p.label;
    b.addEventListener('click', function (e) { e.stopPropagation(); choosePick(it, p.id); });
    return b;
  });
  paintPick(it);
}
function paintPick(it) {
  it.picks.forEach(function (p, i) { it.buttons[i].setAttribute('aria-checked', p.id === it.cur ? 'true' : 'false'); });
}
function choosePick(it, id) {
  if (!state || it.cur === id) return;
  it.cur = id; state.quiet = performance.now() + 500;
  paintPick(it);
  var i = it.picks.findIndex(function (p) { return p.id === id; });
  it.set(id, it.buttons[i]);
}
function point(i) {
  if (!state || state.i === i) return;
  var was = state.i, r = state.rows[i];
  state.i = i;
  if (was >= 0) state.rows[was].node.classList.remove('is-on');
  if (!r) { state.ink.style.opacity = '0'; box.removeAttribute('aria-activedescendant'); return; }
  if (was < 0) state.ink.style.transition = 'none';
  state.ink.style.transform = 'translateY(' + r.top + 'px)';
  state.ink.style.height = r.h + 'px';
  state.ink.style.opacity = r.it.picks ? '0' : '1';
  if (was < 0) { state.ink.getBoundingClientRect(); state.ink.style.transition = ''; }
  r.node.classList.add('is-on');
  box.setAttribute('aria-activedescendant', r.node.id);
}
function choose(i) {
  var r = state && state.rows[i];
  if (!r || r.it.off || r.it.picks) return;
  shut(); r.it.run();
}
function shut(now) {
  if (!state) return;
  var s = state;
  state = null; veil.hidden = true;
  if (s.target) s.target.classList.remove('is-target');
  if (s.back && s.back.focus && s.back.isConnected) s.back.focus({ preventScroll: true });
  if (now || !M.ok()) { box.hidden = true; return; }
  box.style.pointerEvents = 'none';
  var a = fade = box.animate([{ opacity: getComputedStyle(box).opacity }, { opacity: 0 }], { duration: 90, easing: 'ease-out', fill: 'forwards' });
  a.onfinish = function () { if (fade !== a) return; fade = null; box.hidden = true; a.cancel(); };
}
function open(o) {
  shut(true);
  if (fade) { fade.cancel(); fade = null; }
  box.textContent = ''; box.style.pointerEvents = ''; box.scrollTop = 0;
  box.style.setProperty('--pigment', o.pigment || 'var(--seal)');
  box.setAttribute('aria-label', o.label);
  var ink = el('span', 'menu__ink', box), rows = [];
  ink.setAttribute('aria-hidden', 'true');
  if (o.head) o.head(box);
  o.items.forEach(function (it) {
    if (!it) return;
    if (it.sep) { el('hr', 'menu__hr', box); return; }
    var node = el('div', 'menu__i' + (it.picks ? ' menu__i--pick' : '') + (it.danger ? ' menu__i--danger' : ''), box);
    node.id = 'menu-' + rows.length;
    node.setAttribute('role', it.picks ? 'group' : 'menuitem');
    if (it.off) node.setAttribute('aria-disabled', 'true');
    if (it.picks) { node.setAttribute('aria-label', it.label || it.name); pickRow(it, node); }
    else {
      node.insertAdjacentHTML('beforeend', svg(it.icon, it.icon === 'go' && rtl() ? 'flip' : ''));
      el('span', 'menu__t', node).textContent = it.label;
      if (it.kbd) el('span', 'menu__k', node).textContent = keys(it.kbd);
    }
    rows.push({ node: node, it: it });
  });
  box.hidden = false; veil.hidden = false;
  rows.forEach(function (r) { r.top = r.node.offsetTop; r.h = r.node.offsetHeight; });
  var w = box.offsetWidth, h = box.offsetHeight, vw = root.clientWidth, vh = innerHeight, side = o.side || (rtl() ? -1 : 1);
  var x = side > 0 ? o.x : o.x - w, y = o.y;
  if (x + w > vw - 8) x = o.x - w;
  if (x < 8) x = Math.min(o.x, vw - w - 8);
  x = Math.max(8, x);
  if (y + h > vh - 8) y = o.y - h >= 8 ? o.y - h : vh - h - 8;
  y = Math.max(8, y);
  box.style.left = x + 'px'; box.style.top = y + 'px';
  box.style.transformOrigin = Math.max(0, Math.min(w, o.x - x)) + 'px ' + Math.max(0, Math.min(h, o.y - y)) + 'px';
  state = { rows: rows, ink: ink, i: -1, back: document.activeElement, target: o.target || null, x: o.x, y: o.y, at: performance.now(), quiet: 0 };
  if (o.target) o.target.classList.add('is-target');
  if (M.ok()) box.animate([{ opacity: 0, transform: 'scale(.95)' }, { opacity: 1, transform: 'none' }], { duration: 150, easing: M.EASE_OUT });
  box.focus({ preventScroll: true });
  if (o.keyboard) move(1);
}
function move(dir) {
  if (!state) return;
  var n = state.rows.length, i = state.i, c;
  if (i < 0) i = dir > 0 ? -1 : n;
  for (c = 0; c < n; c++) {
    i = (i + dir + n) % n;
    if (!state.rows[i].it.off) { point(i); state.rows[i].node.scrollIntoView({ block: 'nearest' }); return; }
  }
}
function rowIndex(node) {
  var hit = node && node.closest ? node.closest('.menu__i') : null;
  return hit && state ? state.rows.findIndex(function (r) { return r.node === hit && !r.it.off; }) : -1;
}

box.addEventListener('pointermove', function (e) { point(rowIndex(e.target)); }, { passive: true });
box.addEventListener('pointerleave', function () { point(-1); });
box.addEventListener('click', function (e) { choose(rowIndex(e.target)); });
box.addEventListener('contextmenu', function (e) { e.preventDefault(); });
addEventListener('pointerup', function (e) {
  if (!state || e.button !== 2 || performance.now() - state.at < 200 || Math.hypot(e.clientX - state.x, e.clientY - state.y) < 8) return;
  if (box.contains(e.target)) choose(rowIndex(e.target));
});
veil.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse') { e.preventDefault(); shut(); } });
veil.addEventListener('click', function () { shut(); });
addEventListener('scroll', function () { if (state && performance.now() > state.quiet) shut(); }, { passive: true });
addEventListener('resize', function () { shut(true); });
addEventListener('blur', function () { shut(true); });
box.addEventListener('keydown', function (e) {
  e.stopPropagation();
  if (!state) return;
  var k = e.key, r = state.rows[state.i], n, i;
  if (k === 'Escape' || k === 'Tab') { e.preventDefault(); shut(); }
  else if (k === 'ArrowDown') { e.preventDefault(); move(1); }
  else if (k === 'ArrowUp') { e.preventDefault(); move(-1); }
  else if (k === 'Home' || k === 'End') { e.preventDefault(); point(-1); move(k === 'Home' ? 1 : -1); }
  else if (k === 'Enter' || k === ' ') { e.preventDefault(); choose(state.i); }
  else if ((k === 'ArrowLeft' || k === 'ArrowRight') && r && r.it.picks) {
    e.preventDefault();
    n = r.it.picks.length;
    i = r.it.picks.findIndex(function (p) { return p.id === r.it.cur; });
    choosePick(r.it, r.it.picks[(i + ((k === 'ArrowLeft') === rtl() ? 1 : -1) + n) % n].id);
  } else if (k.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
    n = state.rows.length;
    for (i = 1; i <= n; i++) {
      r = state.rows[(state.i + i + n) % n];
      if (!r.it.off && r.it.label && r.it.label.toLowerCase().indexOf(k.toLowerCase()) === 0) { point(state.rows.indexOf(r)); break; }
    }
  }
});

function toolMenu(r, v, at) {
  var d = r.d, s = T(), cur = v || F.target(d, r.matchV).v, hostEl = null;
  function tg() { return F.target(d, cur); }
  function hostText() { return (tg().closed ? s.closed + ' · ' : '') + tg().host; }
  function keep() {
    if (!cur) return;
    store.lastVariant[d.id] = cur.id; r.matchV = seekEl.value.trim() ? cur : null;
    F.persist(); F.paintRow(r);
  }
  var items = [];
  if (d.variants && d.variants.length > 1) items.push({
    name: s.versions, wide: true, cur: cur.id,
    picks: d.variants.map(function (x) { return { id: x.id, label: L(x) }; }),
    set: function (id) { cur = F.vOf(d, id); keep(); F.setText(hostEl, hostText()); F.preconnect(tg().url); }
  });
  items.push(
    { label: s.open, icon: 'go', kbd: '↵', run: function () { F.openTool(r, cur, null, at.target); } },
    { label: s.newTab, icon: 'ext', kbd: '⌘↵', run: function () { F.openTool(r, cur, 'tab'); } },
    { sep: true },
    { label: F.isPinned(d.id) ? s.unpin : s.pin, icon: 'pin', kbd: '⌥P', run: function () { F.togglePin(r); } },
    { label: s.copy, icon: 'copy', kbd: '⌥C', run: function () { F.copyText(tg().url); } },
    { label: s.srcCode, icon: 'code', off: !tg().repo && !(d.variants || []).some(function (x) { return x.repo; }), run: function () { F.openSource(tg().repo); } },
    { label: s.qr, icon: 'qr', run: function () { keep(); F.openQR(r); } },
    { label: s.details, icon: 'doc', kbd: '⇧↵', run: function () { keep(); F.openSheet(r); } }
  );
  if (d.mine) items.push(
    { sep: true },
    { label: s.mineEdit, icon: 'pen', run: function () { F.actions.mine('edit', d.id); } },
    { label: s.mineDel, icon: 'erase', danger: true, run: function () { F.actions.mine('remove', d.id); } }
  );
  open({
    label: L(d), pigment: d.pig, items: items, x: at.x, y: at.y, side: at.side, target: at.target, keyboard: at.keyboard,
    head: function (host) {
      var h = el('div', 'menu__head', host), t;
      el('span', 'menu__seal', h, F.seal(d)).setAttribute('aria-hidden', 'true');
      t = el('span', 'menu__name', h);
      el('b', '', t).textContent = L(d);
      hostEl = el('small', '', t); hostEl.textContent = hostText();
    }
  });
  F.preconnect(tg().url);
}
function pageMenu(x, y) {
  var s = T(), A = F.actions;
  open({
    label: s.settings, x: x, y: y,
    items: [
      { label: s.appearance, cur: store.theme, picks: [{ id: 'system', label: s.theme.system, icon: 'system' }, { id: 'light', label: s.theme.light, icon: 'sun' }, { id: 'dark', label: s.theme.dark, icon: 'moon' }], set: function (id, b) { A.setTheme(id, b); } },
      { label: s.view, cur: store.view, picks: [{ id: 'cards', label: s.viewCards, icon: 'grid' }, { id: 'list', label: s.viewList, icon: 'dens1' }], set: function (id) { A.setView(id); } },
      { label: s.density, cur: store.density, picks: [{ id: 'cozy', label: s.cozy, icon: 'dens1' }, { id: 'compact', label: s.compact, icon: 'dens2' }], set: function (id) { A.setDensity(id); } },
      { sep: true },
      { label: s.mineAdd, icon: 'star', run: function () { A.mine('add'); } },
      { label: s.keys, icon: 'keys', kbd: '?', run: function () { F.openKeys(); } },
      { label: s.settings, icon: 'gear', run: function () { F.openSettings(); } }
    ]
  });
}
F.menu = {
  shut: shut,
  isOpen: function () { return !!state; },
  fromButton: function (r, btn) {
    var c = btn.getBoundingClientRect();
    toolMenu(r, null, { x: rtl() ? c.left : c.right, y: c.bottom + 4, side: rtl() ? 1 : -1, target: r.li });
  },
  fromKeys: function (r) {
    var c = r.li.getBoundingClientRect();
    toolMenu(r, null, { x: rtl() ? c.right - 60 : c.left + 60, y: c.top + Math.min(52, c.height), target: r.li, keyboard: true });
  }
};
document.addEventListener('contextmenu', function (e) {
  var t = e.target, li, card, chip, r, v = null;
  if (e.defaultPrevented || e.shiftKey || F.pointer === 'touch' || F.sheetOpen() || !t.closest) return;
  if (t.closest('.seek__field, .menu, .toast, .row--cmd, dialog')) return;
  li = t.closest('.row'); card = t.closest('.card');
  if (li || card) {
    r = F.rows[(li || card).dataset.id];
    if (!r) return;
    chip = t.closest('.chip');
    if (chip) v = F.vOf(r.d, chip.dataset.v);
    e.preventDefault();
    toolMenu(r, v, { x: e.clientX, y: e.clientY, target: li || card });
    return;
  }
  if (String(getSelection())) return;
  e.preventDefault();
  pageMenu(e.clientX, e.clientY);
});

var down = null;
function release() { if (down) { down.classList.remove('is-down'); down = null; } }
document.addEventListener('pointerdown', function (e) {
  release();
  if (e.button !== 0 || e.ctrlKey || e.pointerType !== 'mouse' || !e.target.closest || e.target.closest('.chip, .more')) return;
  down = e.target.closest('.row:not(.row--cmd), .row--cmd:not(.is-closed), .card');
  if (down) down.classList.add('is-down');
}, { passive: true });
addEventListener('pointerup', release, { passive: true });
addEventListener('pointercancel', release, { passive: true });
addEventListener('dragstart', release, { passive: true });
addEventListener('blur', release);
})();
