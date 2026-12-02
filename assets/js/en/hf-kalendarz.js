/* hf-kalendarz.js — lekki wybór daty w języku hi-fi (20.10.2026, 2010h; wzorzec WAI-ARIA APG „Date Picker Dialog”). Style: hf-kalendarz.css.
   Wielokrotnego użytku: HfKalendarz.podepnij(pole, przycisk, opcje) → { otworz, zamknij, otwarty }.
     pole      — <input type="text"> z datą dd.mm.rrrr (ręczny wpis zostaje głównym sposobem; bez JS działa sam wpis),
     przycisk  — <button type="button"> przy polu (otwiera kalendarz; aria-haspopup="dialog", aria-expanded),
     opcje     — { min: Date, max: Date, etykieta: 'Wybierz datę urodzenia', widokPusty: 'rok' | 'dzien', rokPusty: liczba,
                   poWyborze: function (iso, pole) {} }.
   Kalendarz: role="dialog" aria-modal="true" (popover w warstwie górnej — nad <dialog> okna, bez obcinania przez przewijaną treść),
   pod polem (od 600 px; wyrównany do lewej krawędzi pola, transform-origin od przycisku) albo na środku z tłem (< 600 px).
   Widoki: dni (siatka pn–nd, role="grid", komórki aria-label „7 marca 1994”, aria-selected, dzień spoza zakresu aria-disabled) ·
   lata (szybki wybór roku) · miesiące. Tytuł „marzec 1994” przełącza dni → lata → miesiące → dni.
   Klawiatura (APG): ← → dzień, ↑ ↓ tydzień, Home / End początek / koniec tygodnia, PgUp / PgDn miesiąc, Shift+PgUp / PgDn rok,
   Enter / Spacja wybiera, Esc zamyka (fokus wraca do przycisku), Tab / Shift+Tab w pułapce kalendarza. Ruch zakresu: min…max (domyślnie
   max = dziś, min = 100 lat wstecz). Wybór wpisuje dd.mm.rrrr do pola, wysyła input + change (walidacja formularza) i woła poWyborze. */
