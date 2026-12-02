/* hf-tlo.js — tło strony z adresu (?tlo=RRGGBB) dla stron porównawczych.
   13.10 (uwaga usera „Usuń widget z kolorami, już go wybraliśmy”): widżet „Tło” nie jest już budowany (zbuduj() zostaje w pliku,
   gdyby wrócił jako narzędzie); kolor #F4F6F6 jest w --hf-page (hf-motyw.css). Pamięć przeglądarki (localStorage „hf-tlo”) jest
   czyszczona, żeby wcześniejszy wybór z widżetu nie zmieniał tła bez możliwości powrotu. Działa tylko ?tlo= w adresie.
   Dawny opis widżetu: „Tło strony” (narzędzie projektowe, strona główna v2 i landing v3).
   Suwaki w OKLCH (odcień, nasycenie, jasność) zmieniają --hf-page i --hf-page-rgb na :root — za nimi idą tło sekcji,
   jasna nawigacja, welony tonu jasnego i resztki v1 (--k4-page). Panele kart zostają białe.
   Wybór trafia do adresu (?tlo=RRGGBB — link do pokazania) i do localStorage (wygoda tej przeglądarki).
   Pod suwakami: kontrast tekstu pomocniczego (atrament .72) na wybranym tle — ostrzeżenie poniżej 4,5:1. */
