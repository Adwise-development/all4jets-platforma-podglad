/* hf-okno.js — okno <dialog class="hf-okno"> w języku hf (runda M, PLAN M krok 4, 12.10.2026); uogólnienie hf-wideo.js.
   Kontrakt (hf.okno / hf.okno_przycisk w hf.py):
     <button type="button" data-hf-okno="ID" aria-haspopup="dialog">…</button>
     <dialog class="hf-okno" id="ID" aria-labelledby="ID-t"> … <h2 class="hf-okno__t" id="ID-t" tabindex="-1"> … <button class="hf-okno__x" data-hf-okno-zamknij> …
   Zachowanie:
   • otwarcie: showModal(); fokus na [autofocus], inaczej na pierwszym polu formularza, inaczej na tytule okna;
   • pułapka fokusu: Tab z ostatniego elementu → pierwszy, Shift+Tab z pierwszego → ostatni (bez wyjścia do paska przeglądarki);
   • zamykanie: Esc, ×, każdy [data-hf-okno-zamknij]; klik w tło TYLKO gdy pointerdown i pointerup były na tle (zaznaczanie tekstu
     przeciągnięciem poza okno nie zamyka) i formularz w oknie nie został zmieniony (żeby nie stracić wpisanych danych);
   • powrót fokusu do przycisku, który otworzył okno; strona pod oknem nie przewija się (:root.hf-okno-otwarte);
   • < 600 px arkusz pełnoekranowy (CSS); ruch tylko przy prefers-reduced-motion: no-preference (CSS);
   • form[data-hf-okno-demo] (prototyp): po poprawnej walidacji (ck-form-validation.js) zamiast wysyłki pokazuje [data-hf-okno-ok]
     z role="status" i przenosi tam fokus; {pole} w tekście potwierdzenia = wartość pola o tej nazwie.
   API: window.HfOkno.otworz(id, przycisk?), .zamknij(id). Zdarzenia na <dialog>: hf-okno:otwarte, hf-okno:zamkniete. */