(function () {
  'use strict';
  var MIES_M = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var MIES_D = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var MIES_S = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var DNI = [['Mo', 'Monday'], ['Tu', 'Tuesday'], ['We', 'Wednesday'], ['Th', 'Thursday'], ['Fr', 'Friday'], ['Sa', 'Saturday'], ['Su', 'Sunday']];
  var POPOVER = typeof HTMLElement !== 'undefined' && typeof HTMLElement.prototype.showPopover === 'function';
  var IK = function (d) { return '<svg class="hf-ik" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="' + d + '"/></svg>'; };
  var IK_L = IK('M15 6l-6 6 6 6'), IK_P = IK('M9 6l6 6-6 6'), IK_D = IK('M6 9l6 6 6-6');
  var licznik = 0;

  function p2(n) { return ('0' + n).slice(-2); }
  function dzien(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function iso(d) { return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()); }
  function naPole(d) { return p2(d.getDate()) + '.' + p2(d.getMonth() + 1) + '.' + d.getFullYear(); }
  function slownie(d) { return d.getDate() + ' ' + MIES_D[d.getMonth()] + ' ' + d.getFullYear(); }
  function dniW(r, m) { return new Date(r, m + 1, 0).getDate(); }
  function zPola(v) {   // dd.mm.rrrr (także 7.3.1994, 7-3-1994, 07031994) → Date albo null (tylko data istniejąca w kalendarzu)
    v = (v || '').trim();
    var m = /^(\d{1,2})[.\-\/ ]+(\d{1,2})[.\-\/ ]+(\d{4})$/.exec(v) || /^(\d{2})(\d{2})(\d{4})$/.exec(v);
    if (!m) return null;
    var d = +m[1], mc = +m[2] - 1, r = +m[3];
    if (mc < 0 || mc > 11 || d < 1 || d > dniW(r, mc)) return null;
    return new Date(r, mc, d);
  }
  function dodajMies(d, n) {   // ten sam dzień w miesiącu ±n (31 → ostatni dzień krótszego miesiąca)
    var r = d.getFullYear(), m = d.getMonth() + n;
    var cel = new Date(r, m, 1);
    return new Date(cel.getFullYear(), cel.getMonth(), Math.min(d.getDate(), dniW(cel.getFullYear(), cel.getMonth())));
  }
  function dodajDni(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function sam(a, b) { return !!a && !!b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }

  function podepnij(pole, przycisk, opcje) {
    opcje = opcje || {};
    var dzis = dzien(new Date());
    var max = dzien(opcje.max || dzis), min = dzien(opcje.min || new Date(dzis.getFullYear() - 100, dzis.getMonth(), dzis.getDate()));
    var id = 'hf-kal-' + (++licznik);
    var wybrana = null, fokus = null, widok = 'dzien', otw = false, mediaSrodek = window.matchMedia('(max-width: 37.4375em)');
    var ogranicz = function (d) { return d < min ? min : d > max ? max : d; };

    var el = document.createElement('div');
    el.className = 'hf-kal'; el.id = id;
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', opcje.etykieta || 'Choose a date');
    el.setAttribute('data-hf-kal', '');
    if (POPOVER) el.setAttribute('popover', 'manual'); else el.hidden = true;
    el.innerHTML =
      '<div class="hf-kal__glowa">' +
        '<button type="button" class="hf-kal__nav" data-kal-pop aria-label="Previous month">' + IK_L + '</button>' +
        '<button type="button" class="hf-kal__tyt" data-kal-tyt aria-expanded="false"><span data-kal-tyt-t></span>' + IK_D + '</button>' +
        '<button type="button" class="hf-kal__nav" data-kal-nast aria-label="Next month">' + IK_P + '</button>' +
      '</div>' +
      '<p class="visually-hidden" id="' + id + '-t" aria-live="polite" data-kal-live></p>' +
      '<div class="hf-kal__cialo">' +
        '<table class="hf-kal__siatka" role="grid" aria-labelledby="' + id + '-t" data-kal-dni><thead><tr role="row">' +
          DNI.map(function (x) { return '<th scope="col" role="columnheader" abbr="' + x[1] + '"><span aria-hidden="true">' + x[0] + '</span><span class="visually-hidden">' + x[1] + '</span></th>'; }).join('') +
        '</tr></thead><tbody></tbody></table>' +
        '<div class="hf-kal__lata" role="group" aria-label="Year" data-kal-lata hidden></div>' +
        '<div class="hf-kal__mies" role="group" aria-label="Month" data-kal-mies hidden></div>' +
      '</div>';
    (pole.closest('dialog') || document.body).appendChild(el);
    var q = function (s) { return el.querySelector(s); };
    var tbody = q('tbody'), lata = q('[data-kal-lata]'), mies = q('[data-kal-mies]'), tyt = q('[data-kal-tyt]'), live = q('[data-kal-live]');
    przycisk.setAttribute('aria-haspopup', 'dialog'); przycisk.setAttribute('aria-expanded', 'false'); przycisk.setAttribute('aria-controls', id);

    function naglowek() {
      var t = MIES_M[fokus.getMonth()] + ' ' + fokus.getFullYear();
      q('[data-kal-tyt-t]').textContent = t;
      tyt.setAttribute('aria-label', (widok === 'dzien' ? 'Choose the year and month, now ' : 'Back to days, ') + t);
      tyt.setAttribute('aria-expanded', widok === 'dzien' ? 'false' : 'true');
      if (live.textContent !== t) live.textContent = t;
      var r = fokus.getFullYear(), m = fokus.getMonth();
      q('[data-kal-pop]').disabled = widok !== 'dzien' || new Date(r, m, 0) < min;
      q('[data-kal-nast]').disabled = widok !== 'dzien' || new Date(r, m + 1, 1) > max;
    }
    function rysujDni() {
      var r = fokus.getFullYear(), m = fokus.getMonth(), pierwszy = (new Date(r, m, 1).getDay() + 6) % 7, n = dniW(r, m), h = '';
      for (var w = 0; w < 6; w++) {
        h += '<tr role="row">';
        for (var k = 0; k < 7; k++) {
          var dd = w * 7 + k - pierwszy + 1;
          if (dd < 1 || dd > n) { h += '<td role="gridcell" class="hf-kal__pusty"></td>'; continue; }
          var d = new Date(r, m, dd), poza = d < min || d > max;
          h += '<td role="gridcell" class="hf-kal__d" tabindex="' + (sam(d, fokus) ? 0 : -1) + '" data-iso="' + iso(d) + '" aria-label="' + slownie(d) + '"'
            + (sam(d, wybrana) ? ' aria-selected="true"' : '') + (poza ? ' aria-disabled="true"' : '') + (sam(d, dzis) ? ' aria-current="date"' : '') + '>' + dd + '</td>';
        }
        h += '</tr>';
      }
      tbody.innerHTML = h;
    }
    function rysujLata() {
      var h = '';
      for (var r = min.getFullYear(); r <= max.getFullYear(); r++) {
        h += '<button type="button" class="hf-kal__k" data-rok="' + r + '" tabindex="' + (r === fokus.getFullYear() ? 0 : -1) + '"'
          + (wybrana && wybrana.getFullYear() === r ? ' aria-current="true"' : '') + '>' + r + '</button>';
      }
      lata.innerHTML = h;
    }
    function rysujMies() {
      var r = fokus.getFullYear(), h = '';
      for (var m = 0; m < 12; m++) {
        var poza = new Date(r, m + 1, 0) < min || new Date(r, m, 1) > max;
        h += '<button type="button" class="hf-kal__k" data-mies="' + m + '" aria-label="' + MIES_M[m] + ' ' + r + '" tabindex="' + (m === fokus.getMonth() ? 0 : -1) + '"'
          + (wybrana && wybrana.getFullYear() === r && wybrana.getMonth() === m ? ' aria-current="true"' : '') + (poza ? ' disabled' : '') + '>' + MIES_S[m] + '</button>';
      }
      mies.innerHTML = h;
    }
    function rysuj(ustawFokus) {
      el.setAttribute('data-widok', widok);
      lata.hidden = widok !== 'rok'; mies.hidden = widok !== 'miesiac';
      q('[data-kal-dni]').setAttribute('aria-hidden', widok === 'dzien' ? 'false' : 'true');
      rysujDni(); if (widok === 'rok') rysujLata(); else if (widok === 'miesiac') rysujMies();
      naglowek();
      if (ustawFokus) fokusuj();
    }
    function fokusuj() {
      var cel = widok === 'dzien' ? q('td[data-iso="' + iso(fokus) + '"]') : widok === 'rok' ? q('[data-rok="' + fokus.getFullYear() + '"]') : q('[data-mies="' + fokus.getMonth() + '"]');
      if (!cel) return;
      cel.focus({ preventScroll: true });
      if (widok === 'rok') lata.scrollTop = cel.offsetTop - (lata.clientHeight - cel.offsetHeight) / 2;
    }
    function przejdz(d) {   // nowy dzień w fokusie (w zakresie); inny miesiąc → przerysuj
      d = ogranicz(d);
      var inny = d.getFullYear() !== fokus.getFullYear() || d.getMonth() !== fokus.getMonth();
      fokus = d;
      if (inny) { rysuj(true); return; }
      [].forEach.call(tbody.querySelectorAll('td[tabindex="0"]'), function (x) { x.tabIndex = -1; });
      var c = q('td[data-iso="' + iso(d) + '"]'); if (c) { c.tabIndex = 0; c.focus({ preventScroll: true }); }
    }
    function wybierz(d) {
      if (d < min || d > max) return;
      wybrana = d;
      pole.value = naPole(d);
      pole.dispatchEvent(new Event('input', { bubbles: true }));
      pole.dispatchEvent(new Event('change', { bubbles: true }));
      zamknij(true);
      if (opcje.poWyborze) opcje.poWyborze(iso(d), pole);
    }

    function poloz() {
      var srodek = mediaSrodek.matches;
      el.classList.toggle('hf-kal--srodek', srodek);
      if (srodek) { el.style.left = el.style.top = ''; return; }
      var rp = pole.getBoundingClientRect(), rb = przycisk.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight, vw = document.documentElement.clientWidth, vh = window.innerHeight;
      var left = Math.max(8, Math.min(rp.left, vw - w - 8)), gora = rp.bottom + 4, nad = rp.top - 4 - h;
      var wDol = gora + h <= vh - 8 || nad < 8;
      el.style.left = Math.round(left) + 'px';
      el.style.top = Math.round(wDol ? gora : nad) + 'px';
      el.style.setProperty('--hf-kal-origin', Math.round(rb.left + rb.width / 2 - left) + 'px ' + (wDol ? 'top' : 'bottom'));   // x y — „top 249px” jest nieprawidłowe
    }
    function otworz() {
      if (otw) return;
      wybrana = zPola(pole.value); if (wybrana && (wybrana < min || wybrana > max)) wybrana = null;
      var rokPusty = opcje.rokPusty || (dzis.getFullYear() - 30);
      fokus = wybrana || ogranicz(new Date(rokPusty, dzis.getMonth(), Math.min(dzis.getDate(), dniW(rokPusty, dzis.getMonth()))));
      widok = wybrana || opcje.widokPusty === 'dzien' ? 'dzien' : 'rok';
      rysuj(false);
      if (POPOVER) el.showPopover(); else el.hidden = false;
      el.classList.add('is-otwarty');
      otw = true;
      poloz();
      przycisk.setAttribute('aria-expanded', 'true');
      fokusuj();
      window.addEventListener('resize', poloz); document.addEventListener('scroll', poloz, true);
    }
    function zamknij(doPrzycisku) {
      if (!otw) return;
      otw = false;
      el.classList.remove('is-otwarty');
      if (POPOVER) { try { el.hidePopover(); } catch (er) { /* już zamknięty */ } } else el.hidden = true;
      przycisk.setAttribute('aria-expanded', 'false');
      window.removeEventListener('resize', poloz); document.removeEventListener('scroll', poloz, true);
      if (doPrzycisku !== false) przycisk.focus();
    }

    przycisk.addEventListener('click', function () { if (otw) zamknij(true); else otworz(); });
    el.addEventListener('click', function (e) {
      var t = e.target.closest('button, td[data-iso]');
      if (!t || t.disabled) return;
      if (t.hasAttribute('data-kal-pop')) { fokus = ogranicz(dodajMies(fokus, -1)); rysuj(false); return; }
      if (t.hasAttribute('data-kal-nast')) { fokus = ogranicz(dodajMies(fokus, 1)); rysuj(false); return; }
      if (t.hasAttribute('data-kal-tyt')) { widok = widok === 'dzien' ? 'rok' : 'dzien'; rysuj(true); return; }
      if (t.hasAttribute('data-rok')) { var r = +t.getAttribute('data-rok'); fokus = ogranicz(new Date(r, fokus.getMonth(), Math.min(fokus.getDate(), dniW(r, fokus.getMonth())))); widok = 'miesiac'; rysuj(true); return; }
      if (t.hasAttribute('data-mies')) { var m = +t.getAttribute('data-mies'); fokus = ogranicz(new Date(fokus.getFullYear(), m, Math.min(fokus.getDate(), dniW(fokus.getFullYear(), m)))); widok = 'dzien'; rysuj(true); return; }
      if (t.matches('td[data-iso]') && t.getAttribute('aria-disabled') !== 'true') { var p = t.getAttribute('data-iso').split('-'); wybierz(new Date(+p[0], +p[1] - 1, +p[2])); }
    });
    el.addEventListener('keydown', function (e) {
      var k = e.key;
      if (k === 'Escape') { e.preventDefault(); e.stopPropagation(); zamknij(true); return; }
      if (k === 'Tab') {   // pułapka fokusu w kalendarzu (APG: dialog modalny)
        e.stopPropagation();
        var el2 = [].filter.call(el.querySelectorAll('button:not([disabled]), [tabindex="0"]'), function (x) { return x.getClientRects().length && !x.closest('[hidden]') && getComputedStyle(x).visibility !== 'hidden'; });
        var i = el2.indexOf(document.activeElement);
        e.preventDefault();
        (el2[(i + (e.shiftKey ? -1 : 1) + el2.length) % el2.length] || el2[0]).focus();
        return;
      }
      var t = document.activeElement;
      if (widok === 'dzien' && t && t.matches('td[data-iso]')) {
        var d = null;
        if (k === 'ArrowLeft') d = dodajDni(fokus, -1);
        else if (k === 'ArrowRight') d = dodajDni(fokus, 1);
        else if (k === 'ArrowUp') d = dodajDni(fokus, -7);
        else if (k === 'ArrowDown') d = dodajDni(fokus, 7);
        else if (k === 'Home') d = dodajDni(fokus, -((fokus.getDay() + 6) % 7));
        else if (k === 'End') d = dodajDni(fokus, 6 - (fokus.getDay() + 6) % 7);
        else if (k === 'PageUp') d = dodajMies(fokus, e.shiftKey ? -12 : -1);
        else if (k === 'PageDown') d = dodajMies(fokus, e.shiftKey ? 12 : 1);
        else if (k === 'Enter' || k === ' ') { e.preventDefault(); if (t.getAttribute('aria-disabled') !== 'true') wybierz(fokus); return; }
        if (d) { e.preventDefault(); przejdz(d); }
        return;
      }
      if ((widok === 'rok' || widok === 'miesiac') && t && t.classList.contains('hf-kal__k')) {
        var kol = widok === 'rok' ? 4 : 3, kn = [].slice.call((widok === 'rok' ? lata : mies).querySelectorAll('.hf-kal__k')), i2 = kn.indexOf(t), j = null;
        if (k === 'ArrowLeft') j = i2 - 1; else if (k === 'ArrowRight') j = i2 + 1; else if (k === 'ArrowUp') j = i2 - kol; else if (k === 'ArrowDown') j = i2 + kol;
        else if (k === 'Home') j = 0; else if (k === 'End') j = kn.length - 1;
        if (j === null) return;
        e.preventDefault();
        j = Math.max(0, Math.min(kn.length - 1, j));
        while (kn[j] && kn[j].disabled) j += (j > i2 ? -1 : 1);
        if (!kn[j] || j === i2) return;
        kn.forEach(function (x) { x.tabIndex = -1; }); kn[j].tabIndex = 0; kn[j].focus({ preventScroll: true });
        kn[j].scrollIntoView({ block: 'nearest' });
      }
    });
    /* Esc w kalendarzu nie zamyka okna pod spodem (cancel <dialog> — hf-okno.js); klik poza kalendarzem go zamyka */
    var dlg = pole.closest('dialog');
    if (dlg) dlg.addEventListener('cancel', function (e) { if (otw || el.contains(document.activeElement)) { e.preventDefault(); e.stopImmediatePropagation(); zamknij(true); } }, true);
    document.addEventListener('pointerdown', function (e) {
      if (!otw) return;
      var r = el.getBoundingClientRect(), naTle = e.target === el && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom);   // ::backdrop (< 600 px)
      if (naTle) { e.preventDefault(); e.stopPropagation(); zamknij(true); return; }
      if (!el.contains(e.target) && !przycisk.contains(e.target)) zamknij(false);
    }, true);
    el.addEventListener('focusout', function (e) { if (otw && e.relatedTarget && !el.contains(e.relatedTarget) && e.relatedTarget !== przycisk) zamknij(false); });

    return { otworz: otworz, zamknij: zamknij, otwarty: function () { return otw; }, element: el };
  }

  window.HfKalendarz = { podepnij: podepnij, zPola: zPola };
})();
