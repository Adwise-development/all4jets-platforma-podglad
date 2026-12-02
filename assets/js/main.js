/* =====================================================================
   ALL4JETS · landing targowy · zachowania strony (KONCEPCJA 3.9 pkt 1–8)
   Strona działa bez JS: kotwice, <details>, natywna walidacja formularza.
   Ładowany z `defer` na końcu <body>, po validators.js i form-validation.js.
   ===================================================================== */
(function () {
  'use strict';

  var doc = document;
  var root = doc.documentElement;

  /* ------------------------------------------------------------------
     1. Flagi wariantów. Klasy nadaje skrypt w <head> (przed malowaniem);
        tu tylko powtórka na wypadek kopii strony bez tego skryptu
        oraz przestawienie mapy teł dla ?wariant=b (rozdz. 5).
     ------------------------------------------------------------------ */
  var params;
  try { params = new URLSearchParams(location.search); } catch (e) { params = null; }
  if (params) {
    if (params.has('plakietka')) root.classList.add('has-proof');
    if (params.get('mikrodane') === 'wiersze') root.classList.add('facts-rows');
    if (params.get('wariant') === 'b') root.classList.add('variant-b');
    if (params.has('jasny')) root.classList.add('variant-light');
    if (params.has('propozycje')) root.classList.add('has-proposals');
    if (params.has('samolot')) root.classList.add('has-plane');
    if (params.has('import')) root.classList.add('is-import');
    if (params.get('symulacja') === 'blad-sieci') root.classList.add('sim-network-error');
  }

  // ?samolot bez skryptu inline (np. kopia strony): wstaw warstwy sceny z <template>
  if (root.classList.contains('has-plane')) {
    var sceneTpl = doc.getElementById('hero-scene');
    if (sceneTpl && sceneTpl.content) sceneTpl.replaceWith(sceneTpl.content.cloneNode(true));
  }

  // Wariant jasny: sekcje 2–5 na #EAFBFF, hero i rezerwacja zostają ciemne
  if (root.classList.contains('variant-light')) {
    ['sec-where', 'sec-offer', 'sec-downloads', 'sec-team'].forEach(function (id) {
      var s = doc.getElementById(id);
      if (s) s.setAttribute('data-surface', 'light');
    });
  }

  // Wariant B mapy teł: sekcje 2–5 z podstawy (deep) na scenę (stage); komponenty dziedziczą kontekst z CSS
  if (root.classList.contains('variant-b')) {
    ['sec-where', 'sec-offer', 'sec-downloads', 'sec-team'].forEach(function (id) {
      var s = doc.getElementById(id);
      if (s && s.getAttribute('data-surface') === 'deep') s.setAttribute('data-surface', 'stage');
    });
  }

  /* ------------------------------------------------------------------
     2. Nagłówek .is-stuck (§6.12, D17): tło ramy, gdy dolna krawędź hero
        schodzi powyżej 100 px (--scroll-offset) od góry okna.
     ------------------------------------------------------------------ */
  var header = doc.querySelector('.site-header');
  var hero = doc.querySelector('.hero');
  if (header && hero && 'IntersectionObserver' in window) {
    // próg = wysokość nagłówka (76 z odstępem pływającego paska) + 24, jak --scroll-offset
    var stuckAt = header.offsetHeight + 24;
    new IntersectionObserver(function (entries) {
      header.classList.toggle('is-stuck', !entries[0].isIntersecting);
    }, { rootMargin: '-' + stuckAt + 'px 0px 0px 0px', threshold: 0 }).observe(hero);
  }

  /* ------------------------------------------------------------------
     3. Scrollspy z aria-current (A6, §6.12). Cele: kotwice nawigacji
        + #book (cel bez linku). Bieżący = ostatni cel, którego górna
        krawędź ≤ 40% wysokości okna. W hero i w sekcji 6 żaden link
        nie ma aria-current. Brakujące cele (sekcje z etapu B2) pomijamy.
     ------------------------------------------------------------------ */
  var navLinks = Array.prototype.slice.call(doc.querySelectorAll('.nav a[href^="#"]'));
  var spyTargets = navLinks.map(function (a) {
    return { link: a, el: doc.getElementById(a.getAttribute('href').slice(1)) };
  });
  var bookTarget = doc.getElementById('book');
  if (bookTarget) spyTargets.push({ link: null, el: bookTarget });
  spyTargets = spyTargets.filter(function (t) { return t.el; });

  var spyQueued = false;
  function spy() {
    spyQueued = false;
    var line = window.innerHeight * 0.4;
    var current = null;
    spyTargets.forEach(function (t) {
      if (t.el.getBoundingClientRect().top <= line) current = t;
    });
    navLinks.forEach(function (a) {
      if (current && current.link === a) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  }
  if (spyTargets.length) {
    window.addEventListener('scroll', function () {
      if (!spyQueued) { spyQueued = true; window.requestAnimationFrame(spy); }
    }, { passive: true });
    window.addEventListener('resize', spy, { passive: true });
    spy();
  }

  /* ------------------------------------------------------------------
     4. (usunięte 2.10.2026) Link z karty wydarzenia ustawiał pole Event.
        Formularz rezerwuje teraz tylko spotkanie na stoisku MRO Europe,
        więc „Book a meeting” jest zwykłą kotwicą #book.
     ------------------------------------------------------------------ */

  /* ------------------------------------------------------------------
     5. Kalendarz: Day → Hour (zmiana 10, 2.10.2026). Pole Hour aktywne
        dopiero po wyborze dnia. Przedziały 30 min od otwarcia do
        zamknięcia stoiska (data-open / data-close na radiu dnia; w
        produkcji: wolne terminy z kalendarza zespołu). Zmiana dnia
        zachowuje godzinę, jeśli ten przedział istnieje także w nowym dniu.
     ------------------------------------------------------------------ */
  var bookForm = doc.getElementById('book-form');
  var SLOT_MINUTES = 30;
  var RANGE_DASH = '\u2006\u2013\u2006';   // półpauza między liczbami ze spacjami 1/6 em (U+2006) po obu stronach

  function toMinutes(hhmm) {
    var parts = String(hhmm || '').split(':');
    return parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
  }
  function toClock(minutes) {
    var h = Math.floor(minutes / 60), m = minutes % 60;
    return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
  }

  function setupHour(form) {
    var days = form.querySelectorAll('input[name="day"]');
    var hourField = form.querySelector('#hour');
    var hint = form.querySelector('#hour-hint');
    if (!days.length || !hourField) return;

    function describedBy(add) {
      var ids = (hourField.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean)
        .filter(function (id) { return id !== 'hour-hint'; });
      if (add) ids.unshift('hour-hint');
      if (ids.length) hourField.setAttribute('aria-describedby', ids.join(' '));
      else hourField.removeAttribute('aria-describedby');
    }

    function rebuild(day) {
      var previous = hourField.value;
      var options = [new Option('Select from the list', '', true, true)];
      options[0].disabled = true;
      var values = [];
      if (day) {
        var close = toMinutes(day.getAttribute('data-close'));
        for (var t = toMinutes(day.getAttribute('data-open')); t + SLOT_MINUTES <= close; t += SLOT_MINUTES) {
          values.push(toClock(t));
          options.push(new Option(toClock(t) + RANGE_DASH + toClock(t + SLOT_MINUTES), toClock(t)));
        }
      }
      hourField.replaceChildren.apply(hourField, options);
      if (previous && values.indexOf(previous) !== -1) hourField.value = previous;
    }

    function sync() {
      var day = form.querySelector('input[name="day"]:checked');
      rebuild(day);
      hourField.disabled = !day;
      if (hint) hint.hidden = !!day;
      describedBy(!day);
      // form-validation.js zdejmuje błąd z pola, które stało się wyłączone, na tym samym zdarzeniu `change`
    }

    Array.prototype.forEach.call(days, function (d) { d.addEventListener('change', sync); });
    sync();
  }

  /* ------------------------------------------------------------------
     6. Ukryte pola dla CRM: parametry UTM przepisane z adresu
        (pole `source` = tag wydarzenia jest w HTML).
     ------------------------------------------------------------------ */
  function fillTracking(form) {
    if (!params) return;
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'].forEach(function (name) {
      var input = form.querySelector('input[type="hidden"][name="' + name + '"]');
      var value = params.get(name);
      if (input && value) input.value = value.slice(0, 200);
    });
  }

  /* ------------------------------------------------------------------
     7. Wysyłka — prototyp bez serwera (KONCEPCJA 3.9 pkt 8). Handler
        `submit` odpala się tylko dla poprawnego formularza (walidacja
        działa w fazie capture i zatrzymuje zdarzenie; ona też woła
        lockForm: spinner + „Booking…”). Po 800 ms: panel sukcesu w tej
        samej karcie albo — przy ?symulacja=blad-sieci — błąd sieci nad
        przyciskiem, odblokowanie formularza i fokus na komunikacie.
        Produkcja: fetch → sukces tylko po potwierdzeniu w treści odpowiedzi;
        422 → FormValidation.showServerErrors(form, body.errors).
     ------------------------------------------------------------------ */
  var TITLE_PREFIX = 'Error: ';
  function baseTitle() {
    return doc.title.indexOf(TITLE_PREFIX) === 0 ? doc.title.slice(TITLE_PREFIX.length) : doc.title;
  }

  function setupSubmit(form) {
    var networkError = doc.getElementById('book-network-error');
    var done = doc.getElementById('booking-done');
    var doneTitle = doc.getElementById('booking-done-title');

    // Każda kolejna próba wysyłki chowa poprzedni błąd sieci — także nieudana walidacja (faza capture na
    // dokumencie odpala się przed walidacją na formularzu, której stopImmediatePropagation nie sięga wyżej).
    doc.addEventListener('submit', function (e) {
      if (e.target === form && networkError) networkError.hidden = true;
    }, true);

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var fail = root.classList.contains('sim-network-error');
      window.setTimeout(function () {
        if (fail) {
          if (window.FormValidation) window.FormValidation.unlockForm(form);
          doc.title = TITLE_PREFIX + baseTitle();
          if (networkError) {
            networkError.hidden = false;
            networkError.focus();
          }
          return;
        }
        doc.title = baseTitle();
        form.hidden = true;
        if (done) done.hidden = false;
        if (doneTitle) doneTitle.focus();
      }, 800);
    });
  }

  if (bookForm) {
    setupHour(bookForm);
    fillTracking(bookForm);
    setupSubmit(bookForm);
  }

  /* ------------------------------------------------------------------
     8. Zatwierdzenia: Esc chowa dymek z numerem (WCAG 1.4.13)
     ------------------------------------------------------------------ */
  doc.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    Array.prototype.forEach.call(doc.querySelectorAll('.approval__item'), function (it) {
      if (it.matches(':hover') || it.contains(doc.activeElement)) it.classList.add('is-dismissed');
    });
  });
  Array.prototype.forEach.call(doc.querySelectorAll('.approval__item'), function (it) {
    var reset = function () { it.classList.remove('is-dismissed'); };
    it.addEventListener('mouseleave', reset);
    it.addEventListener('focusout', reset);
  });

  /* ------------------------------------------------------------------
     9. Zakładki danych spółek (WAI-ARIA tabs: strzałki, Home/End)
     ------------------------------------------------------------------ */
  Array.prototype.forEach.call(doc.querySelectorAll('[data-tabs]'), function (box) {
    var tabs = Array.prototype.slice.call(box.querySelectorAll('[role="tab"]'));
    var select = function (tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        var panel = doc.getElementById(t.getAttribute('aria-controls'));
        if (panel) panel.hidden = !on;
      });
      if (focus) tab.focus();
    };
    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () { select(tab, false); });
      tab.addEventListener('keydown', function (e) {
        var k = e.key, n = tabs.length, to = null;
        if (k === 'ArrowRight') to = tabs[(i + 1) % n];
        else if (k === 'ArrowLeft') to = tabs[(i - 1 + n) % n];
        else if (k === 'Home') to = tabs[0];
        else if (k === 'End') to = tabs[n - 1];
        if (to) { e.preventDefault(); select(to, true); }
      });
    });
  });

  /* ------------------------------------------------------------------
     11. Karuzela logotypów (prośba klienta 2.10.2026). Kopia rzędu
         (aria-hidden, bez nazw dostępnych) → przesunięcie o −50% daje
         płynną pętlę; tempo ok. 15 px/s. Pauza: przycisk (WCAG 2.2.2),
         najechanie, fokus (CSS). Reduced motion: bez ruchu, bez przycisku,
         rzędy przewijane ręcznie. Pliki importu nie mają skryptów — statyczne.
     ------------------------------------------------------------------ */
  var marquee = doc.querySelector('[data-marquee]');
  if (marquee) {
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // reduced motion: bez kopii (rząd przewijany ręcznie nie może się powtarzać) i bez ruchu
    if (!reduce) [].forEach.call(marquee.querySelectorAll('.marquee__track'), function (track) {
      var width = track.scrollWidth;
      [].forEach.call(track.children, function (li) {
        var copy = li.cloneNode(true);
        copy.setAttribute('aria-hidden', 'true');
        var svg = copy.querySelector('svg');
        if (svg) { svg.removeAttribute('role'); svg.removeAttribute('aria-label'); }
        track.appendChild(copy);
      });
      track.style.setProperty('--marquee-dur', Math.round(width / 15) + 's');   // ok. 15 px/s (było 30)
    });
    if (!reduce) {
      marquee.classList.add('is-marquee');
      var toggle = doc.querySelector('.marquee__toggle');
      if (toggle) {
        toggle.hidden = false;
        var label = toggle.querySelector('.marquee__toggle-label');
        var icon = toggle.querySelector('svg');
        var PAUSE = icon ? icon.innerHTML : '';
        var PLAY = '<path d="M6.90588 4.53682C6.50592 4.2998 6 4.58808 6 5.05299V18.947C6 19.4119 6.50592 19.7002 6.90588 19.4632L18.629 12.5162C19.0211 12.2838 19.0211 11.7162 18.629 11.4838L6.90588 4.53682Z"/>';
        toggle.addEventListener('click', function () {
          var paused = marquee.classList.toggle('is-paused');
          toggle.setAttribute('aria-pressed', String(paused));
          if (label) label.textContent = paused ? 'Play' : 'Pause';
          if (icon) icon.innerHTML = paused ? PLAY : PAUSE;
        });
      }
    }
  }
})();
