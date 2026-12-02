/* hf-naglowek.js — nagłówek języka „hf” (strona główna v2, landing v3, podstrony hf.podstrona, pełny nagłówek kasy).
   1. Stan nawigacji: nad ciemnym hero przezroczysta; gdy dół hero minie dolną krawędź nawigacji — jasna (.is-jasna).
      W tonie jasnym (?ton=jasny) jasna od początku. Przejście tylko przez opacity warstwy ::before (CSS).
      21.10: .is-przyklejona (pasek na górze okna, treść pod nim) — nad ciemnym hero ciemne szkło (warstwa ::after, CSS).
   2. Panele menu (D19): przycisk z aria-expanded/aria-controls, jeden panel naraz, Esc zamyka i oddaje fokus,
      klik poza panelem i wybór pozycji zamykają. Panel konta (.hf-nav__konto) działa tak samo — przycisk jest w
      .hf-nav__item--panel, więc pointerdown na nim nie zamyka panelu, a ponowny klik go zamyka.
   3. Szuflada mobilna (< 1024 px, runda M 12.10): przycisk „Menu” (aria-expanded, aria-controls="hf-szuflada"),
      nawigacja jasna także nad ciemnym hero, strona pod spodem się nie przewija; Esc zamyka (najpierw otwarty panel,
      potem szufladę) i oddaje fokus przyciskowi; wybór linku, klik poza nagłówkiem, wyjście fokusu z nagłówka
      i przejście na szerokość desktopową zamykają. Od 14.10: reszta strony inert, Tab krąży w nagłówku (pułapka fokusu).
   4. Kopiowanie (data-hf-kopiuj="tekst"): schowek + komunikat w najbliższym [data-hf-kopiuj-stan] (aria-live).
   5. Pasek pod nawigacją (.hf-pasek-pod-nav, runda M krok 5): wartownik przed paskiem + IntersectionObserver → .is-przyklejony
      (linia dolna tylko, gdy pasek jest przyklejony pod nawigacją).
   6. Fokus nieprzysłonięty (PLAN V-06): Tab po przewinięciu myszą — korekta przewinięcia, gdy fokus z klawiatury jest pod nawigacją,
      paskiem albo przyklejonym nagłówkiem tabeli (WCAG 2.4.11).
   7. Logo (23.10): najechanie myszą — „4” wyjeżdża górą, nowa wjeżdża od dołu (WAAPI, 360 ms, reduce = bez ruchu).
   8. Ruch menu (27.10 c, propozycja B „Z wyzwalacza” + minimalny stagger; style w hf-motyw.css): transform-origin panelu = środek przycisku
      (--hf-panel-origin), przełączenie panel → panel bez ruchu (data-hf-bez-ruchu na 2 klatki), listy w szufladzie rozwijane ruchem
      (WAAPI: wysokość + opacity, 200 / 160 ms --hf-ease), przy zamknięciu szuflady listy zwijają się dopiero, gdy arkusz wyjedzie (220 ms).
      prefers-reduced-motion: reduce — wszystko od razu, bez ruchu.
   10. Mega menu „Usługi” (1.12, makieta): panel szeroki jak treść, przesunięty w lewo, gdy wystawałby za prawy margines (polozMega). */
