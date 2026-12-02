/* hf-konto.js — Moje konto (PLAN M 4.2, krok 10; 12.10.2026). Markup: _narzedzia/konto_hf.py, style: hf-konto.css.
   1. Widoki-adresy: #moje-szkolenia · #dokumenty · #moje-dane · #zamowienia · #moj-zespol (dane_hf.KOTWICE_KONTA) i #dok-[id].
      Klik w link widoku (pasek .hf-widoki, menu konta, linia faktów) → pushState (zapytanie ?… zostaje), Wstecz / Dalej → popstate.
      Po przełączeniu: aria-current="page", fokus na H2 widoku (tabindex=-1), document.title, bieżący link przewinięty do środka paska.
      Bez JS wszystkie widoki stoją po kolei (kotwice działają).
   2. Stany z adresu: ?konto=firma|osoba|pracownik · ?dane=wypelnione|puste|zablokowane · ?pusto=szkolenia,dokumenty,zamowienia,zespol|wszystko ·
      ?stan=dwa-w-toku | kilka-odnowien · ?okno=dane|przypisz|przypisz-nowa|przypisany|zablokowany (otwiera okno po wczytaniu).
   3. Okno „Zanim zaczniesz” (dane uczestnika): tryb nowe / zmiana / zablokowane, podsumowanie „Na dokumencie: …” na żywo, zapis → Moje dane.
   4. Okno „Przypisz dostęp pracownikowi” w 3 stanach (pusty / przypisany / zablokowany), zapis → wiersz zespołu, „Usuń przypisanie” → „Cofnij” 7 s
      (pauza przy najechaniu i fokusie — WCAG 2.2.1; kontrakt serwera: odebranie dostępu i e-mail dopiero po 7 s).
   5. Prototyp: linki do LearnDash (#learndash) i PDF (#pdf) pokazują komunikat zamiast przejścia.
   6. Ruch przy zmianie zakładki (18.10, skill animate; ta sama mechanika i wartości co kreator hf-dk.js): treść przerzucana w kierunku zgodnym z kolejnością
      zakładek — dalej w prawo: nowy widok wjeżdża z prawej (opacity + translateX 24 px, 240 ms, opóźnienie 60 ms, --hf-ease), stary („duch” — kopia bez id
      i data-kt-*, inert) wychodzi w lewo 160 ms; wysokość obszaru 220 ms --hf-ease; wskaźnik zakładki (.kt-wsk, 2 px) przesuwa się translateX + scaleX
      240 ms --hf-ease-ruch. Przerywalne: ruch od bieżącej klatki (wysokość z mierzonej, duch startuje z bieżącej opacity/transform wchodzącego widoku).
      Ruch tylko po kliku myszą / dotykiem (detail > 0): klawiatura, Wstecz / Dalej, hash z adresu, pierwsze wczytanie i prefers-reduced-motion — bez ruchu.
      overflow: hidden na obszarze tylko na czas animacji (bez poziomego przewijania). Skok do wiersza (#dok-…, #miejsce-…): przerzut bez zmiany wysokości.
   7. K11 (23.10.2026, konto organizacji): Zespół w trzech częściach (#moj-zespol · #dokumenty-zespolu · #administratorzy — chipy, adres, fokus na H3);
      8. Dane do faktury (#dane-do-faktury): okno z polami i zachowaniem kroku 2 kasy (etykieta numeru wg kraju, reguła „vat”, atrapa VIES z ?vies=);
      9. Dokumenty do audytu: filtr (szukaj · kurs · stan · stan na dzień), stan liczony na wybrany dzień, „Pobierz dokumenty (N)”;
      10. Administratorzy: zaproszenie (okno, reguła „admin-email” — format + duplikat), odebranie / rezygnacja / anulowanie zaproszenia (okno potwierdzenia),
      ochrona ostatniego administratora (aria-disabled + wyjaśnienie). Stany: ?faktura= · ?audyt= · ?admin= · ?okno=faktura|faktura-blad|faktura-ok|admin|admin-blad|admin-ok|odbierz|ostatni.
   11. 28.10 f: pole „Pracownik” / „Administrator” — combobox (APG, list autocomplete) z podpowiedziami osób z zespołu w obu oknach (opis przy sekcji 11). */