(function () {
  'use strict';
  var root = document.documentElement;
  if (!root.classList.contains('hf')) return;
  var DOMYSLNE = 'F4F6F6';   /* 12.10: jasnoniebieskie (9.10 było ciepłe F6F5F0, wcześniej FFFEF8 jak v1) */
  var WZORY = [['F4F6F6', 'Wybrane (12.10)'], ['F6F5F0', 'Ciepłe (9.10)'], ['FFFEF8', 'v1'], ['FFFFFF', 'Biel']];
  var KLUCZ = 'hf-tlo';

  /* ── kolor: sRGB ↔ OKLCH (Björn Ottosson) ── */
  function lin(c) { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  function gam(c) { c = c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055; return Math.round(Math.min(1, Math.max(0, c)) * 255); }
  function hexNaRgb(h) { return [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  function rgbNaHex(r) { return r.map(function (v) { return ('0' + v.toString(16)).slice(-2); }).join('').toUpperCase(); }
  function rgbNaOklch(rgb) {
    var r = lin(rgb[0]), g = lin(rgb[1]), b = lin(rgb[2]);
    var l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    var m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    var s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    var L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
    var A = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
    var B = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
    var H = Math.atan2(B, A) * 180 / Math.PI;
    return [L, Math.sqrt(A * A + B * B), H < 0 ? H + 360 : H];
  }
  function oklchNaRgb(L, C, H) {
    var a = C * Math.cos(H * Math.PI / 180), b = C * Math.sin(H * Math.PI / 180);
    var l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3);
    var m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3);
    var s = Math.pow(L - 0.0894841775 * a - 1.2914855480 * b, 3);
    return [gam(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
            gam(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
            gam(-0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s)];
  }
  function lum(rgb) { var f = function (c) { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }; return 0.2126 * f(rgb[0]) + 0.7152 * f(rgb[1]) + 0.0722 * f(rgb[2]); }
  function kontrastTekstu(tlo) {   /* --hf-on-light-3 = rgba(4,17,20,.72) nałożony na tło */
    var t = [4, 17, 20].map(function (c, i) { return c * 0.72 + tlo[i] * 0.28; });
    var a = lum(t), b = lum(tlo);
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  }

  /* ── stan ── */
  function czytaj() {
    var m = location.search.match(/[?&]tlo=([0-9a-fA-F]{6})\b/);
    if (m) return m[1].toUpperCase();
    try { localStorage.removeItem(KLUCZ); } catch (e) { /* bez pamięci */ }   /* 13.10: bez widżetu — stary wybór nie wraca */
    return DOMYSLNE;
  }
  function ustawTlo(hex, zapisz) {
    var rgb = hexNaRgb(hex);
    root.style.setProperty('--hf-page', '#' + hex);
    root.style.setProperty('--hf-page-rgb', rgb.join(', '));
    if (!zapisz) return;
    try { if (hex === DOMYSLNE) localStorage.removeItem(KLUCZ); else localStorage.setItem(KLUCZ, hex); } catch (e) { /* bez pamięci */ }
    var u = new URL(location.href);
    if (hex === DOMYSLNE) u.searchParams.delete('tlo'); else u.searchParams.set('tlo', hex);
    history.replaceState(null, '', u.pathname + u.search + u.hash);
  }
  var start = czytaj();
  ustawTlo(start, false);

  /* ── widżet ── */
  function zbuduj() {
    var w = document.createElement('div');
    w.className = 'hf-tlo';
    w.innerHTML =
      '<button type="button" class="hf-tlo__btn" aria-expanded="false" aria-controls="hf-tlo-panel">' +
        '<span class="hf-tlo__probka" aria-hidden="true"></span><span>Tło</span></button>' +
      '<div class="hf-tlo__panel" id="hf-tlo-panel" role="group" aria-label="Tło strony" hidden>' +
        '<p class="hf-tlo__tytul">Tło strony</p>' +
        '<label class="hf-tlo__pole"><span>Odcień <output data-o="h"></output></span><input type="range" min="0" max="360" step="1" data-s="h"></label>' +
        '<label class="hf-tlo__pole"><span>Nasycenie <output data-o="c"></output></span><input type="range" min="0" max="0.06" step="0.001" data-s="c"></label>' +
        '<label class="hf-tlo__pole"><span>Jasność <output data-o="l"></output></span><input type="range" min="0.86" max="1" step="0.001" data-s="l"></label>' +
        '<div class="hf-tlo__wzory" role="group" aria-label="Wzory">' +
          WZORY.map(function (w) { return '<button type="button" data-hex="' + w[0] + '" style="--p:#' + w[0] + '"><span aria-hidden="true"></span>' + w[1] + '</button>'; }).join('') +
        '</div>' +
        '<p class="hf-tlo__info"><code data-o="hex"></code><span data-o="k"></span></p>' +
        '<div class="hf-tlo__akcje"><button type="button" data-a="kopiuj">Kopiuj HEX</button><button type="button" data-a="link">Kopiuj link</button><button type="button" data-a="reset">Reset</button></div>' +
        '<p class="hf-tlo__stan" aria-live="polite"></p>' +
      '</div>';
    document.body.appendChild(w);

    var btn = w.querySelector('.hf-tlo__btn'), panel = w.querySelector('.hf-tlo__panel');
    var S = {}, O = {};
    [].forEach.call(w.querySelectorAll('[data-s]'), function (e) { S[e.getAttribute('data-s')] = e; });
    [].forEach.call(w.querySelectorAll('[data-o]'), function (e) { O[e.getAttribute('data-o')] = e; });
    var stan = w.querySelector('.hf-tlo__stan');
    var hex = start;

    function pokaz(h, odSuwakow) {
      hex = h;
      var rgb = hexNaRgb(h);
      if (!odSuwakow) {
        var o = rgbNaOklch(rgb);
        S.l.value = o[0].toFixed(3); S.c.value = Math.min(0.06, o[1]).toFixed(3); if (o[1] > 0.0005) S.h.value = Math.round(o[2]);
      }
      O.h.textContent = S.h.value + '°';
      O.c.textContent = (+S.c.value).toFixed(3);
      O.l.textContent = (+S.l.value * 100).toFixed(1) + '%';
      O.hex.textContent = '#' + h;
      var k = kontrastTekstu(rgb);
      O.k.textContent = 'tekst pomocniczy ' + k.toFixed(2).replace('.', ',') + ':1' + (k < 4.5 ? ' — poniżej AA' : '');
      O.k.className = k < 4.5 ? 'is-zle' : '';
      w.style.setProperty('--hf-tlo-h', S.h.value);
      [].forEach.call(w.querySelectorAll('[data-hex]'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-hex') === h ? 'true' : 'false'); });
      ustawTlo(h, true);
    }
    function zSuwakow() { pokaz(rgbNaHex(oklchNaRgb(+S.l.value, +S.c.value, +S.h.value)), true); }
    Object.keys(S).forEach(function (k) { S[k].addEventListener('input', zSuwakow); });
    w.querySelector('.hf-tlo__wzory').addEventListener('click', function (e) {
      var b = e.target.closest('[data-hex]'); if (b) pokaz(b.getAttribute('data-hex'), false);
    });
    function kopiuj(t, opis) {
      var ok = function () { stan.textContent = opis + ' skopiowany'; setTimeout(function () { stan.textContent = ''; }, 1600); };
      if (navigator.clipboard) navigator.clipboard.writeText(t).then(ok, function () { stan.textContent = t; }); else stan.textContent = t;
    }
    w.querySelector('.hf-tlo__akcje').addEventListener('click', function (e) {
      var a = e.target.closest('[data-a]'); if (!a) return;
      var co = a.getAttribute('data-a');
      if (co === 'kopiuj') kopiuj('#' + hex, 'HEX');
      if (co === 'link') kopiuj(location.href, 'Link');
      if (co === 'reset') pokaz(DOMYSLNE, false);
    });
    function otworz(tak) {
      btn.setAttribute('aria-expanded', tak ? 'true' : 'false');
      panel.hidden = !tak;
      if (tak) S.h.focus();
    }
    btn.addEventListener('click', function () { otworz(panel.hidden); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) { otworz(false); btn.focus(); } });
    document.addEventListener('pointerdown', function (e) { if (!panel.hidden && !w.contains(e.target)) otworz(false); });
    pokaz(start, false);
  }
  void zbuduj;   /* 13.10: widżet wyłączony (uwaga usera) — tylko ?tlo= */
})();