(function () {
  'use strict';
  var nav = document.getElementById('hf-nav');
  if (!nav) return;
  var root = document.documentElement;
  var jasnyTon = root.getAttribute('data-hf-ton') === 'jasny';
  var hero = document.querySelector('.hf-hero');
  var stanJasna = false, menuOtwarte = false;

  function odswiez() { nav.classList.toggle('is-jasna', stanJasna || menuOtwarte); }
  if (jasnyTon || !hero || !('IntersectionObserver' in window)) {
    stanJasna = true; odswiez();
  } else {
    /* obserwujemy całe hero z obszarem przyciętym o wysokość nawigacji: hero „widoczne” = jego dół jest poniżej
       dolnej krawędzi nawigacji. Każde przejście góra ↔ dół zmienia stan przecięcia, więc wywołanie zawsze przychodzi. */
    var h = nav.getBoundingClientRect().height || 79;
    new IntersectionObserver(function (wpisy) { stanJasna = !wpisy[0].isIntersecting; odswiez(); },
      { rootMargin: '-' + Math.round(h) + 'px 0px 0px 0px' }).observe(hero);
  }

  /* 21.10: .is-przyklejona — pasek stoi na górze okna, a pod nim przewija się treść (górny pasek już zjechał). Nad ciemnym hero daje
     ciemne szkło (hf-motyw.css .hf-nav::after); u samej góry strony pasek zostaje przezroczysty, bo pod nim nic nie przejeżdża.
     Liczone przy scroll / resize / load (rAF) — działa też przy skoku do kotwicy i przywróconym przewinięciu. */
  var przyklejona = null, czekaP = false;
  function ustawPrzyklejona() {
    czekaP = false;
    var p = (window.pageYOffset || 0) > 0 && nav.getBoundingClientRect().top <= 0.5;
    if (p !== przyklejona) { przyklejona = p; nav.classList.toggle('is-przyklejona', p); }
  }
  function przyklejonaPozniej() { if (!czekaP) { czekaP = true; requestAnimationFrame(ustawPrzyklejona); } }
  addEventListener('scroll', przyklejonaPozniej, { passive: true });
  addEventListener('resize', przyklejonaPozniej);
  addEventListener('load', ustawPrzyklejona);
  ustawPrzyklejona();

  /* ── panele (Usługi, Dla kogo, konto) ── */
  var przyciski = [].slice.call(nav.querySelectorAll('.hf-nav__btn[aria-controls]'));
  var mq = window.matchMedia('(max-width: 63.9375em)');
  var spokojM = window.matchMedia('(prefers-reduced-motion: reduce)');
  var EASE = 'cubic-bezier(0.23, 1, 0.32, 1)';   /* = --hf-ease (hf-motyw.css) */
  function mnoznik() { return parseFloat(getComputedStyle(root).getPropertyValue('--hf-menu-x')) || 1; }   /* tylko ocena ruchu (zrzuty klatek) */
  function panel(b) { return document.getElementById(b.getAttribute('aria-controls')); }
  /* 27.10 c: [hidden] panelu z ruchem. Desktop — przejścia CSS (visibility + opacity + scale), tu tylko transform-origin w środku przycisku
     (offsetLeft przycisku i panelu liczony od tej samej pozycji .hf-nav__item). Szuflada — rozwijanie listy: wysokość od bieżącej (przerwanie
     rusza z miejsca, w którym lista jest) do treści albo do 0; bez ruchu przy zamkniętej szufladzie i przy „ogranicz ruch”. */
  function ustawPanel(b, otworz) {
    var p = panel(b);
    if (!p) return;
    var ruch = mq.matches && menuOtwarte && !spokojM.matches && typeof p.animate === 'function';
    var h0 = ruch ? p.getBoundingClientRect().height : 0;
    if (p.hfRuch) { p.hfRuch.cancel(); p.hfRuch = null; }
    if (otworz && !mq.matches) {
      polozMega(b, p);
      p.style.setProperty('--hf-panel-origin', Math.round(b.offsetLeft + b.offsetWidth / 2 - p.offsetLeft) + 'px 0');
    }
    p.hidden = !otworz;
    if (!ruch) return;
    var m = mnoznik();
    if (otworz) {
      var h = p.getBoundingClientRect().height, pb = getComputedStyle(p).paddingBottom;
      p.style.overflow = 'hidden';
      p.hfRuch = p.animate([{ height: h0 + 'px', paddingBottom: '0px', opacity: 0 }, { height: h + 'px', paddingBottom: pb, opacity: 1 }], { duration: 200 * m, easing: EASE });
      p.hfRuch.onfinish = p.hfRuch.oncancel = function () { p.style.overflow = ''; };
    } else if (h0 > 0) {
      p.hfRuch = p.animate([{ height: h0 + 'px', opacity: 1, visibility: 'visible' }, { height: '0px', opacity: 0, visibility: 'visible' }], { duration: 160 * m, easing: EASE });
    }
  }
  /* 1.12: mega menu „Usługi” (.hf-panel--mega, szerokie jak treść) — gdy od lewej krawędzi pozycji (−20 px z CSS) wystawałoby za prawy margines
     paska (--hf-margin = padding .hf-nav__in), przesuwamy je w lewo; nigdy dalej niż do lewego marginesu. Tylko desktop; w szufladzie left z CSS. */
  function polozMega(b, p) {
    if (!p.classList.contains('hf-panel--mega')) return;
    p.style.left = '';
    if (mq.matches) return;
    var m = parseFloat(getComputedStyle(nav.querySelector('.hf-nav__in') || nav).paddingLeft) || 16;
    var l0 = parseFloat(getComputedStyle(p).left) || 0, x = b.parentNode.getBoundingClientRect().left + l0;
    var x2 = Math.max(m, Math.min(x, root.clientWidth - m - p.offsetWidth));
    if (Math.abs(x2 - x) > 0.5) p.style.left = Math.round(l0 + x2 - x) + 'px';
  }
  addEventListener('resize', function () {
    przyciski.forEach(function (b) { if (b.getAttribute('aria-expanded') === 'true') polozMega(b, panel(b)); });
  });
  function bezRuchu() {   /* przełączenie panel → panel (desktop): drugi panel już „jest”, bez wejścia i wyjścia */
    nav.setAttribute('data-hf-bez-ruchu', '');
    requestAnimationFrame(function () { requestAnimationFrame(function () { nav.removeAttribute('data-hf-bez-ruchu'); }); });
  }
  function zamknij(b, fokus) {
    if (b.getAttribute('aria-expanded') !== 'true') return false;
    b.setAttribute('aria-expanded', 'false'); ustawPanel(b, false);
    if (fokus) b.focus();
    return true;
  }
  function zamknijWszystkie(oprocz) { przyciski.forEach(function (b) { if (b !== oprocz) zamknij(b, false); }); }
  przyciski.forEach(function (b) {
    b.addEventListener('click', function () {
      var otwarty = b.getAttribute('aria-expanded') === 'true';
      if (!otwarty && !mq.matches && przyciski.some(function (x) { return x !== b && x.getAttribute('aria-expanded') === 'true'; })) bezRuchu();
      zamknijWszystkie(b);
      b.setAttribute('aria-expanded', otwarty ? 'false' : 'true');
      ustawPanel(b, !otwarty);
    });
    panel(b).addEventListener('click', function (e) { if (e.target.closest('a')) zamknij(b, false); });
  });

  /* ── szuflada mobilna ── */
  var menuBtn = nav.querySelector('.hf-nav__menu-btn');
  var szuflada = menuBtn && document.getElementById(menuBtn.getAttribute('aria-controls'));
  var czasZwin = 0;   /* 27.10 c: zwinięcie list w szufladzie po wyjeździe arkusza */
  /* 14.10 (responsywność, skill responsive §6/§15): otwarta szuflada zasłania stronę, więc działa jak okno modalne —
     reszta strony (rodzeństwo nagłówka w <body>: skip link, top bar, <main>, stopka, widżety) dostaje inert (czytnik i Tab jej
     nie widzą), a Tab / Shift+Tab krążą w nagłówku: logo → „Menu” → pozycje szuflady → z powrotem do logo. */
  var zablokowane = [];
  function zablokujReszte(tak) {
    if (tak) {
      zablokowane = [].filter.call(document.body.children, function (el) { return el !== nav && !el.contains(nav) && el.tagName !== 'SCRIPT' && !el.inert; });
      zablokowane.forEach(function (el) { el.inert = true; });
    } else {
      zablokowane.forEach(function (el) { el.inert = false; });
      zablokowane = [];
    }
  }
  function fokusowalne() {
    return [].filter.call(nav.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])'),
      function (el) { return el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden'; });
  }
  function ustawMenu(otworz, fokus) {
    if (!menuBtn || !szuflada || menuOtwarte === otworz) return;
    if (czasZwin) { clearTimeout(czasZwin); czasZwin = 0; if (otworz) zamknijWszystkie(null); }   /* ponowne otwarcie w trakcie wyjazdu: listy zwinięte od razu */
    menuOtwarte = otworz;
    menuBtn.setAttribute('aria-expanded', otworz ? 'true' : 'false');
    nav.classList.toggle('is-menu', otworz);
    root.classList.toggle('hf-menu-otwarte', otworz);
    zablokujReszte(otworz);
    if (otworz) {
      szuflada.style.setProperty('--hf-szuflada-max', Math.max(240, window.innerHeight - nav.getBoundingClientRect().bottom) + 'px');
    } else {
      /* 27.10 c: arkusz wyjeżdża w całości (220 ms) — rozwinięte listy zwijają się dopiero potem, żeby treść nie skakała w trakcie ruchu */
      if (mq.matches && !spokojM.matches) czasZwin = setTimeout(function () { czasZwin = 0; if (!menuOtwarte) zamknijWszystkie(null); }, 220 * mnoznik());
      else zamknijWszystkie(null);
      if (fokus) menuBtn.focus();
    }
    odswiez();
  }
  if (menuBtn && szuflada) {
    menuBtn.addEventListener('click', function () { ustawMenu(!menuOtwarte, false); });
    szuflada.addEventListener('click', function (e) {
      var a = e.target.closest('a[href]');
      if (a && mq.matches) ustawMenu(false, false);
    });
    nav.addEventListener('focusout', function (e) {
      if (menuOtwarte && e.relatedTarget && !nav.contains(e.relatedTarget)) ustawMenu(false, false);
    });
    var naZmiane = function () { if (!mq.matches) ustawMenu(false, false); };
    if (mq.addEventListener) mq.addEventListener('change', naZmiane); else mq.addListener(naZmiane);
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Tab' && menuOtwarte) {   /* pułapka fokusu w otwartej szufladzie (14.10) */
      var f = fokusowalne();
      if (!f.length) return;
      var pierwszy = f[0], ostatni = f[f.length - 1], tu = document.activeElement;
      if (e.shiftKey && (tu === pierwszy || !nav.contains(tu))) { e.preventDefault(); ostatni.focus(); }
      else if (!e.shiftKey && (tu === ostatni || !nav.contains(tu))) { e.preventDefault(); pierwszy.focus(); }
      return;
    }
    if (e.key !== 'Escape') return;
    var byl = false;
    przyciski.forEach(function (b) { if (zamknij(b, true)) byl = true; });
    if (!byl && menuOtwarte) ustawMenu(false, true);
  });
  document.addEventListener('pointerdown', function (e) {
    /* 27.10 c: stuknięcie w „Menu” (zamknięcie szuflady) nie zwija list od razu — zwiną się po wyjeździe arkusza (ustawMenu) */
    if (!e.target.closest('.hf-nav__item--panel, .hf-nav__menu-btn')) zamknijWszystkie(null);
    if (menuOtwarte && !nav.contains(e.target)) ustawMenu(false, false);
  });

  /* ── pasek pod nawigacją: wartownik 0 px tuż przed paskiem; gdy zniknie pod nawigacją, pasek jest przyklejony ──
     IntersectionObserver nie zgłasza skoku przewinięcia, który przenosi wartownika spod dolnej krawędzi okna od razu nad nawigację
     (kotwica, przewinięcie programowe, Home/End): stan „poza” → „poza”. Dlatego stan liczymy też przy scroll / resize / load
     (12.10, z obejścia w artykule). Ukryty pasek (pasek spisu ≥ 1024) nigdy nie jest „przyklejony”. */
  var paski = [].map.call(document.querySelectorAll('.hf-pasek-pod-nav'), function (p) {
    var w = document.createElement('span');
    w.className = 'hf-pasek-pod-nav__wartownik'; w.setAttribute('aria-hidden', 'true');
    p.before(w);
    return { p: p, w: w };
  });
  if (paski.length) {
    var navH = function () { return parseFloat(getComputedStyle(root).getPropertyValue('--hf-nav-h')) || 79; };
    var czeka = false;
    var ustawPaski = function () {
      czeka = false;
      var h = navH();
      paski.forEach(function (x) { x.p.classList.toggle('is-przyklejony', getComputedStyle(x.p).display !== 'none' && x.w.getBoundingClientRect().top < h + 1); });
    };
    var pozniej = function () { if (!czeka) { czeka = true; requestAnimationFrame(ustawPaski); } };
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(pozniej, { rootMargin: '-' + (navH() + 1) + 'px 0px 0px 0px', threshold: 0 });
      paski.forEach(function (x) { io.observe(x.w); });
    }
    addEventListener('scroll', pozniej, { passive: true });
    addEventListener('resize', pozniej);
    addEventListener('load', ustawPaski);
    ustawPaski();
  }

  /* ── fokus nieprzysłonięty (PLAN V-06, WCAG 2.4.11, 15.10): po przewinięciu myszą Tab może zostawić fokus pod nawigacją, paskiem pod
     nawigacją albo przyklejonym nagłówkiem tabeli — przeglądarka nie przewija, bo element jest w oknie. Korekta tylko dla fokusu z klawiatury
     (:focus-visible), tylko gdy coś przyklejonego go zakrywa, bez animacji (Z14). Kasa (własny pasek, --ck-sticky-top) i landing v3 bez zmian;
     okna (dialog) i sam nagłówek pomijamy. ── */
  if (!root.classList.contains('ck') && !root.classList.contains('v3')) {
    var zakryteDo = function (el) {
      var dol = 0, nr = nav.getBoundingClientRect();
      if (nr.height && nr.bottom > 0) dol = nr.bottom;
      [].forEach.call(document.querySelectorAll('.hf-pasek-pod-nav'), function (s) {
        var r = s.getBoundingClientRect();
        if (r.height && r.top <= dol + 1 && r.bottom > dol) dol = r.bottom;
      });
      var tab = el.closest('table'), th = tab && tab.querySelector('thead th');
      if (th && getComputedStyle(th).position === 'sticky') {
        var t = th.getBoundingClientRect();
        if (t.height > 2 && t.top <= dol + 1 && t.bottom > dol) dol = t.bottom;
      }
      return dol;
    };
    document.addEventListener('focusin', function (e) {
      var el = e.target;
      if (!el || !el.closest || el.closest('dialog, .hf-nav, .hf-pasek-pod-nav')) return;
      try { if (!el.matches(':focus-visible')) return; } catch (x) { return; }
      requestAnimationFrame(function () {   /* po ewentualnym przewinięciu przez przeglądarkę */
        if (document.activeElement !== el) return;
        var r = el.getBoundingClientRect(), dol = zakryteDo(el);
        if (r.height && r.bottom > 0 && r.top < innerHeight && r.top < dol + 4) window.scrollBy(0, Math.round(r.top - dol - 16));
      });
    });
  }

  /* ── 7. logo: „4” od dołu na miejsce bieżącej (23.10, uwaga usera #9; skill animate) ──
     Najechanie myszą na logo (hover: hover, pointer: fine; z klawiatury bez ruchu — Z14) przesuwa grupę dwóch „4” w oknie
     .hf-nav__logo-4w o wysokość logo w górę: bieżąca wyjeżdża górą, kopia wjeżdża od dołu. Raz na wejście kursora — kolejne
     wejście w trakcie ruchu nie restartuje (WAAPI bez fill: po końcu grupa wraca do 0, na miejscu stoi identyczna „4”).
     360 ms --hf-ease (mocne ease-out), tylko transform; prefers-reduced-motion: bez ruchu. */
  var logo4 = nav.querySelector('.hf-nav__logo-4'), logoA = nav.querySelector('.hf-nav__logo');
  if (logo4 && logoA && logo4.animate && window.matchMedia) {
    var mysz = matchMedia('(hover: hover) and (pointer: fine)'), spokoj = matchMedia('(prefers-reduced-motion: reduce)');
    var ruch4 = null, H4 = 21.3334;   /* = hf.LOGO_VB[1] (jednostki viewBox; transform CSS w px = jednostki użytkownika SVG) */
    logoA.addEventListener('pointerenter', function (e) {
      if (e.pointerType !== 'mouse' || !mysz.matches || spokoj.matches) return;
      if (ruch4 && ruch4.playState === 'running') return;
      ruch4 = logo4.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-' + H4 + 'px)' }],
                            { duration: 360, easing: 'cubic-bezier(.23, 1, .32, 1)' });
    });
  }

  /* ── kopiowanie (np. „Kopiuj numer” w karcie AOG) ── */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-hf-kopiuj]');
    if (!b) return;
    var tekst = b.getAttribute('data-hf-kopiuj');
    var stan = b.parentNode && b.parentNode.querySelector('[data-hf-kopiuj-stan]');
    function ok() {
      b.classList.add('is-skopiowano');
      if (stan) stan.textContent = 'Skopiowano: ' + tekst;
      window.setTimeout(function () { b.classList.remove('is-skopiowano'); if (stan) stan.textContent = ''; }, 2400);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(tekst).then(ok, function () { if (stan) stan.textContent = tekst; });
    else if (stan) stan.textContent = tekst;
  });

  /* ── 9. okruszki < 37,5em (28.10 e, Responsywność C — zgłoszenie agenta B): pasek przewija się w poziomie w swoim obrębie (hf-sekcje.css),
     a gdy rodzice się nie mieszczą, bieżący poziom stał za prawą krawędzią (320 px karta-spec: „Szkolenia specjalistyczne ›” i nic dalej).
     Pokaż koniec ścieżki: scrollLeft na koniec po starcie i po zmianie szerokości (tylko gdy lista faktycznie się przewija; strona się nie rusza).
     Wzór: hf-capability.js okruszki() (tam także po podmianie zakresu). ── */
  var okruszki = [].slice.call(document.querySelectorAll('.hf-okruszki__lista'));
  if (okruszki.length) {
    var doKonca = function () { okruszki.forEach(function (o) { if (o.scrollWidth > o.clientWidth + 1) o.scrollLeft = o.scrollWidth; }); };
    doKonca();
    /* ResizeObserver (zmiana szerokości paska — także obrót telefonu) zamiast „resize” z opóźnieniem: przewinięcie przed malowaniem klatki */
    if ('ResizeObserver' in window) { var ro = new ResizeObserver(doKonca); okruszki.forEach(function (o) { ro.observe(o); }); }
    else window.addEventListener('resize', doKonca);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(doKonca);   /* szerokość liczona po załadowaniu kroju */
  }
})();
