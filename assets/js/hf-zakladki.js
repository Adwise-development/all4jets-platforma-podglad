/* hf-zakladki.js — 576 (29.10 a, uwaga usera: „Czy jak wybieramy w tabie dłuższą etykietę, to możemy smooth animować tabów?”).
   WSPÓLNY suwak wskaźnika aktywnej zakładki / segmentu / chipa (ładowany na każdej podstronie: hf.BAZA_JS, strona główna: glowna_v2.JS).
   • Rejestr GRUPY niżej: selektor grupy, elementu i atrybutu stanu (aria-selected / aria-pressed / aria-current). Skrypt strony zmienia
     tylko atrybut stanu — suwak sam to widzi (MutationObserver) i jedzie. Nowa grupa = jeden wiersz w GRUPY, bez kopiowania kodu.
   • Wygląd suwaka = wygląd aktywnego elementu przeczytany z CSS strony (tło, obrys, promień, cień); aktywny element dostaje wygląd
     nieaktywnego (zmienne --hf-suwak-n-* z sąsiada) — style: hf-sekcje.css blok „576”. Tryb „pod”: nieaktywne bez tła → suwak pod tekstem
     (wypełnienie jedzie pod etykietami); „nad”: nieaktywne z tłem → suwak = sam obrys nad elementami (tło zostaje na elemencie).
   • Ruch: FLIP na transform (translate + scale z bieżącej klatki → 0), WAAPI 240 ms --hf-ease-ruch (jak wskaźnik zakładek Mojego konta);
     przerwanie w połowie = dojazd od bieżącej klatki. Rozmiar spoczynkowy = dokładny rozmiar aktywnego elementu (scale tylko w ruchu).
     Ruch tylko po kliknięciu / dotknięciu (skill emil-design-eng: zmian z klawiatury nie animujemy), bez ruchu: klawiatura, adres, zmiana
     rozmiaru, prefers-reduced-motion, forced-colors (tam suwak wyłączony — zostaje natywny wygląd strony). Bez JS: natywny wygląd.
   • Etykiety, które w stanie aktywnym grubieją (pogrub: true), mają zarezerwowaną szerokość pogrubionego tekstu ([data-hf-et] + ::before
     w hf-sekcje.css) — zakładka nie zmienia szerokości przy wyborze, sąsiedzi nie skaczą.
   • odbitka: true (ciemne wypełnienie z jasnym tekstem): pod ciemnym suwakiem przejeżdżającym przez sąsiednie etykiety atrament znikałby
     na atramencie. Nad elementami leży warstwa z kopią etykiet w kolorze aktywnym, przycięta (clip-path: inset) dokładnie do prostokąta
     suwaka i animowana razem z nim (technika „tabs with perfect color transitions”, skill emil-design-eng) — w każdej klatce tekst
     nad suwakiem jest jasny, poza nim ciemny. */
