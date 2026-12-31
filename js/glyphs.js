(function () {
'use strict';
var F = window.F, store = F.store, has = Object.prototype.hasOwnProperty;

var G = {
  'ledger-form': 'br12 15 32 40;pm18 8h24l9 9v37H18z;bm42 8l9 9h-9z;Ar24 24 20 3;Ar24 32 20 3;Ar24 40 11 3;cd44 45 5.5',
  'parser': 'bm8 15h48L37 37v18l-10-6V37z;am8 15h48l-8 9.5H16z;cd32 9 5.5;pd32 34 5',
  'workspace': 'ar9 9 21 21;bo45 19.5 10.5;po19.5 45 10.5;cr34 34 21 21;Ad44.5 44.5 5',
  'drug-list': 'pm10 31V19a10 10 0 0 1 20 0v12z;am10 31h20v14a10 10 0 0 1-20 0z;br36 13 19 6;br36 26 19 6;cr36 39 12 6',
  'paid-calculator': 'am30 15a20 20 0 1 0 20 20H30z;pm35 9a20 20 0 0 1 20 20H35z;cd22 40 5',
  'protocols': 'ps6M37 32L49 9;am9 29h46a23 23 0 0 1-46 0z;br20 51 24 6;cd32 39 5.5',
  'index-builder': 'bm9 12h14v6h32v35H9z;pm9 29h15v-6h15v6h16v24H9z;am9 40h31v-6h15v20H9z;cd24 47 4',
  'dafter': 'am32 20C26 15 18 14 7 15v36c11-1 19 0 25 5z;bm32 20c6-5 14-6 25-5v36c-11-1-19 0-25 5z;pm32 16C27 11 20 10 12 10v35c8 0 15 1 20 6z;pm32 16c5-5 12-6 20-6v35c-8 0-15 1-20 6z;cm41 10.5h7v17l-3.500-3.500-3.500 3.500z',
  'id-dates': 'br16 11 40 29;pr8 20 44 31;Bo20 31 5;Am11 46a9 9 0 0 1 18 0z;Ar34 28 13 3;Ar34 35 9 3;cd44 45 4.500',
  'roi': 'br9 38 13 17;ar25 26 13 29;pr41 13 13 42;Cd47.500 24 5',
  'survival-mirror': 'co43 20 10;bm15 9h11v10h12v10h12v10h6v11H15z;am8 17h11v10h12v10h12v10h12v8H8z;Pd16 46 4.500',
  'qisma-mizan': 'ar30 11 4 42;br19 51 26 5;as4M12 21L52 15;As1.300M13 21v9M51 15v9;pm2 30h22a11 11 0 0 1-22 0z;cm40 24h22a11 11 0 0 1-22 0z;bd32 11 5',
  'solver': 'bs10M41 15L15 49;as10M15 15L41 49;pr44 26 13 5;pr44 35 13 5;cd28 32 5',
  'pattern-recognition': 'as8M41 41L53 53;ao28 28 20;po28 28 15;Bd22 23 4;Bd34 23 4;Bd22 34 4;cd34 34 5.500',
  'plan-maker': 'ar9 14 46 41;pr9 25 46 30;br18 8 6 12;br40 8 6 12;Br15 31 8 7;Br28 31 8 7;Cr41 31 8 7;Br15 43 8 7;Ar28 43 8 7',
  'mishwar': 'as8M15 50h25a8.500 8.500 0 0 0 0-17H24a8.500 8.500 0 0 1 0-17h14;po14 50 7;cd47 16 8.500',
  'criteria-builder': 'br8 36 17 19;pr39 42 17 13;ar23 23 18 32;cd32 13 7;Pd32 34 3.500',
  'tacit': 'am7 54l8-40h34l8 40z;bm12 47l5-31h30l5 31z;pr17 9 30 31;cd32 24.500 7',
  'harvest-studio': 'as3M32 58V16;bm32 30c-12 0-16-6-16-14 10 0 16 5 16 14z;bm32 30c12 0 16-6 16-14-10 0-16 5-16 14z;pm32 43c-12 0-16-6-16-14 10 0 16 5 16 14z;pm32 43c12 0 16-6 16-14-10 0-16 5-16 14z;am32 56c-12 0-16-6-16-14 10 0 16 5 16 14z;am32 56c12 0 16-6 16-14-10 0-16 5-16 14z;cd32 10 5',
  'power-query-manager': 'br18 8 38 36;pr9 17 40 38;Ar9 17 40 10;Br21.500 27 2 28;Br35 27 2 28;Br9 40 40 2;cr23.500 32 20 12;Ad33.500 38 3',
  'randomizer': 'pm32 7l23 12.500L32 32 9 19.500z;bm9 19.500L32 32v25L9 44.500z;am55 19.500L32 32v25l23-12.500z;Cd32 19.500 4.500;Pd20 34 3;Pd20 44 3;Pd44 38.500 3.500',
  'typing-practice': 'pr7 15 14 15;br25 15 14 15;cr43 15 14 15;ar15 37 34 13;Ad32 22.500 4',
  'platen': 'am28 10L7 32l21 22z;bm36 10l21 22-21 22z;pd32 32 10;Cd32 32 4.500',
  'reaction-time': 'br27 6 10 9;as5M47 17l4-4;ao32 35 21;po32 35 16;cm32 35V19a16 16 0 0 1 16 16z;Ad32 35 4',
  'to-do': 'br18 9 37 40;pr9 16 39 39;as7M18 35l8 8.500L41 26;cd49 14 6',
  'entity-tracker': 'br7 27 18 28;pr39 33 18 22;am20 55V18l12-9 12 9v37z;Cd32 23 5;Pr27.500 41 9 14',
  'pillbug': 'am32 12H18a10 10 0 0 0 0 20h14z;pm32 12h14a10 10 0 0 1 0 20H32z;bo20 46 10;Pr12 44.750 16 2.500;cd46 46 8',
  'prep': 'am11 17v32c0 9 42 9 42 0V17z;bm11 28c0 9 42 9 42 0v11c0 9-42 9-42 0z;pm11 17c0-10 42-10 42 0s-42 10-42 0z;Cd32 17 4.500',
  'text-tools': 'ar8 11 48 8;br8 23 27 8;ar8 35 48 8;pr8 47 20 8;cr40 20 17 8',
  'draw': 'as3M32 22v11M17 44V33h30v12;ar22 8 20 16;pr8 40 19 16;cd47 47 10',
  'gitlink': 'as6M18 16v32M18 42c0-14 27-4 27-22;bo18 14 8;po18 49 8;cd45 18 9',
  'store': 'pr12 25 40 30;Br27 37 10 18;ar7 9 50 11;bm7 20h12.500v7a6.250 6.250 0 0 1-12.500 0z;cm19.500 20H32v7a6.250 6.250 0 0 1-12.500 0z;bm32 20h12.500v7a6.250 6.250 0 0 1-12.500 0z;cm44.500 20H57v7a6.250 6.250 0 0 1-12.500 0z',
  'lawha': 'bs5M22 40L14 57M42 40l8 17;ar8 9 48 36;pr13 14 38 26;Bm13 40l13-15 8 8 6-6 11 13z;Cd42 21 4',
  'thread': 'br20 14 24 36;ar14 8 36 9;ar14 47 36 9;Ps2M20 23l24 4M20 31l24 4M20 39l24 4;cs3M44 40c11 0 3 15 13 13',
  'adad': 'ar6 17 52 31;pr11 22 12 21;pr26 22 12 21;cr41 22 12 21;Ar6 31.500 52 2;bd32 11 5',
  'font-maker': 'am22 13h20l7 20-17 24-17-24z;bm32 13h10l7 20-17 24z;Ps2M32 34v18;po32 32 5;cr18 7 28 8',
  'letters': 'br7 20 50 34;pr14 8 36 36;Br20 15 24 3;Br20 22 16 3;am7 55V26l25 17 25-17v29z;cd32 43 6',
  'masar': 'pm7 19l17-6v37L7 56z;bm24 13l16 6v37l-16-6z;pm40 19l17-6v37l-17 6z;am32 46c-10-11-14-16-14-23a14 14 0 0 1 28 0c0 7-4 12-14 23z;Cd32 23 6',
  'bayan': 'br21 8 32 43;pm12 12h32v44l-5.300-4-5.300 4-5.400-4-5.300 4-5.300-4-5.400 4z;Ar18 20 20 3;Ar18 28 20 3;Ar18 36 11 3;cd43 43 6',
  'basic-cover': 'br17 8 36 46;ar11 12 36 44;Br11 12 7 44;pr24 20 17 15;cd32.500 27.500 4.500;Pr24 43 17 3',
  'gitlift': 'br9 47 46 9;pr14 38 36 8;am32 7l20 22H40v17H24V29H12z;cd32 26 6',
  'one-api': 'bs8M11 41l7-12;as8M20 50l17-29;ps8M32 47l16-28;cs8M48 41l6-10',
  'vercraft': 'bm32 7l25 34H7z;pm32 17l25 34H7z;am32 28l21 28H11z;cd32 45 5',
  'bitshelf': 'am13 9h38v37H13z;Br17 9 3 37;Br22 9 3 37;pr29 14 17 18;Cd37.500 23 6;br7 45 50 10;Ar7 45 50 2',
  'zombiedash': 'ar7 44 16 12;br25 37 15 19;pr42 26 15 30;as3M13 38c1-22 20-28 27-15;cd43 17 8;Bd13 39 3.500'
};

function round(x) { return Math.round(x * 100) / 100; }
function outline(kind, rest) {
  var n;
  if (kind === 'm') return 'M' + rest;
  n = rest.split(' ').map(Number);
  if (kind === 'r') return 'M' + n[0] + ' ' + n[1] + 'h' + n[2] + 'v' + n[3] + 'h-' + n[2] + 'z';
  if (kind === 'o') return 'M' + round(n[0] - n[2]) + ' ' + n[1] + 'a' + n[2] + ' ' + n[2] + ' 0 1 0 ' + round(n[2] * 2) + ' 0a' + n[2] + ' ' + n[2] + ' 0 1 0-' + round(n[2] * 2) + ' 0z';
  return 'M' + n[0] + ' ' + round(n[1] - n[2]) + 'l' + n[2] + ' ' + n[2] + '-' + n[2] + ' ' + n[2] + '-' + n[2] + '-' + n[2] + 'z';
}
function layer(code) {
  var tone = code.charAt(0), kind = code.charAt(1), rest = code.slice(2), low = tone.toLowerCase(), flat = low !== tone, line = '', cls = '', at, d;
  if (kind === 's') {
    at = rest.indexOf('M');
    line = ' stroke-width="' + rest.slice(0, at) + '"'; cls = ' ln'; d = rest.slice(at);
  } else d = outline(kind, rest);
  return '<g class="ly' + (flat ? ' ly--flat' : '') + '">' + (flat ? '' : '<path class="sh' + cls + '"' + line + ' d="' + d + '"/>') + '<path class="t-' + low + cls + '"' + line + ' d="' + d + '"/></g>';
}
var made = Object.create(null);
function art(g) { return made[g] || (made[g] = G[g].split(';').map(layer).join('')); }

function own(d) { return d.glyph && has.call(G, d.glyph) ? d.glyph : has.call(G, d.id) ? d.id : ''; }
function letterOf(d) {
  var s = (store.lang === 'ar' ? d.ar || d.en : d.en || d.ar) || '', m;
  if (s.length > 3 && s.slice(0, 2) === 'ال') s = s.slice(2);
  try { m = /[\p{L}\p{N}]/u.exec(s); } catch (e) { m = null; }
  return m ? m[0].toUpperCase() : '';
}
function wrap(cls, inner) { return '<svg class="sl' + (cls ? ' ' + cls : '') + '" viewBox="0 0 64 64" aria-hidden="true">' + inner + '</svg>'; }

var ART = Object.create(null);
'adad basic-cover bayan bitshelf criteria-builder--meridian criteria-builder--rubric criteria-builder--waymark dafter--alt dafter--main draw drug-list--alt drug-list--free drug-list--full entity-tracker--alt entity-tracker--main font-maker--lite font-maker--main gitlift--gitlift gitlift--gitpush gitlink harvest-studio id-dates--contacts id-dates--id index-builder lawha ledger-form--alt ledger-form--folio ledger-form--main letters masar mishwar--lite mishwar--main one-api paid-calculator--alt paid-calculator--main parser--alt parser--main pattern-recognition--alt pattern-recognition--lens pattern-recognition--lite pillbug--bugvert pillbug--pillbug plan-maker--alt plan-maker--full platen power-query-manager--desktop power-query-manager--main power-query-manager--seam prep--duckbench prep--floe prep--prep protocols qisma-mizan--mizan qisma-mizan--qisma randomizer--full randomizer--lite reaction-time--full reaction-time--lite roi--express roi--full roi--lite solver--alt solver--main store survival-mirror tacit text-tools--text text-tools--weft thread to-do typing-practice vercraft workspace zombiedash'.split(' ').forEach(function (k) { ART[k] = 1; });
function artKey(d) {
  var v = d.variants || [], first = v[d.def || 0], list = (first ? [d.id + '--' + first.id] : []).concat(d.id, v.map(function (x) { return d.id + '--' + x.id; }));
  for (var i = 0; i < list.length; i++) if (ART[list[i]]) return list[i];
  return '';
}

F.glyphNames = Object.keys(G);
F.sealKey = function (d) { var k = artKey(d); if (k) return 'a:' + k; var g = own(d); return g ? 'g:' + g : 'm:' + letterOf(d); };
F.seal = function (d, cls) {
  var g = own(d), tone = 'pg-' + (d.pigment || 'indigo') + (cls ? ' ' + cls : ''), l;
  var k = artKey(d);
  if (k) return wrap(tone + ' sl--art', '<image href="icons/tools/' + k + '.svg" width="64" height="64"/>');
  if (g) return wrap(tone, art(g));
  l = letterOf(d);
  return wrap(tone, layer('bo38 27 19') + layer('ao28 36 20') + (l ? '<text class="sl__t" x="28" y="' + (/[\u0600-\u06FF]/.test(l) ? 43 : 46) + '" text-anchor="middle">' + l + '</text>' : '') + layer('cd49 47 6'));
};
F.sealIcon = function (name) {
  return wrap('sl--icon', '<g transform="translate(14 14) scale(1.5)">' + (F.ICON[name] || '') + '</g>');
};
})();