(function () {
  'use strict';
  var IK_OS = '<svg class="hf-ik" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 20v-1a7 7 0 0 1 7-7v0a7 7 0 0 1 7 7v1"/><path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"/></svg>';   /* ikona osoby w kwadratach miejsc — ten sam znacznik co IK_OS w konto_hf.py */
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var root = document.documentElement;
  root.classList.add('kt-js');
  var Q = new URLSearchParams(location.search);
  var KONTO = ({ firma: 1, osoba: 1, pracownik: 1 })[Q.get('konto')] ? Q.get('konto') : 'firma';
  var DANE = ({ wypelnione: 1, puste: 1, zablokowane: 1 })[Q.get('dane')] ? Q.get('dane') : 'wypelnione';
  var PUSTO = (Q.get('pusto') || '').split(',').filter(Boolean);
  if (PUSTO.indexOf('wszystko') !== -1) PUSTO = ['szkolenia', 'dokumenty', 'zamowienia', 'zespol'];
  var STAN = Q.get('stan') || '';
  var DZIS = '12.10.2026';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)');
  var WIDOKI = { 'moje-szkolenia': 'My training', 'dokumenty': 'Certificates of Completion', 'moje-dane': 'My details', 'zamowienia': 'Orders and invoices', 'moj-zespol': 'My Team' };
  var TYTUL = document.title;
  var anonsEl = $('[data-kt-anons]');
  function anons(t) { anonsEl.textContent = ''; setTimeout(function () { anonsEl.textContent = t; }, 50); }
  function ikona(n) { var t = document.getElementById('kt-ik-' + n); return t ? t.innerHTML : ''; }
  function wyczysc(f) {   // stan błędów po poprzednim otwarciu okna — FormValidation.clear (ck-form-validation.js, 12.10)
    if (window.FormValidation && FormValidation.clear) { FormValidation.clear(f); return; }
    $$('.field--error', f).forEach(function (el) { el.classList.remove('field--error'); });
    $$('.error-message', f).forEach(function (el) { el.hidden = true; el.textContent = ''; });
    $$('[aria-invalid]', f).forEach(function (el) { el.removeAttribute('aria-invalid'); });
    $$('.error-summary', f).forEach(function (el) { el.hidden = true; });
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ── 2. stany z adresu ── */
  $$('[data-kt-tylko]').forEach(function (el) { el.hidden = el.getAttribute('data-kt-tylko').split(' ').indexOf(KONTO) === -1; });
  if (KONTO !== 'firma') {   // pasek widoków: Zespół tylko dla firmy (26.10: menu profilu w nagłówku usunięte — widoki są tylko w pasku)
    $$('.hf-widoki a[href="#moj-zespol"]').forEach(function (a) { a.closest('li').hidden = true; });
    delete WIDOKI['moj-zespol'];
  }
  $$('[data-kt-dane-stan]').forEach(function (el) { el.hidden = el.getAttribute('data-kt-dane-stan').split(' ').indexOf(DANE) === -1; });
  $$('[data-kt-widok]').forEach(function (w) {
    var p = PUSTO.indexOf(w.getAttribute('data-kt-widok')) !== -1;
    $$('[data-kt-pelny]', w).forEach(function (el) { if (p) el.hidden = true; });
    $$('[data-kt-pusty]', w).forEach(function (el) { el.hidden = !p; });
  });
  (function opis() {
    var nowe = PUSTO.indexOf('szkolenia') !== -1 && PUSTO.indexOf('dokumenty') !== -1;
    var desc = nowe ? 'nowe' : DANE === 'puste' ? 'puste' : 'pelne';
    $$('[data-kt-desc]').forEach(function (el) { el.hidden = el.getAttribute('data-kt-desc') !== desc; });
    var fk = nowe ? 'nowe' : PUSTO.indexOf('dokumenty') !== -1 ? 'bez-odnowien' : STAN === 'kilka-odnowien' ? 'kilka' : 'pelne';
    $$('[data-kt-fakty]').forEach(function (el) { el.hidden = el.getAttribute('data-kt-fakty') !== fk; });
  })();
  if (STAN) {   // ?stan=dwa-w-toku | kilka-odnowien: elementy stanu widoczne, zastępowane ukryte
    $$('[data-kt-stan]').forEach(function (el) { if (el.getAttribute('data-kt-stan').split(' ').indexOf(STAN) !== -1) el.hidden = false; });
    $$('[data-kt-stan-bez]').forEach(function (el) { if (el.getAttribute('data-kt-stan-bez').split(' ').indexOf(STAN) !== -1) el.hidden = true; });
    /* 23.10 (UWAGI-2310b #19): <template id="kt-stan-…"> = blok podmieniany w całości (te same id wierszy #dok-… co domyślny —
       w szablonie zapisane jako data-kt-id, żeby dokument nie miał powtórzonych id); przed startem widoków, więc kotwice z adresu działają */
    var tpl = document.getElementById('kt-stan-' + STAN);
    if (tpl) {
      var nowy = tpl.content.firstElementChild.cloneNode(true), cel = nowy.getAttribute('data-kt-id') && document.getElementById(nowy.getAttribute('data-kt-id'));
      if (cel) {
        [nowy].concat([].slice.call(nowy.querySelectorAll('[data-kt-id]'))).forEach(function (el) { el.id = el.getAttribute('data-kt-id'); el.removeAttribute('data-kt-id'); });
        cel.replaceWith(nowy);
      }
    }
  }

  /* ── 1. widoki-adresy ── */
  var obszar = $('.kt-obszar'), pasek = $('.kt-pasek'), nav = $('.hf-widoki');
  var widoki = $$('[data-kt-widok]');
  var domyslny = (KONTO === 'firma' && PUSTO.indexOf('szkolenia') !== -1 && PUSTO.indexOf('zespol') === -1) ? 'moj-zespol' : 'moje-szkolenia';
  /* 7. K11: części widoku Zespół — chipy (a[href="#…"], aria-current="true"), jedna część widoczna */
  var POD_H = { 'dokumenty-zespolu': 'audyt', 'administratorzy': 'admini' };
  var POD_T = { miejsca: 'Seats and progress', audyt: 'Certificates for audit', admini: 'Administrators' };
  var POD_HREF = { miejsca: '#moj-zespol', audyt: '#dokumenty-zespolu', admini: '#administratorzy' };
  var POD_H3 = { audyt: 'kt-audyt-h', admini: 'kt-admini-h' };
  var podNav = $('[data-kt-pod-nav]');
  function ustawPod(p) {
    $$('[data-kt-podwidok]').forEach(function (el) { el.hidden = el.getAttribute('data-kt-podwidok') !== p; });
    if (podNav) $$('a', podNav).forEach(function (a) { if (a.getAttribute('href') === POD_HREF[p]) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  }
  function celZHasha(h) {
    h = (h || '').replace(/^#/, '');
    if (WIDOKI[h]) return { widok: h };
    if (POD_H[h] && WIDOKI['moj-zespol']) return { widok: 'moj-zespol', pod: POD_H[h] };
    if (h === 'dane-do-faktury' && KONTO === 'firma' && document.getElementById(h)) return { widok: 'zamowienia', wiersz: h };
    if (/^dok-[a-z0-9-]+$/.test(h) && document.getElementById(h)) return { widok: 'dokumenty', wiersz: h };
    if (/^moj-zespol$/.test(h)) return { widok: domyslny };   // konto osoby: zespół niedostępny
    if (/^grupa-|^miejsce-/.test(h) && WIDOKI['moj-zespol'] && document.getElementById(h)) return { widok: 'moj-zespol', wiersz: h };
    if (/^audyt-/.test(h) && WIDOKI['moj-zespol'] && document.getElementById(h)) return { widok: 'moj-zespol', pod: 'audyt', wiersz: h };
    if (/^admin-/.test(h) && WIDOKI['moj-zespol'] && document.getElementById(h)) return { widok: 'moj-zespol', pod: 'admini', wiersz: h };
    return null;
  }
  /* ── 6. ruch między widokami (WAAPI, przerywalne) ── */
  var TOKEN = function (n, z) { var v = getComputedStyle(root).getPropertyValue(n).trim(); return v || z; };
  var EASE = TOKEN('--hf-ease', 'cubic-bezier(0.23, 1, 0.32, 1)');
  var box = $('[data-kt-widoki]'), kolej = $$('a', nav).map(function (a) { return a.getAttribute('href').slice(1); });
  var animBox = [], duchy = [], sesja = null;
  var wsk = document.createElement('span');   // wskaźnik bieżącej zakładki: jeden element przesuwany transformem (szerokość = scaleX z 100 px)
  wsk.className = 'kt-wsk'; wsk.setAttribute('aria-hidden', 'true'); wsk.hidden = true; nav.appendChild(wsk);
  var ostRuch = 0;
  function ustawRuch(ruch) {
    if (ruch) ostRuch = performance.now();   // wołane przed zmianą aria-current: odczyt układu nie uruchomi przejść koloru zbyt wcześnie (ani nie pominie ich)
    if (ruch) { wsk.setAttribute('data-ruch', ''); nav.setAttribute('data-ruch', ''); } else { wsk.removeAttribute('data-ruch'); nav.removeAttribute('data-ruch'); }
  }
  function wskaz() {
    var a = $('a[aria-current="page"]', nav);
    if (!a || !nav.getClientRects().length) return;
    wsk.style.transform = 'translateX(' + a.offsetLeft + 'px) scaleX(' + (a.offsetWidth / 100).toFixed(4) + ')';
    wsk.hidden = false;
  }
  if (window.ResizeObserver) { var ro = new ResizeObserver(function () { if (performance.now() - ostRuch > 400) ustawRuch(false); wskaz(); });
    ro.observe(nav); ro.observe($('ul', nav)); }   /* zmiana rozmiaru w trakcie ruchu (pasek przewijania) go nie ucina */
  function stopRuch(twardo) {   // twardo: także duchy (reduced motion, ruch niewymagany); miękko: duchy dogasają same
    animBox.forEach(function (a) { a.cancel(); }); animBox = [];
    if (twardo) { duchy.forEach(function (d) { d.el.remove(); d.a.cancel(); }); duchy = []; }
    if (box && (twardo || !duchy.length)) box.style.overflow = '';
  }
  /* „duch” wychodzącego widoku: kopia bez id, name, for, ról na żywo i data-kt-* (nie łapie jej żaden selektor skryptu ani testu), aria-hidden + inert */
  function duch(el) {
    var d = el.cloneNode(true);
    [d].concat([].slice.call(d.querySelectorAll('*'))).forEach(function (x) {
      [].slice.call(x.attributes).forEach(function (a) {
        if (/^(id|name|for|form|aria-live|aria-labelledby|aria-describedby|aria-current|tabindex|autofocus)$/.test(a.name) || /^data-kt-/.test(a.name)
          || (a.name === 'role' && /^(status|alert)$/.test(a.value))) x.removeAttribute(a.name);
      });
    });
    d.classList.add('kt-widok--duch');
    d.setAttribute('aria-hidden', 'true');
    d.setAttribute('inert', '');
    return d;
  }
  /* Przerzut: wejście 240 ms z opóźnieniem 60 ms (stary prawie zgasł — bez dwóch czytelnych warstw tekstu), wyjście 160 ms, wysokość 220 ms; razem 300 ms */
  function przerzuc(stary, nowy, kier, zmienWys) {
    var h0 = box.getBoundingClientRect().height;   // bieżąca klatka (przy przerwaniu — wysokość w trakcie animacji)
    var cs = getComputedStyle(stary), op0 = parseFloat(cs.opacity), tr0 = cs.transform;   // stary mógł być w połowie wjazdu
    var d = duch(stary);
    animBox.forEach(function (a) { a.cancel(); }); animBox = [];
    stary.hidden = true; nowy.hidden = false;
    box.appendChild(d);
    box.style.overflow = 'hidden';   // przerzucana treść nie wychodzi poza obszar (bez poziomego przewijania)
    var a3 = d.animate([{ opacity: op0, transform: tr0 === 'none' ? 'none' : tr0 }, { opacity: 0, transform: 'translateX(' + (-24 * kier) + 'px)' }],
      { duration: 160, easing: EASE, fill: 'forwards' });
    var wpis = { el: d, a: a3 };
    duchy.push(wpis);
    var sprzatnij = function () { d.remove(); duchy = duchy.filter(function (x) { return x !== wpis; }); if (!duchy.length && !animBox.length && sesja === moja) box.style.overflow = ''; };
    a3.finished.then(sprzatnij, function () {});
    var a2 = nowy.animate([{ opacity: 0, transform: 'translateX(' + (24 * kier) + 'px)' }, { opacity: 1, transform: 'none' }],
      { duration: 240, delay: 60, easing: EASE, fill: 'backwards' });
    animBox = [a2];
    var moja = sesja = {};
    var kon = [a2.finished];
    if (zmienWys) {
      var h1 = box.getBoundingClientRect().height;
      var a1 = box.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: 220, easing: EASE });
      animBox.push(a1); kon.push(a1.finished);
    }
    Promise.all(kon).then(function () { if (sesja === moja) { animBox = []; if (!duchy.length) box.style.overflow = ''; } }, function () {});
  }
  function pokaz(cel, opcje) {
    opcje = opcje || {};
    var id = cel.widok;
    var stary = widoki.filter(function (w) { return !w.hidden; })[0], nowy = document.getElementById(id);
    var pod = id === 'moj-zespol' ? (cel.pod || 'miejsca') : null;
    if (pod) ustawPod(pod);   // przed ruchem: wysokość nowego widoku mierzona już z właściwą częścią
    var ruch = !!(opcje.animuj && box && stary && stary !== nowy && !reduce.matches && typeof box.animate === 'function' && typeof Element.prototype.animate === 'function'
      && box.getClientRects().length && kolej.indexOf(id) !== -1 && kolej.indexOf(stary.id) !== -1);
    ustawRuch(ruch);
    if (ruch) przerzuc(stary, nowy, kolej.indexOf(id) > kolej.indexOf(stary.id) ? 1 : -1, !cel.wiersz);
    else {
      stopRuch(true);
      widoki.forEach(function (w) { if (w.getAttribute('data-kt-tylko') && w.hidden && w.id !== id) return; w.hidden = w.id !== id; });
    }
    $$('a', nav).forEach(function (a) {
      if (a.getAttribute('href') === '#' + id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    var akt = $('a[aria-current="page"]', nav);
    if (akt && nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: akt.offsetLeft - (nav.clientWidth - akt.offsetWidth) / 2, behavior: ruch ? 'smooth' : 'auto' });
    wskaz();
    document.title = (pod && pod !== 'miejsca' ? POD_T[pod] + ' – ' : '') + WIDOKI[id] + ' – ' + TYTUL;
    var w = document.getElementById(id);
    if (opcje.przewin !== false) {
      var y0 = obszar.getBoundingClientRect().top + scrollY;   // naturalna pozycja paska — nie przewijamy w dół, jeśli pasek jeszcze nie przyklejony
      if (cel.wiersz) {
        var tr = document.getElementById(cel.wiersz);
        tr.scrollIntoView({ block: 'center', behavior: reduce.matches ? 'auto' : 'smooth' });
        tr.classList.remove('is-podswietlony'); void tr.offsetWidth; tr.classList.add('is-podswietlony');
        var th = tr.querySelector('[tabindex="-1"]') || tr;
        if (opcje.fokus !== false) th.focus({ preventScroll: true });
        return;
      }
      if (scrollY > y0) window.scrollTo({ top: y0, behavior: 'auto' });
    }
    if (opcje.fokus) (pod && POD_H3[pod] ? document.getElementById(POD_H3[pod]) : $('.kt-h2', w)).focus({ preventScroll: true });
  }
  function biezacy() { return celZHasha(location.hash) || { widok: domyslny }; }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="#"]');
    if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    var u = new URL(a.href, location.href);
    if (u.pathname !== location.pathname) return;
    var hash = u.hash;
    if (hash === '#learndash' || hash === '#pdf') {   // 5. prototyp
      e.preventDefault();
      toast(hash === '#pdf' ? 'Prototype: the PDF file downloads here.' : 'Prototype: the course opens here on the e-learning platform (LearnDash).');
      return;
    }
    var cel = celZHasha(hash);
    if (!cel) return;
    e.preventDefault();
    if (location.hash !== hash) history.pushState({ kt: 1 }, '', location.pathname + location.search + hash);
    pokaz(cel, { fokus: true, animuj: e.detail > 0 });   // detail 0 = klawiatura / programowe .click(): bez ruchu
  });
  window.addEventListener('popstate', function () { pokaz(biezacy(), { fokus: true }); });
  window.addEventListener('hashchange', function () { pokaz(biezacy(), { fokus: true }); });
  pokaz(biezacy(), { fokus: false, przewin: !!celZHasha(location.hash) });

  var toastT = null;
  function toast(t) {
    var el = $('[data-kt-toast]'); $('[data-kt-toast-t]', el).textContent = t; el.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(function () { el.hidden = true; }, 4000);
  }

  /* ── 3. okno danych uczestnika ── */
  var oknoD = document.getElementById('okno-dane'), formD = $('[data-kt-dane-form]', oknoD);
  var tytD = $('.hf-okno__t', oknoD), btnD = $('[data-kt-dane-zapisz] [data-fv-label]', oknoD);
  var TYT_NOWE = tytD.textContent, BTN_NOWE = btnD.textContent;
  var podglad = $('[data-kt-podglad]', oknoD), wersja = 2;
  function luka(t) { return '<span class="hf-luka-w">[' + t + ']</span>'; }
  /* 20.10 (2010f): data urodzenia słownie „7 marca 1994” (dopełniacz, twarda spacja po dniu) — ta sama funkcja co konto_hf.data_slownie */
  var MIES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function dataSlownie(iso) { var p = iso.split('-'); return (+p[2]) + '\u00a0' + MIES[+p[1] - 1] + ' ' + p[0]; }
  /* 2010g: data urodzenia jednym polem dd.mm.rrrr (ręcznie albo z kalendarza); zapis ISO. Przyjmuje też 7.3.1994, 7-3-1994, 07031994. */
  var MIES_M = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function czescDaty(v) {
    v = (v || '').trim();
    var m = /^(\d{1,2})[.\-\/ ]+(\d{1,2})[.\-\/ ]+(\d{4})$/.exec(v) || /^(\d{2})(\d{2})(\d{4})$/.exec(v);
    return m ? { d: +m[1], m: +m[2], r: +m[3] } : null;
  }
  function problemDaty(v, el) {   // komunikat albo '' (poprawna)
    var c = czescDaty(v);
    if (!c) return 'Enter the date in the format dd.mm.yyyy, e.g. 07.03.1994';
    if (c.m < 1 || c.m > 12) return 'The month is a number from 1 to 12';
    var dni = new Date(Date.UTC(c.r, c.m, 0)).getUTCDate();
    if (c.d < 1 || c.d > 31) return 'The day is a number from 1 to 31';
    if (c.d > dni) return MIES_M[c.m - 1].charAt(0).toUpperCase() + MIES_M[c.m - 1].slice(1) + ' ' + c.r + ' has ' + dni + ' days – check the day';
    var t = new Date(), ty = t.getFullYear(), tm = t.getMonth() + 1, td = t.getDate();
    if (c.r > ty || (c.r === ty && (c.m > tm || (c.m === tm && c.d > td)))) return 'The date of birth cannot be in the future';
    var wiek = ty - c.r - (tm < c.m || (tm === c.m && td < c.d) ? 1 : 0), mn = +(el && el.getAttribute('data-ur-min') || 16), mx = +(el && el.getAttribute('data-ur-max') || 100);
    if (wiek < mn) return 'Trainee details must be given by a person aged at least ' + mn + ' – check the year of birth';
    if (wiek > mx) return 'Check the year of birth – this gives an age over ' + mx;
    return '';
  }
  if (window.WalidatoryPL) {
    WalidatoryPL.RULES['data-ur-kt'] = function (v, el) { return !problemDaty(v, el); };
    WalidatoryPL.EXPLAIN['data-ur-kt'] = function (v, el) { return problemDaty(v, el) || null; };
  }
  var pUr = $('#kt-ur'), p2 = function (n) { return ('0' + n).slice(-2); };
  function dataUrIso() {   // ISO tylko dla poprawnej daty
    var c = czescDaty(pUr.value);
    return c && !problemDaty(pUr.value, pUr) ? c.r + '-' + p2(c.m) + '-' + p2(c.d) : '';
  }
  function dataUr() {   // podgląd: poprawna data słownie, niepełna — tym, co wpisano
    var iso = dataUrIso(); if (iso) return dataSlownie(iso);
    return pUr.value.trim();
  }
  function isoNaPole(iso) { var p = iso.split('-'); return p[2] + '.' + p[1] + '.' + p[0]; }
  /* pisanie samych cyfr: kropki same po dniu i miesiącu (nie przy kasowaniu) */
  pUr.addEventListener('input', function (e) {
    if (e.inputType && e.inputType.indexOf('delete') === 0) return;
    if (/^\d{2}$/.test(pUr.value) || /^\d{2}\.\d{2}$/.test(pUr.value)) pUr.value += '.';
  });
  /* 2010h (uwaga usera: „kalendarz w naszym stylu”): własny kalendarz hf-kalendarz.js (APG Date Picker Dialog) zamiast natywnego
     <input type="date">; zakres: dziś … 100 lat wstecz; puste pole → najpierw szybki wybór roku. Wybór wpisuje dd.mm.rrrr i od razu
     przechodzi walidację pola (wiek ≥ 16 — komunikat przy polu), podgląd „Na dokumencie” bez opóźnienia. */
  if (window.HfKalendarz) {
    HfKalendarz.podepnij(pUr, $('[data-kt-kal]', oknoD), {
      etykieta: 'Choose your date of birth',
      poWyborze: function () { if (formD._fv) formD._fv.revalidate(pUr); odswiezPodglad(true); }
    });
  }
  var pKraj = $('#kt-kraj');
  function krajNazwa() { var o = pKraj.options[pKraj.selectedIndex]; return o && o.value ? o.textContent : ''; }
  function ustawKraj(nazwa) {
    var o = [].slice.call(pKraj.options).filter(function (x) { return x.textContent === nazwa; })[0];
    pKraj.value = o ? o.value : ''; if (pKraj._ckSync) pKraj._ckSync();
  }
  function miejsceTekst() { var m = $('#kt-miasto').value.trim(), k = krajNazwa(); return [m, k].filter(Boolean).join(', '); }
  function imieNazwisko() { return $('#kt-imie').value.trim(); }
  var podT = null;
  function odswiezPodglad(natychmiast) {
    clearTimeout(podT);
    var zrob = function () {
      var im = imieNazwisko(), ur = dataUr(), mi = miejsceTekst();
      podglad.innerHTML = (im ? esc(im) : luka('first name and surname')) + ' · born ' + (ur ? esc(ur) : luka('date')) + ' · '
        + (mi ? esc(mi) : luka('city, country'));
    };
    if (natychmiast) zrob(); else podT = setTimeout(zrob, 400);
  }
  formD.addEventListener('input', function () { odswiezPodglad(false); });
  function trybD(t) {   // formularz | zablokowane | ok
    $$('[data-kt-okno-tryb]', oknoD).forEach(function (el) { el.hidden = el.getAttribute('data-kt-okno-tryb') !== t; });
    $('[data-kt-dane-ok]', oknoD).hidden = t !== 'ok';
  }
  function otworzDane(opener) {
    var zmiana = DANE !== 'puste';
    formD.reset();
    if (pKraj._ckSync) pKraj._ckSync();
    wyczysc(formD);
    if (DANE === 'zablokowane') { trybD('zablokowane'); tytD.textContent = 'Your trainee details'; }
    else {
      trybD('formularz');
      tytD.textContent = zmiana ? 'Edit your details' : TYT_NOWE;
      btnD.textContent = zmiana ? 'Save changes' : BTN_NOWE;
      if (zmiana) {   // 2010f: imię i nazwisko z data-kt-imie / data-kt-nazwisko, data z <time datetime>, miasto i kraj jednym polem
        var im = $('[data-kt-pole="imie"]'), mj = $('[data-kt-pole="miejsce"]').textContent, ix = mj.lastIndexOf(', ');
        $('#kt-imie').value = im.getAttribute('data-kt-imie');
        pUr.value = isoNaPole($('[data-kt-pole="ur"]').getAttribute('datetime'));
        $('#kt-miasto').value = ix > -1 ? mj.slice(0, ix) : mj; ustawKraj(ix > -1 ? mj.slice(ix + 2) : '');
        $('#kt-email').value = $('[data-kt-pole="email"]').textContent;
      }
    }
    oknoD.setAttribute('data-kt-tryb', DANE === 'zablokowane' ? 'zablokowane' : zmiana ? 'zmiana' : 'nowe');
    /* 2010f: w trybie „zmiana” opis okna, podgląd i linia z ikonami są schowane (CSS) — opisem okna zostaje jedno zdanie pod przyciskami */
    oknoD.setAttribute('aria-describedby', DANE !== 'zablokowane' && zmiana ? 'kt-dane-nota' : 'okno-dane-o');
    odswiezPodglad(true);
    window.HfOkno.otworz('okno-dane', opener);
  }
  $$('[data-kt-dane-okno]').forEach(function (b) { b.addEventListener('click', function () { otworzDane(b); }); });
  $$('[data-kt-rozpocznij]').forEach(function (a) {   // „Rozpocznij kurs”: przy pustych danych otwiera okno (makieta S2), inaczej LearnDash
    if (DANE === 'puste') a.setAttribute('aria-haspopup', 'dialog');
    a.addEventListener('click', function (e) { if (DANE !== 'puste') return; e.preventDefault(); e.stopPropagation(); otworzDane(a); }, true);
  });
  formD.addEventListener('submit', function (e) {   // walidacja (faza capture) przepuszcza tu tylko poprawny formularz
    e.preventDefault();
    if (window.FormValidation) FormValidation.unlockForm(formD);
    var nowe = oknoD.getAttribute('data-kt-tryb') === 'nowe';
    wersja = nowe ? 1 : wersja + 1;
    var im = $('[data-kt-pole="imie"]'), ur = $('[data-kt-pole="ur"]'), iso = dataUrIso();
    im.textContent = imieNazwisko(); im.setAttribute('data-kt-imie', imieNazwisko());
    ur.setAttribute('datetime', iso); ur.textContent = dataSlownie(iso);
    $('[data-kt-pole="miejsce"]').textContent = miejsceTekst();
    $('[data-kt-pole="email"]').textContent = $('#kt-email').value.trim();
    $('[data-kt-wersja]').textContent = 'ver. ' + wersja + ' of ' + DZIS;
    $('[data-kt-dane-ok-t]', oknoD).textContent = 'Details saved – ver. ' + wersja + ' of ' + DZIS + '.';
    $('[data-kt-dane-ok-o]', oknoD).textContent = nowe ? 'The course opens on the e-learning platform.' : 'The new version will go on your next certificates of completion.';
    if (DANE === 'puste') {   // od teraz konto ma dane: Moje dane w stanie wypełnionym, „Rozpocznij kurs” prowadzi do kursu
      DANE = 'wypelnione';
      $$('[data-kt-dane-stan]').forEach(function (el) { el.hidden = el.getAttribute('data-kt-dane-stan').split(' ').indexOf(DANE) === -1; });
      $$('[data-kt-rozpocznij]').forEach(function (a) { a.removeAttribute('aria-haspopup'); });
      $$('[data-kt-desc]').forEach(function (el) { el.hidden = el.getAttribute('data-kt-desc') !== 'pelne'; });
    }
    trybD('ok');
    var t = $('[data-kt-dane-ok-t]', oknoD); t.focus();
  });

  /* ── 11. (28.10 f) pole „Pracownik” — combobox z podpowiedziami osób z zespołu. Uwaga usera: „Przypisz dostęp pracownikowi powinniśmy mieć
     dropdown z możliwością wpisania nowego pracownika (… podpowiadać poprzednie maile, by nie pisać ich kilka razy tych samych)”.
     Wzorzec WAI-ARIA APG „Editable Combobox With List Autocomplete”: fokus zostaje w polu (role="combobox"), lista role="listbox",
     bieżąca pozycja przez aria-activedescendant; pisanie filtruje (imię, nazwisko — początek słowa, kilka słów naraz; e-mail — dowolny fragment;
     bez polskich znaków: „wojc” → Wójcik; e-mail od początku części adresu albo dowolny fragment, gdy wpisano „@” / „.”) i podświetla dopasowanie; pierwsza pasująca pozycja aktywna (jak ck-lista.js), Enter ją wybiera.
     Klawiatura: ↓ / ↑ (otwiera, przesuwa, zawija), Alt+↓ otwiera, Enter wybiera, Esc zamyka listę (drugi Esc czyści pole; okna nie zamyka),
     Tab zamyka bez wyboru. Mysz: klik w pole / ⌄ otwiera, klik w pozycję wybiera (pointerdown nie zabiera fokusu z pola).
     Ostatnia pozycja zawsze „Dodaj nową osobę: „{tekst}”” — tekst z @ trafia do pola E-mail, inny do „Imię i nazwisko”; pola nowej osoby
     ([data-kt-nowa]) rozwijają się pod polem. Wybór osoby z zespołu: chip (inicjały, imię i nazwisko, e-mail, stanowisko · liczba aktywnych
     kursów) + „Zmień”; pola osoby wypełnione i readonly (wysyłane z formularzem), schowane. Duplikat: e-mail nowej osoby = e-mail kogoś
     z zespołu → komunikat „Ta osoba jest już w zespole – wybierz ją z listy” + akcja „Wybierz z listy: {imię}” (data-kt-kombo-dup).
     Osoba, której nie można wybrać (ma już dostęp do tego kursu / jest już administratorem), stoi na liście wyszarzona z powodem (aria-disabled).
     Dane: data-kt-osoby (konto_hf.osoby_zespolu) — wspólne dla obu pól; nowa osoba po wysłaniu zaproszenia trafia na listę. Bez JS pole jest
     ukryte (hidden), a pola nowej osoby stoją jak dotąd. Style: hf-konto.css blok „28.10 f”. */
  var OSOBY = null, KOMBO = {};
  function normZn(t) {   /* znak po znaku (długość bez zmian → zakresy podświetlenia pasują do oryginału): małe litery, bez ogonków, ł → l */
    return [].map.call(String(t), function (c) { var x = c.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); return x === 'ł' ? 'l' : (x.charAt(0) || c); }).join('');
  }
  function inicjaly(n) { var s = String(n).trim().split(/\s+/); return ((s[0] || '').charAt(0) + (s.length > 1 ? s[s.length - 1].charAt(0) : '')).toUpperCase(); }
  function kursyOsoby(email) { var x = String(email).toLowerCase(); return $$('tr[data-kt-grupa][data-kt-email]').filter(function (tr) { return tr.dataset.ktEmail.toLowerCase() === x; }); }
  function odmPl(n, f) { var j = n % 10, d = n % 100; return n + ' ' + (n === 1 ? f[0] : j >= 2 && j <= 4 && (d < 12 || d > 14) ? f[1] : f[2]); }
  function osobaPoEmail(v) { var x = String(v || '').trim().toLowerCase(); return x && OSOBY ? OSOBY.filter(function (o) { return o.e.toLowerCase() === x; })[0] || null : null; }
  function podswietl(t, zak) {
    var out = '', i = 0;
    zak.forEach(function (z) { out += esc(t.slice(i, z[0])) + '<mark class="kt-kombo__hl">' + esc(t.slice(z[0], z[1])) + '</mark>'; i = z[1]; });
    return out + esc(t.slice(i));
  }
  function dopasuj(os, q) {   /* → null | { r: ranga (0 początek imienia, 1 początek słowa, 2 początek e-maila, 3 fragment e-maila), n / e: zakresy } */
    var qn = normZn(q).trim();
    if (!qn) return { r: 9, n: [], e: [] };
    var nn = normZn(os.i), en = normZn(os.e), slowa = [], re = /\S+/g, m, zak = [], uzyte = {};
    while ((m = re.exec(nn))) slowa.push([m.index, m[0]]);
    var okN = qn.split(/\s+/).every(function (t) {
      for (var k = 0; k < slowa.length; k++) if (!uzyte[k] && slowa[k][1].indexOf(t) === 0) { uzyte[k] = 1; zak.push([slowa[k][0], slowa[k][0] + t.length]); return true; }
      return false;
    });
    if (okN) return { r: nn.indexOf(qn) === 0 ? 0 : 1, n: zak.sort(function (a, b) { return a[0] - b[0]; }), e: [] };
    /* e-mail: od początku części adresu (po „.”, „@”, „_”, „-”: „now” → m.nowicki, „firma” → wszyscy z firma.pl); z „@” albo „.” w zapytaniu — dowolny fragment */
    var qe = qn.replace(/\s+/g, ''), j = -1, re2 = /[^.@_+-]+/g;
    if (/[@.]/.test(qe)) j = en.indexOf(qe);
    else while ((m = re2.exec(en))) if (en.indexOf(qe, m.index) === m.index) { j = m.index; break; }
    return j === -1 ? null : { r: j === 0 ? 2 : 3, n: [], e: [[j, j + qe.length]] };
  }
  /* 28.10 g (uwaga usera: „…nagle rozwija się modal”): zmiana treści okna (pola nowej osoby, „Dodaj stanowisko”, podpowiedź pola) NIE skacze —
     wysokość 0 ↔ docelowa 200 ms (--hf-ease, ease-out), razem z przezroczystością; wynik pozostaje stanem atrybutu hidden (walidator ck-form-validation
     i hf-okno.js patrzą na [hidden]): rozwijanie zdejmuje hidden od razu, zwijanie ustawia go po animacji (inert od razu — bez fokusu i czytnika).
     prefers-reduced-motion: reduce albo okno zamknięte → bez animacji. Overflow:hidden tylko na czas animacji (obrys fokusu nie jest ucinany). */
  var REDUKCJA = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var ANIM = [];   /* trwające animacje rozwijania (kolejka dla „po rozwinięciu”) */
  function poRozwinieciu(fn) {
    var a = ANIM.slice();
    if (!a.length) { fn(); return; }
    Promise.all(a.map(function (x) { return x.finished.catch(function () {}); })).then(function () { fn(); });
  }
  function rozwin(el, pokaz) {
    if (!el) return;
    pokaz = !!pokaz;
    var cel = el._ktRozw !== undefined ? el._ktRozw : !el.hidden;
    if (cel === pokaz) return;
    el._ktRozw = pokaz;
    if (el._ktAn) { var st = el._ktAn; el._ktAn = null; ANIM.splice(ANIM.indexOf(st), 1); st.onfinish = null; st.cancel(); }
    el.style.overflow = ''; el.inert = false;
    var dlg = el.closest('dialog');
    var ruch = typeof el.animate === 'function' && !REDUKCJA.matches && dlg && dlg.open;
    if (pokaz) el.hidden = false;
    if (!ruch || (!pokaz && el.hidden)) { el.hidden = !pokaz; return; }
    var h = el.offsetHeight;
    if (!h) { el.hidden = !pokaz; return; }
    if (!pokaz) el.inert = true;
    el.style.overflow = 'hidden';
    var cs = getComputedStyle(el);   /* marginesy animowane razem z wysokością — bez skoku na końcu (akapit podpowiedzi, przycisk „Dodaj stanowisko”) */
    var pelny = { height: h + 'px', marginTop: cs.marginTop, marginBottom: cs.marginBottom, opacity: 1 }, pusty = { height: '0px', marginTop: '0px', marginBottom: '0px', opacity: 0 };
    var a = el.animate(pokaz ? [pusty, pelny] : [pelny, pusty], { duration: 200, easing: 'cubic-bezier(0.23, 1, 0.32, 1)', fill: 'forwards' });
    el._ktAn = a; ANIM.push(a);
    a.onfinish = function () {
      el._ktAn = null; ANIM.splice(ANIM.indexOf(a), 1);
      if (!pokaz) el.hidden = true;
      el.style.overflow = ''; el.inert = false; a.cancel();
    };
  }
  function chipHtml(os, nowa, dop) {
    if (nowa) return '<span class="kt-kombo__av kt-kombo__av--nowa" aria-hidden="true">' + ikona('user-plus') + '</span><span class="kt-kombo__t">'
      + '<span class="kt-kombo__n">New person</span><span class="kt-kombo__e">' + esc(dop || 'add the details below') + '</span></span>';
    /* chip: dwie linie — imię i nazwisko; e-mail · stanowisko (przy „Zmień dane przypisania”: e-mail · dopisek) */
    return '<span class="kt-kombo__av" aria-hidden="true">' + esc(inicjaly(os.i)) + '</span><span class="kt-kombo__t">'
      + '<span class="kt-kombo__n">' + esc(os.i) + (os.ty ? ' <span class="kt-kombo__ty">(Ty)</span>' : '') + '</span>'
      + '<span class="kt-kombo__e">' + esc([os.e, dop || os.s].filter(Boolean).join(' · ')) + '</span></span>';
  }
  /* o: { imie, email, stanowisko (input | null), wylacz(os) → '' | powód, poZmianie() } */
  function kombo(pole, o) {
    if (!pole) return null;
    if (!OSOBY) { try { OSOBY = JSON.parse(pole.getAttribute('data-kt-osoby') || '[]'); } catch (er) { OSOBY = []; } }
    var px = pole.getAttribute('data-kt-kombo'), form = pole.closest('form');
    var inp = $('[role="combobox"]', pole), lb = $('[role="listbox"]', pole), btn = $('[data-kt-kombo-btn]', pole);
    var rz = $('[data-kt-kombo-szukaj]', pole), wyb = $('[data-kt-kombo-wyb]', pole), chip = $('[data-kt-kombo-chip]', pole), zmien = $('[data-kt-kombo-zmien]', pole);
    var stat = $('[data-kt-kombo-status]', pole), nowe = $$('[data-kt-nowa="' + px + '"]', form), dup = $('[data-kt-kombo-dup="' + px + '"]', form);
    var pola = [o.imie, o.email, o.stanowisko].filter(Boolean), podp = $('.hint', pole);
    var S = { tryb: 'szukaj', osoba: null, wlasny: '', akt: -1, opcje: [] }, statT = 0;
    pole.hidden = false;
    function mow(t) { clearTimeout(statT); statT = setTimeout(function () { stat.textContent = t; }, 350); }
    function otwarta() { return !lb.hidden; }
    function rysuj() {
      var q = inp.value, qt = q.trim(), lista = [];
      OSOBY.forEach(function (os, k) { var d = dopasuj(os, q); if (d) lista.push({ os: os, d: d, k: k, w: o.wylacz ? o.wylacz(os) : '' }); });
      lista.sort(function (a, b) { return (a.w ? 1 : 0) - (b.w ? 1 : 0) || a.d.r - b.d.r || a.k - b.k; });   /* wyszarzone na koniec */
      var html = lista.length ? '' : '<li class="kt-kombo__brak" role="presentation">Nobody in your team matches "' + esc(qt) + '"</li>';
      lista.forEach(function (x, j) {
        var os = x.os, n = kursyOsoby(os.e).length, pow = x.w;
        var meta = pow || [os.s, n ? odmPl(n, ['active course', 'active courses', 'active courses']) : ''].filter(Boolean).join(' · ');
        html += '<li role="option" class="kt-kombo__o' + (pow ? ' is-wyl' : '') + '" id="' + inp.id + '-o' + j + '" data-e="' + esc(os.e) + '" aria-selected="false"'
          + (pow ? ' aria-disabled="true"' : '') + '><span class="kt-kombo__av" aria-hidden="true">' + esc(inicjaly(os.i)) + '</span><span class="kt-kombo__t">'
          + '<span class="kt-kombo__n">' + podswietl(os.i, x.d.n) + (os.ty ? ' <span class="kt-kombo__ty">(Ty)</span>' : '') + '</span>'
          + '<span class="kt-kombo__e">' + podswietl(os.e, x.d.e) + '</span>'
          + (meta ? '<span class="kt-kombo__m' + (pow ? ' kt-kombo__m--wyl' : '') + '">' + esc(meta) + '</span>' : '') + '</span></li>';
      });
      html += '<li role="option" class="kt-kombo__o kt-kombo__o--nowa" id="' + inp.id + '-onowa" data-nowa aria-selected="false">'
        + '<span class="kt-kombo__av kt-kombo__av--nowa" aria-hidden="true">' + ikona('user-plus') + '</span><span class="kt-kombo__t"><span class="kt-kombo__n">'
        + (qt ? 'Add a new person: "' + esc(qt) + '"' : 'Add a new person') + '</span></span></li>';
      lb.innerHTML = html;
      S.opcje = $$('[role="option"]', lb);
      mow(lista.length ? odmPl(lista.length, ['person', 'people', 'people']) + ' from your team on the list' + (qt ? '' : ', the up and down arrows choose') : 'Nobody in your team matches – you can add a new person');
      return lista.length;
    }
    function ustawAkt(j, przewin) {
      S.akt = S.opcje.length ? (j + S.opcje.length) % S.opcje.length : -1;
      S.opcje.forEach(function (li, k) { li.classList.toggle('is-aktywna', k === S.akt); });
      if (S.akt < 0) { inp.removeAttribute('aria-activedescendant'); return; }
      var li = S.opcje[S.akt];
      inp.setAttribute('aria-activedescendant', li.id);
      if (przewin !== false) {
        if (li.offsetTop < lb.scrollTop) lb.scrollTop = li.offsetTop - 4;
        else if (li.offsetTop + li.offsetHeight > lb.scrollTop + lb.clientHeight) lb.scrollTop = li.offsetTop + li.offsetHeight - lb.clientHeight + 4;
      }
    }
    function pierwszaDostepna() { for (var j = 0; j < S.opcje.length; j++) if (S.opcje[j].getAttribute('aria-disabled') !== 'true') return j; return -1; }
    /* 28.10 g: lista jako NAKŁADKA (position: fixed względem widoku) — okno nie zmienia wysokości przy otwarciu ani filtrowaniu, a lista stoi tam,
       gdzie lista wyboru serwisu (ck-lista): tuż pod polem, odstęp −1 px (wspólny obrys), szerokość pola, obrys atramentu, biały panel. Fixed (nie absolute),
       bo przewijana treść okna (overflow-y: auto) i samo okno (overflow: hidden) ucinałyby nakładkę absolutną. Układ liczy ulozLB():
       • kierunek wybierany RAZ przy otwarciu (pod polem; nad polem, gdy pod nim brakuje miejsca na pełną listę, a nad polem jest go więcej) i trzymany,
         dopóki lista jest otwarta — filtrowanie nie przerzuca listy góra ↔ dół; po przewinięciu / zmianie rozmiaru kierunek liczony od nowa;
       • wysokość = naturalna (limit CSS ≈ 5,5 pozycji), przycięta do miejsca po wybranej stronie (visualViewport — klawiatura ekranowa) z marginesem 8 px;
       • przewijanie treści okna / resize / visualViewport przesuwają listę razem z polem; gdy pole wyjedzie poza widoczną treść okna, lista się zamyka. */
    var rzEl = $('.kt-kombo__rz', pole), tresc = pole.closest('.hf-okno__tresc'), dlg = pole.closest('dialog'), nasluch = false, nadPolem = null, rAF = 0;
    function widok() { var v = window.visualViewport; return v ? { t: v.offsetTop, h: v.height } : { t: 0, h: window.innerHeight }; }
    function ulozLB(przelicz) {
      if (lb.hidden) return;
      var r = rzEl.getBoundingClientRect(), v = widok(), M = 8;
      if (tresc) {   /* pole poza widoczną częścią treści okna → lista nie ma do czego się „doczepić” */
        var tr = tresc.getBoundingClientRect();
        if (r.bottom <= tr.top + 4 || r.top >= tr.bottom - 4) { zamknij(); return; }
      }
      lb.style.maxHeight = ''; lb.style.width = r.width + 'px'; lb.style.left = r.left + 'px';
      var pelna = parseFloat(getComputedStyle(lb).maxHeight) || 316, h = lb.offsetHeight;
      var dol = v.t + v.h - r.bottom - M, gora = r.top - v.t - M;
      if (nadPolem === null || przelicz) nadPolem = dol < pelna && gora > dol;
      var wolne = Math.max(nadPolem ? gora : dol, 96);
      if (h > wolne) { lb.style.maxHeight = wolne + 'px'; h = lb.offsetHeight; }
      lb.style.top = (nadPolem ? r.top - h + 1 : r.bottom - 1) + 'px';
      lb.classList.toggle('is-nad', nadPolem);
      pole.classList.toggle('is-nad', nadPolem);
    }
    function planuj() { if (!rAF) rAF = requestAnimationFrame(function () { rAF = 0; ulozLB(true); }); }
    function nasluchuj(wl) {
      if (wl === nasluch) return;
      nasluch = wl;
      var f = wl ? 'addEventListener' : 'removeEventListener';
      if (tresc) tresc[f]('scroll', planuj, { passive: true });
      window[f]('resize', planuj);
      if (window.visualViewport) { window.visualViewport[f]('resize', planuj); window.visualViewport[f]('scroll', planuj); }
    }
    function otworz(akt) {
      var bylaOtwarta = otwarta();
      rysuj();
      if (!bylaOtwarta) nadPolem = null;
      lb.hidden = false; pole.classList.add('is-otwarta');
      inp.setAttribute('aria-expanded', 'true'); btn.setAttribute('aria-expanded', 'true');
      ulozLB(false); nasluchuj(true);
      /* pisanie: aktywna pierwsza pozycja, którą można wybrać (osoba albo „Dodaj nową osobę”); puste pole: żadna; ↓: pierwsza dostępna */
      ustawAkt(akt === 'pierwsza' || (akt === undefined && inp.value.trim()) ? pierwszaDostepna() : akt === undefined ? -1 : akt);
    }
    function zamknij() {
      lb.hidden = true; pole.classList.remove('is-otwarta', 'is-nad'); lb.classList.remove('is-nad');
      lb.style.top = lb.style.left = lb.style.width = lb.style.maxHeight = '';
      inp.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-expanded', 'false');
      inp.removeAttribute('aria-activedescendant'); S.akt = -1; nasluchuj(false);
    }
    if (dlg) dlg.addEventListener('hf-okno:zamkniete', function () { if (otwarta()) zamknij(); });
    function zmienFv() { inp.dispatchEvent(new Event('change', { bubbles: true })); }   /* ck-form-validation: pole bez widocznych kontrolek → błąd zdjęty */
    function tryb(t) {
      S.tryb = t;
      rz.hidden = t !== 'szukaj'; wyb.hidden = t === 'szukaj';
      rozwin(podp, t === 'szukaj');   /* 28.10 g: podpowiedź pola zwija się łagodnie, gdy w jej miejscu jest chip */
      nowe.forEach(function (b) { rozwin(b, t === 'nowa' || t === 'edycja'); });   /* 28.10 g: łagodnie, nie skokiem */
      pola.forEach(function (p) { p.readOnly = t === 'osoba'; if (t === 'osoba') p.setAttribute('aria-readonly', 'true'); else p.removeAttribute('aria-readonly'); });
      pole.setAttribute('data-kt-kombo-tryb', t);
      if (t !== 'szukaj') zamknij();
      zmienFv(); syncDup();
      if (o.poZmianie) o.poZmianie(t);
    }
    function wyczyscPola() { pola.forEach(function (p) { p.value = ''; }); }
    function ustawOsobe(os, fokus) {
      wyczyscPola();
      o.imie.value = os.i; o.email.value = os.e; if (o.stanowisko) o.stanowisko.value = os.s || '';
      S.osoba = os; S.wlasny = '';
      inp.value = os.i;
      chip.innerHTML = chipHtml(os);
      $('.visually-hidden', zmien).textContent = ' person: ' + os.i;
      tryb('osoba');
      if (fokus !== false) zmien.focus();
      mow('Selected: ' + os.i + ', ' + os.e + '.');
    }
    function ustawNowa(tekst, edyt) {
      var t = String(tekst || '').trim();
      S.osoba = null;
      if (edyt) {   /* „Zmień dane przypisania”: chip osoby, pola wypełnione i edytowalne, jej własny e-mail nie jest duplikatem */
        wyczyscPola();
        o.imie.value = edyt.i; o.email.value = edyt.e; if (o.stanowisko) o.stanowisko.value = edyt.s || '';
        S.wlasny = edyt.e.toLowerCase();
        chip.innerHTML = chipHtml(edyt, false, 'you are changing the assignment details');
        $('.visually-hidden', zmien).textContent = ' person: ' + edyt.i;
        tryb('edycja');
        return;
      }
      S.wlasny = '';
      wyczyscPola();
      if (t) { if (/@/.test(t)) o.email.value = t; else o.imie.value = t; }
      chip.innerHTML = chipHtml(null, true);
      $('.visually-hidden', zmien).textContent = ' person (new person)';
      tryb('nowa');
      var f1 = o.imie.value ? o.email : o.imie;   /* fokus na pierwszym NOWYM polu; bez skoku przewijania w trakcie rozwijania — widoczność po animacji */
      f1.focus({ preventScroll: true });
      poRozwinieciu(function () { if (document.activeElement === f1) f1.scrollIntoView({ block: 'nearest' }); });
      if (o.email.value && dupOsoba() && form._fv) form._fv.revalidate(o.email);   /* duplikat widać od razu — wartość przyszła z listy, nie z pisania */
      mow('New person – add the first name, surname and e-mail.');
    }
    function wybierz(li) {
      if (!li) return;
      if (li.getAttribute('aria-disabled') === 'true') { mow('Cannot be chosen: ' + li.textContent.replace(/\s+/g, ' ').trim() + '.'); return; }
      if (li.hasAttribute('data-nowa')) ustawNowa(inp.value);
      else { var os = osobaPoEmail(li.getAttribute('data-e')); if (os) ustawOsobe(os); }
    }
    function szukaj(fokus) {
      S.osoba = null; S.wlasny = '';
      tryb('szukaj');
      inp.value = '';
      if (fokus) { inp.focus(); otworz(); }
    }
    /* duplikat: e-mail nowej osoby = e-mail kogoś z zespołu (tryb „nowa”; w „edycja” bez własnego e-maila) */
    function dupOsoba() {
      if (S.tryb !== 'nowa' && S.tryb !== 'edycja') return null;
      var os = osobaPoEmail(o.email.value);
      return os && os.e.toLowerCase() !== S.wlasny ? os : null;
    }
    var errE = document.getElementById(o.email.id + '-error');
    function syncDup() {
      var os = dupOsoba(), pow = os && o.wylacz ? o.wylacz(os) : '';
      var pokaz = !!(os && !pow && errE && !errE.hidden);
      dup.hidden = !pokaz;
      if (pokaz) $('span:not(.visually-hidden)', dup).textContent = 'Choose from the list: ' + os.i;
    }
    if (errE && window.MutationObserver) new MutationObserver(syncDup).observe(errE, { attributes: true, attributeFilter: ['hidden'], childList: true });
    dup.addEventListener('click', function () { var os = dupOsoba(); if (os) ustawOsobe(os); });

    inp.addEventListener('input', function () { otworz(); });
    inp.addEventListener('click', function () { if (!otwarta()) otworz(); });
    btn.addEventListener('click', function () { if (otwarta()) zamknij(); else otworz(); inp.focus(); });
    lb.addEventListener('pointerdown', function (e) { e.preventDefault(); });   /* fokus zostaje w polu (bez „wyjścia z pola” i błędu w trakcie wyboru) */
    lb.addEventListener('click', function (e) { wybierz(e.target.closest('[role="option"]')); });
    lb.addEventListener('pointermove', function (e) { var li = e.target.closest('[role="option"]'); var j = S.opcje.indexOf(li); if (j > -1 && j !== S.akt) ustawAkt(j, false); });
    inp.addEventListener('keydown', function (e) {
      var k = e.key;
      if (k === 'ArrowDown') { e.preventDefault(); if (!otwarta()) { otworz(e.altKey ? -1 : 'pierwsza'); return; } if (!e.altKey) ustawAkt(S.akt + 1); }
      else if (k === 'ArrowUp') { e.preventDefault(); if (!otwarta()) { otworz(-1); ustawAkt(S.opcje.length - 1); return; } if (e.altKey) { if (S.akt > -1) wybierz(S.opcje[S.akt]); else zamknij(); } else ustawAkt(S.akt < 0 ? S.opcje.length - 1 : S.akt - 1); }
      else if (k === 'Enter') { if (otwarta()) { e.preventDefault(); if (S.akt > -1) wybierz(S.opcje[S.akt]); } }
      else if (k === 'Escape') {   /* najpierw lista, potem tekst; okno zamyka dopiero Esc w pustym, zamkniętym polu */
        if (otwarta()) { e.preventDefault(); e.stopPropagation(); zamknij(); }
        else if (inp.value) { e.preventDefault(); e.stopPropagation(); inp.value = ''; }
      }
      else if (k === 'Tab') zamknij();
    });
    document.addEventListener('pointerdown', function (e) { if (otwarta() && !pole.contains(e.target)) zamknij(); });
    zmien.addEventListener('click', function () { szukaj(true); });

    var api = {
      reset: function () { S.osoba = null; S.wlasny = ''; inp.value = ''; zamknij(); tryb('szukaj'); wyczyscPola(); dup.hidden = true; },
      ustawOsobe: ustawOsobe, ustawNowa: ustawNowa, edycja: function (os) { ustawNowa('', os); }, szukaj: szukaj,
      tryb: function () { return S.tryb; }, osoba: function () { return S.osoba; }, dup: dupOsoba, input: inp,
      wylacz: function (os) { return o.wylacz ? o.wylacz(os) : ''; },
      zapamietaj: function () {   /* po wysłaniu: nowa osoba trafia na listę, zmienione dane osoby — poprawione na liście */
        var d = { i: o.imie.value.trim(), e: o.email.value.trim(), s: o.stanowisko ? o.stanowisko.value.trim() : '' };
        if (!d.e) return;
        var stara = S.tryb === 'edycja' ? osobaPoEmail(S.wlasny) : osobaPoEmail(d.e);
        if (stara) { if (S.tryb !== 'osoba') { stara.i = d.i; stara.e = d.e; if (o.stanowisko) stara.s = d.s; } }
        else OSOBY.push({ i: d.i, e: d.e, s: d.s, ty: false });
      }
    };
    KOMBO[px] = api;
    return api;
  }
  function dupTekst(k) {   /* komunikat duplikatu: osoba z zespołu (akcja „Wybierz z listy”) albo osoba, której tu wybrać nie można (powód z listy) */
    var os = k && k.dup(); if (!os) return null;
    var pow = k.wylacz(os);
    return pow ? 'This person is already in your team and ' + pow + ' – enter a different address' : 'This person is already in your team – choose them from the list';
  }
  var WK = window.WalidatoryPL;
  if (WK) {
    WK.RULES['kt-osoba'] = function () { return false; };   /* widoczne pole tekstowe z treścią = nic nie wybrano (wybór chowa pole) */
    WK.EXPLAIN['kt-osoba'] = function () { return 'Choose a person from the list or "Add a new person" at the end of the list'; };
    WK.RULES['kt-p-email'] = function (v) { return WK.isValidEmail(v.trim()) && !(KOMBO['kt-p'] && KOMBO['kt-p'].dup()); };
    WK.EXPLAIN['kt-p-email'] = function (v) { return WK.EXPLAIN.email(v.trim()) || dupTekst(KOMBO['kt-p']); };
  }

  /* ── 4. zespół: okno przypisania w 3 stanach + „Cofnij” ── */
  var oknoP = document.getElementById('okno-przypisz'), formP = $('[data-kt-przypisz-form]', oknoP);
  var wiersz = null;   // wiersz, z którego otwarto okno (null = wybór dostępu z listy)
  function grupaCel() { return wiersz ? wiersz.dataset.ktGrupa : ((formP.elements['kt-dostep'] && formP.elements['kt-dostep'].value) || ''); }
  function maDostep(email, g, bez) { return !!g && kursyOsoby(email).some(function (tr) { return tr.dataset.ktGrupa === g && tr !== bez; }); }
  /* 28.10 f: pole „Pracownik” (sekcja 11) — osoba z dostępem do tego samego kursu / pakietu jest na liście wyszarzona */
  var KP = kombo($('[data-kt-kombo="kt-p"]', oknoP), {
    imie: $('#kt-p-imie', oknoP), email: $('#kt-p-email', oknoP), stanowisko: $('#kt-p-stanowisko', oknoP),
    wylacz: function (os) { return maDostep(os.e, grupaCel(), wiersz) ? 'already has access to this course' : ''; },
    poZmianie: function (t) { if (t === 'nowa') stanowisko(false); }
  });
  function trybP(t) {
    $$('[data-kt-okno-tryb]', oknoP).forEach(function (el) { el.hidden = el.getAttribute('data-kt-okno-tryb').split(' ').indexOf(t) === -1; });
    var zab = t === 'zablokowany';
    $$('[data-kt-zmien-przypisanie], [data-kt-usun-przypisanie]', oknoP).forEach(function (b) {
      if (zab) { b.setAttribute('aria-disabled', 'true'); b.setAttribute('aria-describedby', oknoP.getAttribute('data-kt-blok-id')); }
      else { b.removeAttribute('aria-disabled'); b.removeAttribute('aria-describedby'); }
    });
  }
  function wolneW(g) { return $$('tr[data-kt-grupa="' + g + '"][data-kt-miejsce="wolne"]').length; }
  function ustawDostep(tr, mozeZmienic) {
    var wyb = $('[data-kt-dostep-wybor]', oknoP), ro = $('[data-kt-dostep-ro]', oknoP);
    wyb.hidden = !!tr; ro.hidden = !tr;
    /* „Zmień” tylko gdy jest inny dostęp z wolnym miejscem */
    var inne = tr ? $$('input[name="kt-dostep"]', oknoP).filter(function (r) { return r.value !== tr.dataset.ktGrupa && wolneW(r.value) > 0; }).length : 0;
    $('[data-kt-dostep-zmien]', oknoP).hidden = !(tr && mozeZmienic && inne);
    $$('input[name="kt-dostep"]', oknoP).forEach(function (r) { r.disabled = !!tr; r.checked = false; });
    if (tr) $('[data-kt-dostep-ro-t]', oknoP).textContent = tr.dataset.ktKurs + ' · ' + tr.dataset.ktZam;
    $$('[data-kt-wolne]', oknoP).forEach(function (s) {
      var g = s.getAttribute('data-kt-wolne'), n = $$('tr[data-kt-grupa="' + g + '"][data-kt-miejsce="wolne"]').length;
      var all = $$('tr[data-kt-grupa="' + g + '"]').length;   /* 20.10 (2010d): kwadraty ■ zajęte / □ wolne; 2010f: obok widoczny tekst „Wolne: 1 z 2” */
      s.textContent = n ? 'Free: ' + n + ' of ' + all : 'No free seats';   /* konto_hf.tekst_wolnych — jak pasek miejsc w Zespole */
      var kw = $('[data-kt-wolne-kw="' + g + '"]', oknoP);
      if (kw) kw.innerHTML = new Array(all - n + 1).join('<i class="is-wykorzystane">' + IK_OS + '</i>') + new Array(n + 1).join('<i class="is-wolne">' + IK_OS + '</i>');
      var r = document.getElementById('kt-dostep-' + g); if (r && !tr) r.disabled = n === 0;
    });
  }
  /* „Dodaj stanowisko” — pole opcjonalne schowane do kliknięcia */
  function stanowisko(pokaz) {
    var blok = $('[data-kt-stanowisko-blok]', oknoP), b = $('[data-kt-stanowisko-dodaj]', oknoP);
    rozwin(blok, pokaz); rozwin(b, !pokaz); b.setAttribute('aria-expanded', pokaz ? 'true' : 'false');   /* 28.10 g: przycisk zwija się, pole rozwija — wysokość bez skoku */
  }
  $('[data-kt-stanowisko-dodaj]', oknoP).addEventListener('click', function () {
    var pol = $('#kt-p-stanowisko'); stanowisko(true); pol.focus({ preventScroll: true });
    poRozwinieciu(function () { if (document.activeElement === pol) pol.scrollIntoView({ block: 'nearest' }); });
  });
  /* „Zmień” dostęp: bez kontekstu wiersza — wybór zamówienia (kafle), pierwsze wolne miejsce wybranego */
  $('[data-kt-dostep-zmien]', oknoP).addEventListener('click', function () {
    var g = wiersz && wiersz.dataset.ktGrupa; wiersz = null; ustawDostep(null, false);
    var r = g && document.getElementById('kt-dostep-' + g); if (r) { r.checked = true; r.focus(); }
  });
  function otworzPrzypisz(tr, opener) {
    wiersz = tr || null;
    formP.reset();
    wyczysc(formP);
    if (KP) KP.reset();
    stanowisko(false);
    var st = tr ? tr.dataset.ktMiejsce : 'wolne';
    if (st === 'wolne') { trybP('pusty'); ustawDostep(tr, true); }
    else {
      trybP(st);
      ['imie', 'email', 'stanowisko', 'zaproszenie', 'start'].forEach(function (k) {
        var el = $('[data-kt-p="' + k + '"]', oknoP); if (el) el.textContent = tr.dataset['kt' + k[0].toUpperCase() + k.slice(1)] || '–';
      });
      $('[data-kt-p="kurs"]', oknoP).textContent = tr.dataset.ktKurs + ' · ' + tr.dataset.ktZam;
    }
    window.HfOkno.otworz('okno-przypisz', opener);
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-kt-przypisz]');
    if (!b) return;
    otworzPrzypisz(document.getElementById(b.getAttribute('data-kt-przypisz')), b);
  });
  $('[data-kt-zmien-przypisanie]', oknoP).addEventListener('click', function (e) {
    if (this.getAttribute('aria-disabled') === 'true') { e.preventDefault(); return; }
    trybP('pusty'); ustawDostep(wiersz, false);
    if (KP) KP.edycja({ i: wiersz.dataset.ktImie, e: wiersz.dataset.ktEmail, s: wiersz.dataset.ktStanowisko || '' });   /* 28.10 f: chip osoby + pola do poprawy */
    else { $('#kt-p-imie').value = wiersz.dataset.ktImie; $('#kt-p-email').value = wiersz.dataset.ktEmail; $('#kt-p-stanowisko').value = wiersz.dataset.ktStanowisko || ''; }
    stanowisko(!!wiersz.dataset.ktStanowisko);
    $('#kt-p-imie').focus();
  });
  $('[data-kt-usun-przypisanie]', oknoP).addEventListener('click', function (e) {
    if (this.getAttribute('aria-disabled') === 'true') { e.preventDefault(); return; }
    var tr = wiersz;
    window.HfOkno.zamknij('okno-przypisz');
    usunPrzypisanie(tr);
  });

  function komorki(tr) { return $$(':scope > th, :scope > td', tr); }
  function renderWolne(tr) {
    var c = komorki(tr), wid = tr.id;
    c[0].innerHTML = '<span class="kt-osoba kt-osoba--wolne">[unassigned seat]</span><span class="kt-pod">free seat from your order</span>';
    if (c[3].textContent.trim() !== 'Not activated') tr.dataset.ktDost = c[3].innerHTML;
    c[3].innerHTML = 'Not activated';   /* MK19 */
    c[1].innerHTML = '<span class="hf-pusta"><span aria-hidden="true">–</span><span class="visually-hidden">no e-mail – seat unassigned</span></span>';   /* hf.pusta (PLAN V-04) */
    c[2].innerHTML = '<span class="kt-postep-brak">Not started</span>';
    c[4].innerHTML = '<button type="button" class="kt-tbtn" data-kt-przypisz="' + wid + '" aria-haspopup="dialog">' + ikona('user-plus')
      + '<span>Assign to employee</span><span class="visually-hidden">: ' + esc(tr.dataset.ktKurs) + (tr.dataset.ktNr ? ', ' + esc(tr.dataset.ktNr) : '') + '</span></button>';
    tr.dataset.ktMiejsce = 'wolne';
    ['ktImie', 'ktEmail', 'ktStanowisko', 'ktZaproszenie', 'ktStart'].forEach(function (k) { delete tr.dataset[k]; });
  }
  function renderPrzypisany(tr, d) {
    var c = komorki(tr), wid = tr.id;
    c[0].innerHTML = '<span class="kt-osoba">' + esc(d.imie) + '</span>' + (d.stanowisko ? '<span class="kt-osoba__st">' + esc(d.stanowisko) + '</span>' : '')
      + '<span class="kt-email-pod">' + esc(d.email) + '</span>';
    c[1].innerHTML = '<span>' + esc(d.email) + '</span>';
    if (tr.dataset.ktDost) c[3].innerHTML = tr.dataset.ktDost;   /* MK19: data dostępu dopiero od przypisania */
    c[2].innerHTML = '<span class="kt-postep-brak">Not started</span><span class="kt-pod">invitation sent ' + esc(d.zaproszenie) + '</span>';
    c[4].innerHTML = '<button type="button" class="kt-tbtn" data-kt-przypisz="' + wid + '" aria-haspopup="dialog" aria-describedby="' + wid + '-warunek">' + ikona('edit-pencil')
      + '<span>Change person</span><span class="visually-hidden">: ' + esc(d.imie) + '</span></button>'
      + '<span class="kt-pod kt-pod--warunek" id="' + wid + '-warunek">until they start the course</span>';   /* 27.10 d (A7.2-a): warunek zmiany pod przyciskiem — jak w konto_hf.warunek_zmiany */
    tr.dataset.ktMiejsce = 'przypisany'; tr.dataset.ktImie = d.imie; tr.dataset.ktEmail = d.email; tr.dataset.ktStanowisko = d.stanowisko || ''; tr.dataset.ktZaproszenie = d.zaproszenie;
  }
  function pasekMiejsc(g) {
    var w = $$('tr[data-kt-grupa="' + g + '"]'), wyk = 0, prz = 0, wol = 0;
    w.forEach(function (tr) { var s = tr.dataset.ktMiejsce; if (s === 'zablokowany') wyk++; else if (s === 'przypisany') prz++; else wol++; });
    var p = $('[data-kt-pasek-miejsc="' + g + '"]');
    $('.kt-miejsca__kw', p).innerHTML = new Array(wyk + 1).join('<i class="is-wykorzystane">' + IK_OS + '</i>') + new Array(prz + 1).join('<i class="is-przypisane">' + IK_OS + '</i>') + new Array(wol + 1).join('<i class="is-wolne">' + IK_OS + '</i>');
    $('[data-kt-miejsca-t]', p).textContent = 'Free: ' + wol + ' of ' + w.length;   /* 20.10 (2010d): jedno krótkie sformułowanie */
  }
  formP.addEventListener('submit', function (e) {
    e.preventDefault();
    if (window.FormValidation) FormValidation.unlockForm(formP);
    var tr = wiersz;
    if (!tr) {   // bez kontekstu wiersza: pierwsze wolne miejsce z wybranego zamówienia
      var g = (formP.elements['kt-dostep'] && formP.elements['kt-dostep'].value) || '';
      tr = $('tr[data-kt-grupa="' + g + '"][data-kt-miejsce="wolne"]');
      if (!tr) return;
    }
    var d = { imie: $('#kt-p-imie').value.trim(), email: $('#kt-p-email').value.trim(), stanowisko: $('#kt-p-stanowisko').value.trim(), zaproszenie: DZIS };
    if (KP && KP.tryb() === 'osoba' && maDostep(d.email, tr.dataset.ktGrupa, wiersz)) {   /* osoba wybrana przed zmianą dostępu (kafle) — ten kurs już ma */
      KP.szukaj(false); KP.input.value = d.imie;
      if (window.FormValidation) FormValidation.showServerErrors(formP, [{ name: 'kt-p-osoba', detail: d.imie + ' already has access to this course – choose another person or another seat' }]);
      return;
    }
    if (KP) KP.zapamietaj();
    renderPrzypisany(tr, d);
    pasekMiejsc(tr.dataset.ktGrupa);
    window.HfOkno.zamknij('okno-przypisz');
    tr.classList.remove('is-nowy'); void tr.offsetWidth; tr.classList.add('is-nowy');
    $('[tabindex="-1"]', tr).focus();
    anons('Invitation sent to: ' + d.imie + ' (' + d.email + ').');
  });

  var CZAS = 7000;
  function usunPrzypisanie(tr) {
    var g = tr.dataset.ktGrupa, blok = $('[data-kt-grupa-blok="' + g + '"]'), cof = $('[data-kt-cofnij]', blok);
    var btn = $('[data-kt-cofnij-btn]', cof), pasekCz = $('[data-kt-cofnij-czas]', cof);
    if (cof._czas) koniec(cof, true);
    var kopia = { html: tr.innerHTML, dane: Object.assign({}, tr.dataset) };
    var imie = tr.dataset.ktImie;
    renderWolne(tr); pasekMiejsc(g);
    $('.kt-cofnij__t', cof).innerHTML = 'Assignment removed: <b>' + esc(imie) + '</b>. You can undo this for 7 seconds.';
    cof.hidden = false;
    var cz = cof._czas = { zostalo: CZAS, ost: performance.now(), pauza: false, auto: true, tr: tr, kopia: kopia, imie: imie };
    pasekCz.style.transform = 'scaleX(1)';
    btn.focus({ preventScroll: false });
    cz.auto = false;
    function tik(t) {
      if (cof._czas !== cz) return;
      if (!(cz.pauza || document.hidden)) cz.zostalo -= t - cz.ost;
      cz.ost = t;
      pasekCz.style.transform = 'scaleX(' + Math.max(0, cz.zostalo / CZAS) + ')';
      if (cz.zostalo <= 0) return koniec(cof, false);
      cz.raf = requestAnimationFrame(tik);
    }
    cz.raf = requestAnimationFrame(tik);
  }
  function koniec(cof, cicho) {
    var cz = cof._czas; if (!cz) return;
    cancelAnimationFrame(cz.raf); cof._czas = null;
    var mialFokus = cof.contains(document.activeElement);
    cof.hidden = true;
    if (!cicho) anons('Assignment removed. We sent an e-mail to: ' + cz.imie + '.');
    if (mialFokus) { var b = $('[data-kt-przypisz]', cz.tr); if (b) b.focus(); }
  }
  $$('[data-kt-cofnij]').forEach(function (cof) {
    var btn = $('[data-kt-cofnij-btn]', cof);
    btn.addEventListener('pointerenter', function () { if (cof._czas) cof._czas.pauza = true; });
    btn.addEventListener('pointerleave', function () { if (cof._czas && !cof.contains(document.activeElement)) cof._czas.pauza = false; });
    cof.addEventListener('focusin', function () { if (cof._czas && !cof._czas.auto) cof._czas.pauza = true; });
    cof.addEventListener('focusout', function (e) { if (cof._czas && !cof.contains(e.relatedTarget) && !btn.matches(':hover')) cof._czas.pauza = false; });
    btn.addEventListener('click', function () {
      var cz = cof._czas; if (!cz) return;
      cancelAnimationFrame(cz.raf); cof._czas = null; cof.hidden = true;
      cz.tr.innerHTML = cz.kopia.html;
      Object.keys(cz.kopia.dane).forEach(function (k) { cz.tr.dataset[k] = cz.kopia.dane[k]; });
      pasekMiejsc(cz.tr.dataset.ktGrupa);
      var b = $('[data-kt-przypisz]', cz.tr); if (b) b.focus();
      anons('Assignment restored: ' + cz.imie + '.');
    });
  });

  /* „Pobierz dokumenty (3)”: Esc zamyka menu, klik poza zamyka */
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    $$('.kt-menu[open]').forEach(function (m) { m.open = false; $('summary', m).focus(); });
  });
  document.addEventListener('click', function (e) { $$('.kt-menu[open]').forEach(function (m) { if (!m.contains(e.target)) m.open = false; }); });

  /* ── 8. K11: dane do faktury organizacji — pola, etykiety, komunikaty i atrapa VIES jak w kroku 2 kasy (ck-zamowienie.js) ── */
  var W = window.WalidatoryPL;
  var UE = {};
  'AT BE BG HR CY CZ DK EE FI FR GR ES NL IE LT LU LV MT DE PL PT RO SK SI SE HU IT'.split(' ').forEach(function (k) { UE[k] = true; });
  function odmJS(n, f) { var j = n % 10, d = n % 100; return n + ' ' + (n === 1 ? f[0] : j >= 2 && j <= 4 && (d < 12 || d > 14) ? f[1] : f[2]); }
  var oknoF = document.getElementById('okno-faktura'), formF = oknoF && $('[data-kt-fv-form]', oknoF), panF = $('[data-kt-fv-dane]');
  var fv = panF ? JSON.parse(panF.getAttribute('data-kt-fv-dane')) : null;
  /* warianty z przykładów kasy: DE — nazwa z atrapy VIES i adres Frankfurt (?nabywca=osoba-de), US — Dallas, Texas (?nabywca=osoba-us) */
  var FV_PRZYKLADY = {
    ue: { firma: 'Muster Aviation Services GmbH', kraj: 'DE', vat: 'DE123456789', ulica: 'Flughafenstraße 7', kod: '60549', miasto: 'Frankfurt am Main', stan: '', vies: 'ok' },
    'spoza-ue': { firma: 'Example Aviation Company', kraj: 'US', vat: '', ulica: '1200 Airport Rd', kod: '75261', miasto: 'Dallas', stan: 'Texas' }
  };
  var NAZWY_VIES = { DE: 'Muster Aviation Services GmbH', FR: 'Exemple Aéro Maintenance SAS', NL: 'Voorbeeld Aircraft Leasing B.V.', IE: 'Sample Aviation Leasing Ltd' };
  var FV_STAN = ({ wypelnione: 1, puste: 1, ue: 1, 'spoza-ue': 1 })[Q.get('faktura')] ? Q.get('faktura') : 'wypelnione';
  var nF = { kraj: '', vies: '' };   // vies: '' | sprawdzanie | ok | nieprawidlowy | awaria (jak n.vies w kasie)
  var fKraj = formF && $('#kraj', formF), fVat = formF && $('#vat', formF);
  function krajNazwa2(k) { var o = fKraj && fKraj.querySelector('option[value="' + k + '"]'); return o ? o.textContent : k; }
  function fvVatEt(k) { return k === 'PL' ? 'VAT number' : UE[k] ? 'EU VAT number' : 'Company tax number'; }   /* = konto_hf.fv_vat_et */
  function fvFirma(n) { return String(n).replace(/\bSp\. z o\.o\./g, 'Sp.\u00a0z\u00a0o.o.').replace(/\bSp\. (?=[a-zA-Z]\.)/g, 'Sp.\u00a0'); }   /* = konto_hf.fv_firma */
  function fvVatInfo(k, vies) {   /* = konto_hf.fv_vat_info: sama plakietka „VAT 23%” albo „Bez VAT” (23.10) (+ VIES niedostępny przy zapisie) */
    if (k === 'PL') return 'VAT 23%';
    if (UE[k] && vies === 'awaria') return 'VAT 23% ' + luka('to be verified in VIES – rule to be confirmed by accounting');
    return 'No VAT';
  }
  function renderFv(d) {
    $('[data-kt-fv="firma"]').textContent = fvFirma(d.firma);
    $('[data-kt-fv-et]').textContent = fvVatEt(d.kraj);
    var v = $('[data-kt-fv="vat"]');
    if (d.vat) v.textContent = d.vat;
    else v.innerHTML = '<span class="hf-pusta"><span aria-hidden="true">–</span><span class="visually-hidden">not provided</span></span>';   /* hf.pusta */
    $('[data-kt-fv="adres"]').innerHTML = esc(d.ulica) + '<br>' + esc(d.kod + ' ' + d.miasto) + (d.stan ? ', ' + esc(d.stan) : '') + '<br>' + esc(krajNazwa2(d.kraj));
    $('[data-kt-fv="vat-info"]').innerHTML = fvVatInfo(d.kraj, d.vies);
  }
  function fvStan(s) { $$('[data-kt-fv-stan]').forEach(function (el) { el.hidden = el.getAttribute('data-kt-fv-stan') !== s; }); }
  if (panF) {
    if (FV_PRZYKLADY[FV_STAN]) { fv = FV_PRZYKLADY[FV_STAN]; renderFv(fv); }
    if (FV_STAN === 'puste') { fv = null; fvStan('puste'); }
  }
  if (formF) {
    /* reguła „vat” (kopia z kasy): format według kraju (W.vatProblem z ck-walidatory.js) + wynik VIES */
    W.RULES.vat = function (v) { if (W.vatProblem(v, nF.kraj)) return false; return nF.vies !== 'nieprawidlowy'; };
    W.EXPLAIN.vat = function (v) {
      return W.vatProblem(v, nF.kraj) || (nF.vies === 'nieprawidlowy' ? 'The number failed VIES verification – check the number and country' : null);
    };
    var slotF = document.createElement('p');   /* slot stanu pola numeru nad polem (komunikat błędu ma pierwszeństwo) — jak #vat-stan w kasie */
    slotF.className = 'ck-stan-pola'; slotF.id = 'vat-stan'; slotF.setAttribute('role', 'status'); slotF.hidden = true;
    $('#vat-error', formF).before(slotF);
    fVat.setAttribute('aria-describedby', 'vat-hint vat-stan');
    var stanPolaF = function (ikonaN, tekst, dod, kl) {
      if (!tekst) { slotF.hidden = true; slotF.innerHTML = ''; return; }
      slotF.className = 'ck-stan-pola' + (kl ? ' ' + kl : '');
      var ikH = ikonaN === 'spinner' ? (document.getElementById('ck-ik-spinner') || {}).innerHTML.replace('hf-ik', 'hf-ik ck-spin')
        : (document.getElementById('ck-ik-' + ikonaN) || document.getElementById('kt-ik-' + ikonaN) || { innerHTML: '' }).innerHTML;
      slotF.innerHTML = ikH + '<span>' + tekst + (dod ? '<span class="ck-stan-pola__dod">' + dod + '</span>' : '') + '</span>';
      slotF.hidden = fVat.closest('.field').classList.contains('field--error');
    };
    new MutationObserver(function () { if (slotF.innerHTML) slotF.hidden = fVat.closest('.field').classList.contains('field--error'); })
      .observe(fVat.closest('.field'), { attributes: true, attributeFilter: ['class'] });
    var wypelnFirma = function (nazwa) {   /* nazwa z rejestru / VIES — bez nadpisywania nazwy wpisanej ręcznie */
      var fi = $('#firma', formF);
      if (fi.value.trim() && fi.dataset.auto !== '1' && fi.value.trim() !== nazwa) return false;
      fi.value = nazwa; fi.dataset.auto = '1'; fi.dispatchEvent(new Event('input', { bubbles: true }));
      return true;
    };
    $('#firma', formF).addEventListener('input', function (e) { if (e.isTrusted) this.dataset.auto = ''; });
    var viesT, viesWym = Q.get('vies');
    var sprawdzVatF = function (opoznienie) {
      var v = fVat.value.trim();
      clearTimeout(viesT);
      nF.vies = '';
      if (!nF.kraj) { stanPolaF(); return; }
      if (!UE[nF.kraj]) { stanPolaF('info-circle', 'Non-EU company – the number is not required, invoices without VAT'); return; }
      if (!v || W.vatProblem(v, nF.kraj)) { stanPolaF(); return; }   // błąd formatu pokazuje walidacja
      var norm = W.normalizeVat(v, nF.kraj), bezSep = v.toUpperCase().replace(/[\s.‐-―\-\/]/g, '');
      var zapis = norm.zapis === bezSep || (nF.kraj === 'PL' && norm.zapis === bezSep.replace(/^PL/, '')) ? '' : 'We will save it as ' + norm.zapis + '.';
      if (nF.kraj === 'PL') {
        var nPL = 'Sample Aviation Company Sp. z o.o.', wPL = wypelnFirma(nPL);
        stanPolaF('check-circle', wPL ? 'VAT number found in the register – we filled in the company name below' : 'In the register: ' + nPL, zapis, 'is-ok');
        return;
      }
      nF.vies = 'sprawdzanie';
      stanPolaF('spinner', 'Checking the number in VIES…', zapis);
      if (viesWym === 'sprawdzanie') return;
      viesT = setTimeout(function () {
        var wynik = viesWym === 'blad' ? 'nieprawidlowy' : viesWym === 'awaria' ? 'awaria' : viesWym === 'ok' ? 'ok'
          : /000/.test(norm.cyfry) ? 'nieprawidlowy' : /999/.test(norm.cyfry) ? 'awaria' : 'ok';   /* atrapa jak w kasie: „000” = nieważny, „999” = rejestr niedostępny */
        nF.vies = wynik;
        if (wynik === 'ok') {
          var nUE = NAZWY_VIES[nF.kraj] || 'Example Aviation Company', wUE = wypelnFirma(nUE);
          stanPolaF('check-circle', wUE ? 'Number verified in VIES – we filled in the company name below' : 'Number verified in VIES: ' + nUE, zapis, 'is-ok');
        } else if (wynik === 'awaria') {
          stanPolaF('info-circle', 'We could not check the number in VIES right now. We will save the details and check the number again '
            + luka('when – to be confirmed by accounting') + '. <button type="button" data-vies-ponow>Check again</button>');
        } else stanPolaF();
        if (formF._fv) formF._fv.revalidate(fVat);
      }, opoznienie == null ? 900 : opoznienie);
    };
    formF.addEventListener('click', function (e) { if (e.target.closest('[data-vies-ponow]')) { viesWym = null; sprawdzVatF(); } });
    fVat.addEventListener('change', function () { sprawdzVatF(); });
    fVat.addEventListener('input', function () {
      if (nF.vies) { nF.vies = ''; stanPolaF(); }
      var dl = nF.kraj && W.VAT[nF.kraj] ? W.normalizeVat(fVat.value, nF.kraj) : null;   // komplet znaków → sprawdzenie od razu
      if (dl && !dl.nieznany && !W.vatProblem(fVat.value, nF.kraj) && nF.kraj !== 'PL' && document.activeElement === fVat) {
        clearTimeout(viesT); viesT = setTimeout(function () { sprawdzVatF(0); }, 400);
      }
    });
    /* kraj → etykieta i wymagalność numeru, przykład formatu, placeholder kodu, stan (US / CA) — 1:1 z ustawKraj() w kasie */
    var ustawKrajF = function (bezSprawdzenia) {
      nF.kraj = fKraj.value;
      var ue = !!UE[nF.kraj], pl = nF.kraj === 'PL', def = W.VAT[nF.kraj];
      $('[data-vat-et]', formF).innerHTML = !nF.kraj ? 'EU VAT number (if applicable)' : pl ? 'VAT number' : ue ? 'EU VAT number' : 'Company tax number <span class="ck-opcj">(optional)</span>';
      var vh = $('[data-vat-hint]', formF), vhT = !nF.kraj ? 'We verify EU VAT numbers through VIES where applicable.' : ue && !pl ? 'Example: ' + def[3] : '';
      vh.textContent = vhT; vh.parentElement.hidden = !vhT;
      fVat.required = ue;
      fVat.inputMode = pl ? 'numeric' : 'text';
      fVat.setAttribute('data-error-required', pl ? 'Enter the company’s VAT number (NIP) – 10 digits, e.g. 5260250995' : 'Enter the company’s EU VAT number, e.g. ' + (def ? def[3] : 'DE123456789'));
      var kod = $('#kod-pocztowy', formF);
      kod.inputMode = pl || /^(DE|FR|IT|ES|US|FI|HR|EE|LT)$/.test(nF.kraj) ? 'numeric' : 'text';
      kod.placeholder = { PL: '00-000', DE: '00000', FR: '00000', IT: '00000', ES: '00000', US: '00000', AT: '0000', BE: '0000', CZ: '000 00', SK: '000 00',
        NL: '0000 AA', GB: 'SW1A 1AA', IE: 'D02 X285', PT: '0000-000', SE: '000 00', CH: '0000' }[nF.kraj] || (nF.kraj ? '' : '00-000');
      var us = $('[data-kt-fv-stan-us]', formF), jest = nF.kraj === 'US' || nF.kraj === 'CA';
      us.hidden = !jest; $('#stan', formF).disabled = !jest;
      if (fVat.value.trim() && formF._fv) formF._fv.revalidate(fVat);
      if (!bezSprawdzenia) sprawdzVatF(0);
    };
    fKraj.addEventListener('change', function () { ustawKrajF(); });
    var ustawSelect = function (sel, v) { sel.value = v; if (sel._ckSync) sel._ckSync(); };
    var trybF = function (t) {
      $('[data-kt-fv-tryb="formularz"]', oknoF).hidden = t !== 'formularz';
      $('[data-kt-fv-ok]', oknoF).hidden = t !== 'ok';
    };
    var otworzFv = function (opener) {
      formF.reset();
      wyczysc(formF);
      $('#firma', formF).dataset.auto = '';
      var d = fv || { kraj: '', vat: '', firma: '', ulica: '', kod: '', miasto: '', stan: '' };
      ustawSelect(fKraj, d.kraj);
      ['vat', 'firma', 'ulica', 'miasto'].forEach(function (k) { $('#' + k, formF).value = d[k] || ''; });
      $('#kod-pocztowy', formF).value = d.kod || '';
      ustawKrajF(true);
      ustawSelect($('#stan', formF), d.stan || '');
      nF.vies = fv && UE[d.kraj] && d.kraj !== 'PL' && d.vat ? (d.vies || 'ok') : '';
      stanPolaF(nF.vies === 'ok' ? 'check-circle' : '', nF.vies === 'ok' ? 'Number verified in VIES' : '', '', 'is-ok');
      $('.hf-okno__t', oknoF).textContent = fv ? 'Edit invoice details' : 'Add invoice details';
      trybF('formularz');
      window.HfOkno.otworz('okno-faktura', opener);
    };
    document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-kt-fv-okno]'); if (b) otworzFv(b); });
    formF.addEventListener('submit', function (e) {
      e.preventDefault();
      if (window.FormValidation) FormValidation.unlockForm(formF);
      if (nF.vies === 'sprawdzanie') { setTimeout(function () { formF.requestSubmit(); }, 900); return; }   // jak w kasie: czekamy na VIES
      var v = fVat.value.trim(), norm = v && W.normalizeVat(v, nF.kraj);
      fv = { firma: $('#firma', formF).value.trim(), kraj: nF.kraj, vat: norm && !norm.nieznany ? norm.zapis : v, ulica: $('#ulica', formF).value.trim(),
        kod: $('#kod-pocztowy', formF).value.trim(), miasto: $('#miasto', formF).value.trim(), stan: $('#stan', formF).disabled ? '' : $('#stan', formF).value, vies: nF.vies };
      renderFv(fv);
      fvStan('wypelnione');
      trybF('ok');
      $('[data-kt-fv-ok-t]', oknoF).focus();
    });
  }

  /* ── 9. K11: dokumenty zespołu do audytu — filtr i stan na wybrany dzień, „Pobierz dokumenty (N)” ── */
  var formAu = $('[data-kt-audyt-form]');
  var AUDYT = ({ pelny: 1, pusty: 1, blad: 1, pobrane: 1 })[Q.get('audyt')] ? Q.get('audyt') : '';
  if (formAu) {
    var aDzien = $('#kt-a-dzien'), aSzukaj = $('#kt-a-szukaj'), aKurs = $('#kt-a-kurs'), aStan = $('#kt-a-stan');
    var aWiersze = $$('#kt-tab-audyt tbody tr'), aTab = $('[data-kt-audyt-tab]'), aBrak = $('[data-kt-audyt-brak]'), aOk = $('[data-kt-audyt-ok]');
    var aBtn = $('[data-kt-audyt-pobierz]'), aBtnT = $('[data-fv-label]', aBtn), aN = $('[data-kt-audyt-n]');
    var A_DZIS = aDzien.value, aMin = aDzien.getAttribute('data-min'), aMax = aDzien.getAttribute('data-max');
    var A_PRZYKLAD = (/e\.g\. (\S+)$/.exec(aDzien.getAttribute('data-error-required')) || [, A_DZIS])[1];   // ten sam przykład co komunikat pustego pola
    var norm = function (t) { return t.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l').toLowerCase(); };
    aWiersze.forEach(function (tr) { tr._szukaj = norm(tr.cells[0].textContent + ' ' + tr.cells[1].textContent); });
    var problemDnia = function (v) {   // komunikat albo '' — format jak data urodzenia (czescDaty), zakres z data-min / data-max
      var c = czescDaty(v);
      if (!c) return 'Enter the date in the format dd.mm.yyyy, e.g. ' + A_PRZYKLAD;
      if (c.m < 1 || c.m > 12) return 'The month is a number from 1 to 12';
      if (c.d < 1 || c.d > 31) return 'The day is a number from 1 to 31';
      var dni = new Date(Date.UTC(c.r, c.m, 0)).getUTCDate();
      if (c.d > dni) return MIES_M[c.m - 1].charAt(0).toUpperCase() + MIES_M[c.m - 1].slice(1) + ' ' + c.r + ' has ' + dni + ' days – check the day';
      var iso = c.r + '-' + p2(c.m) + '-' + p2(c.d);
      if (iso < aMin || iso > aMax) return 'Choose a date from ' + isoNaPole(aMin) + ' to ' + isoNaPole(aMax);
      return '';
    };
    W.RULES['data-audyt'] = function (v) { return !problemDnia(v); };
    W.EXPLAIN['data-audyt'] = function (v) { return problemDnia(v) || null; };
    var naIso = function (v) { var c = czescDaty(v); return c ? c.r + '-' + p2(c.m) + '-' + p2(c.d) : ''; };
    var refIso = naIso(A_DZIS);
    var STAN_HTML = {
      wazny: '<span class="kt-status kt-status--ok">' + ikona('check-circle') + '<span>Valid</span></span>',
      odnowienie: '<span class="kt-status kt-status--uwaga">' + ikona('clock') + '<span>Refresher due</span></span>',
      wygasl: '<span class="kt-status kt-status--blad">' + ikona('warning-circle') + '<span>Expired</span></span>'
    };
    var stanNaDzien = function (doIso, ref) {   // = konto_hf: wygasł po dniu ważności, „do odnowienia” w oknie 3 miesięcy przed końcem
      if (doIso < ref) return 'wygasl';
      var p = doIso.split('-'), r = +p[0], m = +p[1] - 4;
      if (m < 0) { m += 12; r--; }
      return (r + '-' + p2(m + 1) + '-' + p[2]) <= ref ? 'odnowienie' : 'wazny';
    };
    var nWidocznych = 0;
    var filtruj = function (zostawOk) {
      if (aDzien.value.trim() && !problemDnia(aDzien.value)) refIso = naIso(aDzien.value);
      var q = norm(aSzukaj.value.trim()), k = aKurs.value, s = aStan.value, n = 0, osoby = {};
      aWiersze.forEach(function (tr) {
        var st = stanNaDzien(tr.dataset.ktADo, refIso);
        if (tr.dataset.ktAStanW !== st) { tr.dataset.ktAStanW = st; $('[data-kt-a-stan]', tr).innerHTML = STAN_HTML[st]; }
        var pasuje = (!q || tr._szukaj.indexOf(q) !== -1) && (k === 'wszystkie' || tr.dataset.ktAKurs === k) && (s === 'wszystkie' || st === s);
        tr.hidden = !pasuje;
        if (pasuje) { n++; osoby[tr.dataset.ktAOsoba] = 1; }
      });
      nWidocznych = n;
      aN.textContent = odmJS(n, ['certificate', 'certificates', 'certificates']) + ' · ' + odmJS(Object.keys(osoby).length, ['person', 'people', 'people']);   // 26.10: bez „stan na” (dzień jest w polu filtra)
      aBtnT.textContent = 'Download certificates (' + n + ')';
      aBtn.hidden = !n; aTab.hidden = !n; aBrak.hidden = !!n;
      if (!zostawOk) aOk.hidden = true;
    };
    var filtrT = null;
    aSzukaj.addEventListener('input', function () { clearTimeout(filtrT); filtrT = setTimeout(filtruj, 150); });
    aDzien.addEventListener('input', function (e) {   // pisanie samych cyfr: kropki same po dniu i miesiącu (jak data urodzenia)
      if (!(e.inputType && e.inputType.indexOf('delete') === 0) && (/^\d{2}$/.test(aDzien.value) || /^\d{2}\.\d{2}$/.test(aDzien.value))) aDzien.value += '.';
      clearTimeout(filtrT); filtrT = setTimeout(filtruj, 150);
    });
    $$('[data-kt-a-filtr]', formAu).forEach(function (sel) { sel.addEventListener('change', function () { filtruj(); }); });
    /* Enter w polu szukania / dnia nie pobiera paczki — tylko filtruje (pobranie = przycisk) */
    formAu.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && (e.target === aSzukaj || e.target === aDzien)) { e.preventDefault(); if (formAu._fv) formAu._fv.revalidate(aDzien); filtruj(); }
    });
    $('[data-kt-audyt-wyczysc]').addEventListener('click', function () {
      aSzukaj.value = ''; ustawSelect2(aKurs, 'wszystkie'); ustawSelect2(aStan, 'wszystkie'); aDzien.value = A_DZIS;
      if (formAu._fv) formAu._fv.revalidate(aDzien);
      filtruj(); aSzukaj.focus();
    });
    function ustawSelect2(sel, v) { sel.value = v; if (sel._ckSync) sel._ckSync(); }
    if (window.HfKalendarz) {
      var dz = function (iso) { var p = iso.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); };
      HfKalendarz.podepnij(aDzien, $('[data-kt-a-kal]'), { min: dz(aMin), max: dz(aMax), etykieta: 'Choose the audit date', widokPusty: 'dzien',
        poWyborze: function () { if (formAu._fv) formAu._fv.revalidate(aDzien); filtruj(); } });
    }
    formAu.addEventListener('submit', function (e) {   // walidacja (capture) przepuszcza tylko poprawny dzień
      e.preventDefault();
      if (window.FormValidation) FormValidation.unlockForm(formAu);
      filtruj();
      if (!nWidocznych) return;
      $('[data-kt-audyt-ok-t]').textContent = 'Package ready: ' + odmJS(nWidocznych, ['certificate', 'certificates', 'certificates']) + ', status as of ' + isoNaPole(refIso)
        + ' – the ZIP file download has started.';
      aOk.hidden = false;
      toast('Prototype: the ZIP file with certificates downloads here.');
    });
    if (AUDYT === 'pusty') {
      var sekA = document.getElementById('dokumenty-zespolu');
      $$('[data-kt-pelny]', sekA).forEach(function (el) { el.hidden = true; });
      $$('[data-kt-pusty]', sekA).forEach(function (el) { el.hidden = false; });
    }
    filtruj();
  }

  /* ── 10. K11: administratorzy konta organizacji ── */
  var tabAdm = $('#kt-tab-admini tbody'), oknoAd = document.getElementById('okno-admin'), formAd = oknoAd && $('[data-kt-admin-form]', oknoAd);
  var oknoOd = document.getElementById('okno-odbierz'), celOdb = null;
  var okAdm = $('[data-kt-admini-ok]');
  function aktywni() { return $$('tr[data-kt-admin="aktywny"]', tabAdm); }
  function ochrona() {   // ostatni aktywny administrator: „Odbierz uprawnienia” aria-disabled + wyjaśnienie (zaproszenie się nie liczy, dopóki nie przyjęte)
    var a = aktywni(), jeden = a.length === 1;
    a.forEach(function (tr) {
      var b = $('[data-kt-admin-odbierz]', tr), sv = $('svg', b);
      if (jeden) { b.setAttribute('aria-disabled', 'true'); b.setAttribute('aria-describedby', 'kt-admini-ostatni'); b.classList.add('is-zablokowany'); }
      else { b.removeAttribute('aria-disabled'); b.removeAttribute('aria-describedby'); b.classList.remove('is-zablokowany'); }
      if (sv) sv.outerHTML = ikona(jeden ? 'lock' : 'xmark');
    });
    $('[data-kt-admini-ostatni]').hidden = !jeden;
    $('[data-kt-admini-jeden]').hidden = !(jeden && $$('tr', tabAdm).length === 1);
  }
  function okAdmin(t) { $('[data-kt-admini-ok-t]').textContent = t; okAdm.hidden = false; okAdm.focus(); }
  if (tabAdm && oknoOd) {
    var trybO = function (t) { $$('[data-kt-odb-tryb]', oknoOd).forEach(function (el) { el.hidden = el.getAttribute('data-kt-odb-tryb') !== t; }); };
    var otworzOdbierz = function (tr, opener) {
      celOdb = tr;
      var zab = tr.dataset.ktAdmin === 'aktywny' && aktywni().length === 1, ty = tr.hasAttribute('data-kt-admin-ty'), zapr = tr.dataset.ktAdmin === 'zaproszony';
      var im = '<b>' + esc(tr.dataset.ktAdminImie) + '</b> (' + esc(tr.dataset.ktAdminEmail) + ')';
      trybO(zab ? 'blokada' : 'pytanie');
      $('.hf-okno__t', oknoOd).textContent = zab ? 'Permissions cannot be revoked' : zapr ? 'Cancel the invitation?' : ty ? 'Give up administrator permissions?' : 'Revoke administrator permissions?';
      $('[data-kt-odb-t]', oknoOd).innerHTML = zapr ? 'The link in the invitation sent to: ' + im + ' will stop working.'
        : ty ? 'You will lose access to orders, invoices and the My Team view. Another administrator can restore it. Your courses and certificates of completion stay in your account.'
        : im + ' will lose access to orders, invoices and the My Team view. This person’s courses and certificates of completion stay in their account.';
      $('[data-kt-odb-tak] [data-fv-label]', oknoOd).textContent = zapr ? 'Cancel invitation' : ty ? 'Give up permissions' : 'Revoke permissions';
      oknoOd.setAttribute('aria-describedby', zab ? 'kt-odb-blok' : 'kt-odb-t');
      window.HfOkno.otworz('okno-odbierz', opener);
    };
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-kt-admin-odbierz]');
      if (b) otworzOdbierz(document.getElementById(b.getAttribute('data-kt-admin-odbierz')), b);
    });
    $('[data-kt-odb-tak]', oknoOd).addEventListener('click', function () {
      var tr = celOdb; if (!tr) return;
      var imie = tr.dataset.ktAdminImie, zapr = tr.dataset.ktAdmin === 'zaproszony', ty = tr.hasAttribute('data-kt-admin-ty');
      window.HfOkno.zamknij('okno-odbierz');
      tr.remove(); celOdb = null;
      ochrona();
      okAdmin(zapr ? 'Invitation cancelled: ' + imie + '.' : ty ? 'Administrator permissions given up. Prototype: when implemented, the account switches to the employee view.'
        : 'Administrator permissions revoked: ' + imie + '.');
    });
    $('[data-kt-odb-dodaj]', oknoOd).addEventListener('click', function () {
      var op = window.HfOkno && celOdb && $('[data-kt-admin-odbierz]', celOdb);
      window.HfOkno.zamknij('okno-odbierz');
      otworzAdmin(op || $('[data-kt-admin-dodaj]'));
    });
  }
  function duplikat(v) {
    var t = $$('tr[data-kt-admin]', tabAdm).filter(function (tr) { return tr.dataset.ktAdminEmail.toLowerCase() === v.trim().toLowerCase(); })[0];
    return t ? t.dataset.ktAdmin : '';
  }
  /* 28.10 f: to samo pole „Pracownik” (sekcja 11) — administrator z zespołu jednym wyborem; obecni administratorzy / zaproszeni wyszarzeni */
  var KA = formAd ? kombo($('[data-kt-kombo="kt-adm"]', oknoAd), {
    imie: $('#kt-adm-imie', oknoAd), email: $('#kt-adm-email', oknoAd),
    wylacz: function (os) { var d = duplikat(os.e); return d === 'aktywny' ? 'already has administrator permissions' : d ? 'invitation waiting for acceptance' : ''; }
  }) : null;
  function otworzAdmin(opener) {
    formAd.reset(); wyczysc(formAd);
    if (KA) KA.reset();
    $('[data-kt-admin-tryb="formularz"]', oknoAd).hidden = false; $('[data-kt-admin-ok]', oknoAd).hidden = true;
    window.HfOkno.otworz('okno-admin', opener);
  }
  if (formAd) {
    W.RULES['admin-email'] = function (v) { return W.isValidEmail(v.trim()) && !duplikat(v) && !(KA && KA.dup()); };
    W.EXPLAIN['admin-email'] = function (v) {
      var p = W.EXPLAIN.email(v.trim()); if (p) return p;
      var d = duplikat(v);
      return d === 'aktywny' ? 'This address already has administrator permissions for this account' : d ? 'We have already sent an invitation to this address – waiting for acceptance'
        : KA && KA.dup() ? 'This person is already in your team – choose them from the list' : null;   /* 28.10 f: akcja „Wybierz z listy: …” pod polem */
    };
    $('[data-kt-admin-dodaj]').addEventListener('click', function () { otworzAdmin(this); });
    var nNowy = 0;
    formAd.addEventListener('submit', function (e) {
      e.preventDefault();
      if (window.FormValidation) FormValidation.unlockForm(formAd);
      var im = $('#kt-adm-imie').value.trim(), em = $('#kt-adm-email').value.trim(), id = 'admin-nowy-' + (++nNowy);
      if (KA) KA.zapamietaj();
      var tr = document.createElement('tr');
      tr.setAttribute('role', 'row'); tr.id = id;
      tr.dataset.ktAdmin = 'zaproszony'; tr.dataset.ktAdminImie = im; tr.dataset.ktAdminEmail = em;
      tr.innerHTML = '<th scope="row" role="rowheader" data-et="Administrator" tabindex="-1"><span class="kt-osoba">' + esc(im) + '</span>'
        + '<span class="kt-email-pod kt-email-pod--zawsze">' + esc(em) + '</span></th>'
        + '<td role="cell" data-et="Status"><span class="kt-status kt-status--neutr">' + ikona('clock') + '<span>Invitation sent</span></span>'
        + '<span class="kt-pod">' + DZIS + ' · waiting for acceptance</span></td>'
        + '<td role="cell" class="hf-tabela__akcje" data-et="Actions"><button type="button" class="kt-tbtn" data-kt-admin-odbierz="' + id + '" aria-haspopup="dialog">'
        + ikona('xmark') + '<span>Cancel invitation</span><span class="visually-hidden">: ' + esc(im) + '</span></button></td>';
      tabAdm.appendChild(tr);
      ochrona();
      okAdm.hidden = true;
      tr.classList.add('is-nowy');
      $('[data-kt-admin-ok-t]', oknoAd).textContent = 'Invitation sent to: ' + im + ' (' + em + ').';
      $('[data-kt-admin-tryb="formularz"]', oknoAd).hidden = true; $('[data-kt-admin-ok]', oknoAd).hidden = false;
      $('[data-kt-admin-ok-t]', oknoAd).focus();
      anons('Administrator invitation sent to: ' + im + ' (' + em + ').');
    });
  }
  var ADMIN = Q.get('admin') || '';
  if (tabAdm) {
    if (ADMIN === 'jeden' || Q.get('okno') === 'ostatni') $$('tr[data-kt-admin]', tabAdm).forEach(function (tr) { if (!tr.hasAttribute('data-kt-admin-ty')) tr.remove(); });
    if (ADMIN === 'odebrane') { var trW = document.getElementById('admin-wisniewski'); if (trW) { trW.remove(); $('[data-kt-admini-ok-t]').textContent = 'Administrator permissions revoked: Krzysztof Wiśniewski.'; okAdm.hidden = false; } }
    ochrona();
  }

  /* stany K11 z adresu bez kotwicy: od razu właściwy widok / część */
  if (!location.hash) {
    if (Q.get('faktura') && KONTO === 'firma') pokaz({ widok: 'zamowienia', wiersz: 'dane-do-faktury' }, { przewin: true, fokus: false });
    else if (AUDYT && WIDOKI['moj-zespol']) pokaz({ widok: 'moj-zespol', pod: 'audyt' }, { przewin: false });
    else if (ADMIN && WIDOKI['moj-zespol']) pokaz({ widok: 'moj-zespol', pod: 'admini' }, { przewin: false });
  }
  if (formAu && (AUDYT === 'blad' || AUDYT === 'pobrane')) {   // błąd: dzień, którego nie ma w kalendarzu; sukces: paczka z bieżącego filtra
    if (AUDYT === 'blad') aDzien.value = '31.02.2026';
    formAu.requestSubmit(aBtn);
  }

  /* ?okno=… — otwarcie okna po wczytaniu (zrzuty, przegląd stanów) */
  var okno = Q.get('okno');
  if (okno === 'dane') otworzDane($('[data-kt-dane-okno]:not([hidden] *)') || null);
  else if (okno === 'przypisz') { pokaz({ widok: 'moj-zespol' }, { przewin: false }); otworzPrzypisz(null, null); }
  /* 30.10 (uwaga usera do e-learning #dla-kogo: „w »dla zespołu« dajmy screen, jak dodajemy pracownika”): okno z wolnego miejsca
     pierwszego kursu, „Nowa osoba” z wpisanym imieniem i e-mailem (dane przykładowe), bez wysyłki — kadr zrzutu elearning_konto_hf */
  else if (okno === 'przypisz-nowa') {
    var trN = $('tr[data-kt-miejsce="wolne"]');
    if (trN) {
      pokaz({ widok: 'moj-zespol' }, { przewin: false }); otworzPrzypisz(trN, $('[data-kt-przypisz]', trN));
      if (KP) KP.ustawNowa('Jan Nowak'); else $('#kt-p-imie').value = 'Jan Nowak';
      $('#kt-p-email').value = 'jan.nowak@firma.pl';
    }
  }
  else if (okno === 'przypisany' || okno === 'zablokowany') {
    var tr0 = $('tr[data-kt-miejsce="' + okno + '"]');
    if (tr0) { pokaz({ widok: 'moj-zespol' }, { przewin: false }); otworzPrzypisz(tr0, $('[data-kt-przypisz]', tr0)); }
  }
  else if (/^faktura/.test(okno || '') && formF) {   // K11: okno danych do faktury — puste / błąd walidacji / zapisane
    pokaz({ widok: 'zamowienia', wiersz: 'dane-do-faktury' }, { przewin: true, fokus: false });
    otworzFv($('[data-kt-fv-okno]:not([hidden] *)'));
    if (okno === 'faktura-blad') {   // numer VAT UE w złym formacie i pusta nazwa firmy
      ustawSelect(fKraj, 'DE'); ustawKrajF(true); fVat.value = 'DE12345'; $('#firma', formF).value = '';
      formF.requestSubmit();
    } else if (okno === 'faktura-ok') formF.requestSubmit();
  }
  else if (/^admin/.test(okno || '') && formAd) {
    pokaz({ widok: 'moj-zespol', pod: 'admini' }, { przewin: false });
    otworzAdmin($('[data-kt-admin-dodaj]'));
    /* 28.10 f: stany przez pole „Administrator” — nowa osoba z adresem istniejącego administratora (bez imienia) / nowa osoba Jan Nowak */
    if (okno === 'admin-blad') { if (KA) KA.ustawNowa('k.wisniewski@firma.pl'); else $('#kt-adm-email').value = 'k.wisniewski@firma.pl'; formAd.requestSubmit(); }   // bez imienia + adres istniejącego administratora
    else if (okno === 'admin-ok') { if (KA) KA.ustawNowa('Jan Nowak'); $('#kt-adm-imie').value = 'Jan Nowak'; $('#kt-adm-email').value = 'jan.nowak@firma.pl'; formAd.requestSubmit(); }
  }
  else if ((okno === 'odbierz' || okno === 'ostatni') && tabAdm) {
    pokaz({ widok: 'moj-zespol', pod: 'admini' }, { przewin: false });
    var trO = okno === 'ostatni' ? $('tr[data-kt-admin-ty]', tabAdm) : document.getElementById('admin-wisniewski');
    if (trO) otworzOdbierz(trO, $('[data-kt-admin-odbierz]', trO));
  }
})();