(function () {
  'use strict';
  if (!window.MutationObserver) return;
  var mm = window.matchMedia ? function (q) { return window.matchMedia(q); } : function () { return { matches: false }; };
  var SUWAK = !!(window.ResizeObserver && Element.prototype.animate) && !mm('(forced-colors: active)').matches;   // forced-colors: natywny wygląd
  var RM = mm('(prefers-reduced-motion: reduce)');
  var CZAS = 240;
  var KRZYWA = (getComputedStyle(document.documentElement).getPropertyValue('--hf-ease-ruch') || '').trim() || 'cubic-bezier(0.77, 0, 0.175, 1)';
  var GRUPY = [
    { g: '.site-footer .legal__tabs', el: '.legal__tab', st: 'aria-selected' },     // stopka: „Dane spółek” (każda strona)
    { g: '.hf-ceny__seg', el: '.hf-ceny__b', st: 'aria-pressed', pogrub: true },  // ceny brutto / netto (e-learning, karty kursów, listy)
    { g: '.wpk-seg', el: '.wpk-seg__b', st: 'aria-pressed', odbitka: true },        // wiedza podstawowa: kategoria licencji (biały tekst na atramencie)
    { g: '.hf-chipy', el: '.hf-chip', st: 'aria-current', pogrub: true }            // chipy-filtry treści (certyfikaty, Moje konto → Zespół)
  ];

  function przezroczyste(c) { return !c || c === 'transparent' || /rgba?\([^)]*,\s*0(\.0+)?\)$/.test(c.replace(/\s+/g, ' ')); }
  function wlaczony(e, st) { var v = e.getAttribute(st); return v !== null && v !== 'false'; }

  function etykiety(lista) {   // rezerwacja szerokości pogrubionej etykiety (hf.chipy wstawia data-hf-et w HTML; tu — dla reszty)
    lista.forEach(function (e) {
      var t = e.querySelector('[data-hf-et]') || (e.children.length ? e.querySelector(':scope > span') : e);
      if (t && !t.hasAttribute('data-hf-et')) t.setAttribute('data-hf-et', t.textContent.replace(/\s+/g, ' ').trim());
    });
  }

  function grupa(def, g) {
    if (g.__hfSuwak) return;
    var lista = [].slice.call(g.querySelectorAll(def.el));
    if (lista.length < 2 || !lista.some(function (e) { return e.hasAttribute(def.st); })) return;   // bez stanu wyboru (np. chipy-linki „Zapytaj” w Wiedzy) — nie zakładki
    g.__hfSuwak = true;
    if (def.pogrub) etykiety(lista);
    lista.forEach(function (e) { e.setAttribute('data-hf-suwak-el', ''); });
    var s = document.createElement(/^(UL|OL)$/.test(g.tagName) ? 'li' : 'span');
    s.className = 'hf-suwak'; s.setAttribute('aria-hidden', 'true'); s.hidden = true;
    g.appendChild(s);   // na końcu: nie psuje :first-child / „+” elementów grupy (np. .wpk-seg__b:first-child)
    var wyglad = false, akt = null, ruch = 0, anim = null, o = null, oAnim = null, kolorAkt = '';
    if (def.odbitka) {
      o = document.createElement(s.tagName); o.className = 'hf-suwak-odb'; o.setAttribute('aria-hidden', 'true'); o.inert = true; o.hidden = true;
      g.appendChild(o);
    }
    function odbitka(ox, oy) {   // kopie etykiet w miejscu elementów (te same wymiary, krój, wcięcia, obrys przezroczysty) w kolorze aktywnym
      o.textContent = '';
      lista.forEach(function (e) {
        var r = e.getBoundingClientRect(), c = getComputedStyle(e), k = document.createElement('span');
        k.className = 'hf-suwak-odb__e'; k.textContent = e.textContent.replace(/\s+/g, ' ').trim();
        ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'letterSpacing', 'lineHeight', 'paddingLeft', 'paddingRight', 'paddingTop', 'paddingBottom',
         'borderTopWidth', 'borderRightWidth', 'borderBottomWidth', 'borderLeftWidth', 'textTransform'].forEach(function (p) { k.style[p] = c[p]; });
        k.style.color = kolorAkt;
        k.style.width = r.width + 'px'; k.style.height = r.height + 'px';
        k.style.transform = 'translate(' + (r.left - ox) + 'px, ' + (r.top - oy) + 'px)';
        o.appendChild(k);
      });
      o.hidden = false;
    }
    function klip(x, y, w, h) { return 'inset(' + y + 'px ' + (g.clientWidth - x - w) + 'px ' + (g.clientHeight - y - h) + 'px ' + x + 'px)'; }

    function aktywny() { for (var i = 0; i < lista.length; i++) if (wlaczony(lista[i], def.st)) return lista[i]; return null; }
    function czytajWyglad(a) {   // raz: wygląd aktywnego (suwak) i nieaktywnego (aktywny element pod suwakiem)
      var n = null;
      for (var i = 0; i < lista.length; i++) if (lista[i] !== a) { n = lista[i]; break; }
      if (!n) return false;
      var ca = getComputedStyle(a), cn = getComputedStyle(n), pod = przezroczyste(cn.backgroundColor);
      g.setAttribute('data-hf-suwak-tryb', pod ? 'pod' : 'nad');
      g.style.setProperty('--hf-suwak-n-bg', cn.backgroundColor);
      g.style.setProperty('--hf-suwak-n-obrys', cn.borderTopColor);
      g.style.setProperty('--hf-suwak-n-cien', cn.boxShadow);
      s.style.backgroundColor = pod ? ca.backgroundColor : 'transparent';
      s.style.borderWidth = ca.borderTopWidth + ' ' + ca.borderRightWidth + ' ' + ca.borderBottomWidth + ' ' + ca.borderLeftWidth;
      s.style.borderColor = ca.borderTopColor + ' ' + ca.borderRightColor + ' ' + ca.borderBottomColor + ' ' + ca.borderLeftColor;
      s.style.borderRadius = ca.borderTopLeftRadius + ' ' + ca.borderTopRightRadius + ' ' + ca.borderBottomRightRadius + ' ' + ca.borderBottomLeftRadius;
      s.style.boxShadow = ca.boxShadow;
      if (o) { kolorAkt = ca.color; o.style.backgroundColor = ca.backgroundColor; g.setAttribute('data-hf-suwak-odb', ''); g.style.setProperty('--hf-suwak-n-kolor', cn.color); }   // tło odbitki = wypełnienie aktywnego (po przycięciu = suwak; jasny tekst ma pod sobą ciemne tło także dla audytów kontrastu)
      if (getComputedStyle(g).position === 'static') g.style.position = 'relative';
      return true;
    }
    function cisza() {   // włączenie / ponowne pokazanie: aktywny element traci własny wygląd bez przejścia 150 ms (inaczej dwa obrysy przez chwilę)
      g.setAttribute('data-hf-suwak-cisza', '');
      void getComputedStyle(lista[0]).backgroundColor;
      requestAnimationFrame(function () { g.removeAttribute('data-hf-suwak-cisza'); });
    }
    function ukryj() {
      if (anim) { anim.cancel(); anim = null; }
      if (oAnim) { oAnim.cancel(); oAnim = null; }
      if (o) o.hidden = true;
      s.hidden = true; g.removeAttribute('data-hf-suwak'); g.removeAttribute('data-hf-suwak-ruch');
      if (akt) akt.removeAttribute('data-hf-suwak-akt');
    }
    function ustaw(zRuchem) {
      var a = aktywny();
      var gr = g.getBoundingClientRect(), r = a && a.getBoundingClientRect();
      if (!a || !gr.width || !r.width) { if (akt && akt !== a) akt.removeAttribute('data-hf-suwak-akt'); akt = a; ukryj(); return; }
      if (!wyglad) { if (a.hasAttribute('data-hf-suwak-akt')) a.removeAttribute('data-hf-suwak-akt'); wyglad = czytajWyglad(a); if (!wyglad) return; }
      var bylo = !s.hidden && g.hasAttribute('data-hf-suwak') ? s.getBoundingClientRect() : null;   // bieżąca klatka (także w połowie ruchu)
      var ox = gr.left + g.clientLeft - g.scrollLeft, oy = gr.top + g.clientTop - g.scrollTop;
      var x = r.left - ox, y = r.top - oy, w = r.width, h = r.height;
      if (anim) { anim.cancel(); anim = null; }
      if (oAnim) { oAnim.cancel(); oAnim = null; }
      if (akt && akt !== a) akt.removeAttribute('data-hf-suwak-akt');
      var nowy = !g.hasAttribute('data-hf-suwak');
      if (nowy) cisza();
      a.setAttribute('data-hf-suwak-akt', ''); akt = a;
      s.hidden = false; g.setAttribute('data-hf-suwak', '');
      s.style.width = w + 'px'; s.style.height = h + 'px';
      s.style.transform = 'translate(' + x + 'px, ' + y + 'px)';
      var ux = gr.left + g.clientLeft, uy = gr.top + g.clientTop;   // odbitka leży na polu wewnętrznym grupy (bez przewijania — grupy z odbitką się nie przewijają)
      if (o) { odbitka(ux, uy); o.style.clipPath = klip(r.left - ux, r.top - uy, w, h); }
      if (!zRuchem || !bylo || RM.matches) { g.removeAttribute('data-hf-suwak-ruch'); return; }
      var px = bylo.left - ox, py = bylo.top - oy, sx = bylo.width / w, sy = bylo.height / h;
      if (Math.abs(px - x) < 0.5 && Math.abs(py - y) < 0.5 && Math.abs(sx - 1) < 0.01 && Math.abs(sy - 1) < 0.01) return;
      g.setAttribute('data-hf-suwak-ruch', '');   // kolor etykiet w tym samym czasie i krzywej co suwak (hf-sekcje.css)
      anim = s.animate([{ transform: 'translate(' + px + 'px, ' + py + 'px) scale(' + sx + ', ' + sy + ')' },
                        { transform: 'translate(' + x + 'px, ' + y + 'px)' }], { duration: CZAS, easing: KRZYWA });
      if (o) oAnim = o.animate([{ clipPath: klip(bylo.left - ux, bylo.top - uy, bylo.width, bylo.height) }, { clipPath: o.style.clipPath }],
                               { duration: CZAS, easing: KRZYWA });
      var ta = anim;
      ta.onfinish = function () { if (anim === ta) { anim = null; g.removeAttribute('data-hf-suwak-ruch'); } };
    }

    // ruch tylko po wskazaniu (mysz, dotyk, pióro) — zmiana stanu w ciągu 800 ms od pointerdown w grupie
    g.addEventListener('pointerdown', function () { ruch = Date.now(); }, true);
    g.addEventListener('keydown', function () { ruch = 0; }, true);
    new MutationObserver(function () {
      var a = aktywny();
      if (a === akt && g.hasAttribute('data-hf-suwak')) return;
      var zRuchem = ruch && Date.now() - ruch < 800;
      ruch = 0;
      ustaw(zRuchem);
    }).observe(g, { attributes: true, attributeFilter: [def.st], subtree: true });
    var ro = new ResizeObserver(function () { ustaw(false); });
    ro.observe(g);
    lista.forEach(function (e) { ro.observe(e); });
  }

  /* 576 b — „Wyczyść filtry / wszystko” tylko od 2 pigułek (ukrywa CSS :has w hf-pasek-narzedzi.css). Strażnik fokusu: gdyby fokus stał
     na przycisku, który właśnie znika (zostaje 1 pigułka), przechodzi na „×” tej pigułki — nie ginie na <body>. */
  var WIERSZE = [['.hf-pn-aktywne', '.hf-pn-aktywny', '.hf-pn-aktywne__wyczysc'], ['.cl-aktywne', '.cl-aktywny', '.cl-aktywne__wyczysc'],
                 ['.sl-aktywne', '.sl-aktywny', '.sl-aktywne__wyczysc']];
  function wiersze() {
    WIERSZE.forEach(function (w) {
      [].forEach.call(document.querySelectorAll(w[0]), function (r) {
        new MutationObserver(function () {
          var b = r.querySelector(w[2]), p = r.querySelectorAll(w[1]);
          if (b && document.activeElement === b && p.length < 2) (p[0] || r.closest('form') || document.body).focus({ preventScroll: true });
        }).observe(r, { childList: true, subtree: true });
      });
    });
  }

  function start() {
    if (SUWAK) GRUPY.forEach(function (def) { [].forEach.call(document.querySelectorAll(def.g), function (g) { grupa(def, g); }); });
    wiersze();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