(function () {
  'use strict';
  var FOKUSOWALNE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  var stan = new WeakMap();   // dialog → { opener, zmieniony, dolNaTle }

  function widoczne(dlg) {
    return [].slice.call(dlg.querySelectorAll(FOKUSOWALNE)).filter(function (el) {
      if (el.closest('[hidden]') || el.closest('[inert]')) return false;
      var r = el.getBoundingClientRect();
      return r.width > 0 || r.height > 0 || el === document.activeElement;
    });
  }
  function startowy(dlg) {
    return dlg.querySelector('[autofocus]') ||
      [].slice.call(dlg.querySelectorAll('form input:not([type="hidden"]):not([disabled]), form select:not([disabled]), form textarea:not([disabled])'))
        .filter(function (el) { return !el.closest('[hidden]') && !el.classList.contains('ck-lista__natywny'); })[0] ||
      dlg.querySelector('.hf-okno__t') || widoczne(dlg)[0];
  }

  function otworz(dlg, opener) {
    if (!dlg || dlg.open || typeof dlg.showModal !== 'function') return;
    var s = stan.get(dlg) || {};
    s.opener = opener || document.activeElement; s.zmieniony = false; s.dolNaTle = false;
    stan.set(dlg, s);
    dlg.showModal();
    document.documentElement.classList.add('hf-okno-otwarte');
    var el = startowy(dlg);
    if (el) {
      if (el.classList.contains('hf-okno__t') && !el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
      el.focus();
    }
    dlg.dispatchEvent(new CustomEvent('hf-okno:otwarte', { bubbles: true }));
  }

  function zamknij(dlg) {
    if (!dlg || !dlg.open) return;
    var s = stan.get(dlg) || {};
    dlg.close();
    if (!document.querySelector('dialog.hf-okno[open]')) document.documentElement.classList.remove('hf-okno-otwarte');
    if (s.opener && document.contains(s.opener) && typeof s.opener.focus === 'function') s.opener.focus();
    dlg.dispatchEvent(new CustomEvent('hf-okno:zamkniete', { bubbles: true }));
  }

  function naTle(dlg, e) {   /* <dialog> zajmuje tylko obszar okna; klik w ::backdrop ma target = dialog i współrzędne poza prostokątem */
    if (e.target !== dlg) return false;
    var r = dlg.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  }

  function podepnij(dlg) {
    if (dlg._hfOkno) return;
    dlg._hfOkno = true;
    stan.set(dlg, { opener: null, zmieniony: false, dolNaTle: false });
    dlg.addEventListener('cancel', function (e) { e.preventDefault(); zamknij(dlg); });   // Esc
    dlg.addEventListener('click', function (e) {
      if (e.target.closest('[data-hf-okno-zamknij]')) { e.preventDefault(); zamknij(dlg); }
    });
    dlg.addEventListener('input', function () { stan.get(dlg).zmieniony = true; });
    dlg.addEventListener('change', function () { stan.get(dlg).zmieniony = true; });
    dlg.addEventListener('pointerdown', function (e) { stan.get(dlg).dolNaTle = naTle(dlg, e); });
    dlg.addEventListener('pointerup', function (e) {
      var s = stan.get(dlg), byl = s.dolNaTle;
      s.dolNaTle = false;
      if (byl && naTle(dlg, e) && !s.zmieniony) zamknij(dlg);
    });
    dlg.addEventListener('keydown', function (e) {   /* pułapka fokusu */
      if (e.key !== 'Tab') return;
      var el = widoczne(dlg);
      if (!el.length) { e.preventDefault(); return; }
      var pierwszy = el[0], ostatni = el[el.length - 1], akt = document.activeElement;
      if (e.shiftKey && (akt === pierwszy || !dlg.contains(akt) || akt === dlg.querySelector('.hf-okno__t'))) { e.preventDefault(); ostatni.focus(); }
      else if (!e.shiftKey && (akt === ostatni || !dlg.contains(akt))) { e.preventDefault(); pierwszy.focus(); }
    });
    /* prototyp: wysyłka formularza w oknie bez serwera — ck-form-validation.js przepuszcza tylko poprawny formularz (faza capture) */
    [].forEach.call(dlg.querySelectorAll('form[data-hf-okno-demo]'), function (f) {
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var ok = dlg.querySelector('[data-hf-okno-ok]');
        if (window.FormValidation && f.dataset.submitting) window.FormValidation.unlockForm(f);
        if (!ok) return;
        var t = ok.querySelector('[data-hf-okno-ok-tekst]');
        if (t) t.textContent = (t.getAttribute('data-wzor') || t.textContent).replace(/\{([\w-]+)\}/g, function (_, n) { return (f.elements[n] && f.elements[n].value) || ''; });
        f.hidden = true; ok.hidden = false;
        stan.get(dlg).zmieniony = false;
        var cel = ok.querySelector('[tabindex="-1"]') || ok;
        if (!cel.hasAttribute('tabindex')) cel.setAttribute('tabindex', '-1');
        cel.focus();
      });
    });
    dlg.addEventListener('hf-okno:otwarte', function () {   /* ponowne otwarcie po „wysłano” zaczyna od formularza */
      [].forEach.call(dlg.querySelectorAll('form[data-hf-okno-demo]'), function (f) {
        var ok = dlg.querySelector('[data-hf-okno-ok]');
        if (ok && !ok.hidden) { ok.hidden = true; f.hidden = false; f.reset(); var el = startowy(dlg); if (el) el.focus(); }
      });
    });
  }

  [].forEach.call(document.querySelectorAll('dialog.hf-okno'), podepnij);
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-hf-okno]');
    if (!b || b.tagName === 'DIALOG') return;
    var dlg = document.getElementById(b.getAttribute('data-hf-okno'));
    if (!dlg) return;
    e.preventDefault();
    podepnij(dlg);
    otworz(dlg, b);
  });

  window.HfOkno = {
    otworz: function (id, opener) { var d = document.getElementById(id); if (d) { podepnij(d); otworz(d, opener); } },
    zamknij: function (id) { zamknij(document.getElementById(id)); },
  };
})();
