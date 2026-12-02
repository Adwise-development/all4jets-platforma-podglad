/* ck-lista.js — lista wyboru w skórce hf (kraj z flagami, stan USA) nakładana na natywny <select data-lista>.
   Wzorzec ARIA: przycisk (aria-haspopup="listbox") otwiera panel z polem wyszukiwania (role="combobox") i listą (role="listbox").
   Natywny <select> zostaje w DOM (walidacja formularze-walidacja, wysyłka, WooCommerce) — ukryty wizualnie; fokus z niego trafia na przycisk.
   Klawiatura: Enter/Spacja/↓ otwiera, ↑/↓ wybór, Enter zatwierdza, Esc zamyka i oddaje fokus, Tab zamyka; pisanie od razu filtruje.
   Synchronizacja po zmianie wartości skryptem: select._ckSync().
   data-lista-bez-szukania (runda M, 12.10 — krótkie listy, np. temat formularza): panel bez pola wyszukiwania, fokus na liście
   (role="listbox", aria-activedescendant); ↑/↓/Home/End, Enter/Spacja zatwierdza, pisanie skacze do pozycji na tę literę (typeahead).
   13.10 (SC #323, pełna lista 249 krajów): wyszukiwanie bez polskich znaków („lotwa” → Łotwa), od początku nazwy albo słowa
   („korea p”), po nazwach alternatywnych z <option data-alt="UK|Zjednoczone Królestwo|…"> („uk” → Wielka Brytania, „usa” → Stany
   Zjednoczone) i po kodzie ISO („ch”); kolejność trafień: początek nazwy → kod → słowo w nazwie → nazwa alternatywna.
   Teksty znormalizowane raz, przy starcie (249 pozycji × każdy znak bez kosztu). <option data-bez-flagi>: brak pliku flagi →
   zamiast flagi kod kraju w ramce 20 × 15 (aria-hidden; nazwa kraju zostaje jedyną treścią opcji). */
(function () {
  'use strict';
  var FLAGI = (document.currentScript && document.currentScript.src || 'assets/js/ck-lista.js').replace(/js\/ck-lista\.js.*$/, 'img/flagi/');
  var NAJCZESCIEJ = ['PL', 'DE', 'GB', 'US', 'NL', 'FR'];
  var licznik = 0;
  var esc = function (t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  var norm = function (t) { return t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l'); };
  var slowa = function (t) { return ' ' + norm(t).replace(/[^a-z0-9]+/g, ' ').trim(); };   /* „Mjanma (Birma)” → „ mjanma birma” */
  var flaga = function (o) {
    if (!o) return '';
    if (o.bf) return '<span class="ck-lista__flaga ck-lista__flaga--kod" aria-hidden="true">' + o.v + '</span>';
    return '<img class="ck-lista__flaga" src="' + FLAGI + o.v.toLowerCase() + '.svg" width="20" height="15" alt="" loading="lazy">';
  };

  /* 28.10 e (uwaga usera „Producent też dodajmy logo firm tutaj.”): opcja może mieć ZNAK — <option data-logo="plik.svg" data-logo-a="proporcja"
     data-logo-h="korekta wielkości" data-logo-z="część pod linią bazową"> albo <option data-logo-zastepczy="CASA"> (wordmark tekstowy), opcjonalnie
     data-logo-dop="(6)" (tekst widoczny za znakiem). Atrybuty daje pasek_hf.logo_opcji(). Znak w opcji i w polu po wyborze (aria-hidden), tekst opcji
     zostaje nazwą dostępną (span ukryty wizualnie = ostatnie dziecko <li>, więc typeahead dalej szuka po nazwie). Wygląd: hf-pola.css blok 19b. */
  var maZnak = function (o) { return !!(o && (o.lg || o.lzast)); };
  var znak = function (o) {
    var z = o.lzast ? '<span class="ck-lista__logo ck-lista__logo--tekst">' + esc(o.lzast) + '</span>'
      : '<img class="ck-lista__logo" src="' + esc(o.lg) + '" alt="" width="' + Math.round(o.la * 20) + '" height="20" style="--h:' + esc(o.lh) + ';--z:' + esc(o.lz) + '" decoding="async">';
    return '<span class="ck-lista__znak" aria-hidden="true">' + z + (o.ldop ? '<span class="ck-lista__dop">' + esc(o.ldop) + '</span>' : '') + '</span>';
  };

  [].slice.call(document.querySelectorAll('select[data-lista]')).forEach(function (sel) {
    var n = ++licznik, flagi = sel.hasAttribute('data-flagi'), bezSz = sel.hasAttribute('data-lista-bez-szukania');
    var opcje = [].slice.call(sel.options).filter(function (o) { return o.value; }).map(function (o) {
      var alt = o.getAttribute('data-alt');
      return { v: o.value, t: o.textContent, bf: o.hasAttribute('data-bez-flagi'), n: norm(o.textContent), s: slowa(o.textContent),
        a: alt ? alt.split('|').map(slowa) : [], k: o.value.toLowerCase(),
        lg: o.getAttribute('data-logo'), lzast: o.getAttribute('data-logo-zastepczy'), ldop: o.getAttribute('data-logo-dop'),
        la: parseFloat(o.getAttribute('data-logo-a')) || 4, lh: o.getAttribute('data-logo-h') || '1', lz: o.getAttribute('data-logo-z') || '0' };
    });
    var pusty = (sel.options[0] && !sel.options[0].value) ? sel.options[0].textContent : 'Wybierz';
    var label = document.querySelector('label[for="' + sel.id + '"]');
    if (label) label.id = label.id || sel.id + '-et';
    /* 28.10 c (uwaga usera: „Uprośćmy by teksty nie były poza dropdownami … Producent: Wszyscy (wszyscy mocniejszym impactem wizualnym)”):
       filtr listy (.hf-pn-filtr — paski filtrów katalogów) ma etykietę W POLU: „Producent: **Wszyscy**”. <label> zostaje (powiązany z natywnym
       <select>, ukryty wizualnie — hf-pasek-narzedzi.css); przycisk: aria-labelledby = etykieta w polu + pełna wartość ukryta wizualnie →
       nazwa „Producent: Wszyscy producenci”. Krótka etykieta: data-et-krotko na <label> (np. „Kategoria personelu” → „Kategoria”).
       Krótka wartość domyślna: data-krotko na pustej opcji, inaczej pierwsze słowo „Wszyscy / Wszystkie / Każda …”, inaczej „Wszystkie”. */
    var etW = !!(label && sel.closest('.hf-pn-filtr'));
    var etTxt = etW ? (label.getAttribute('data-et-krotko') || label.textContent.trim()) : '';
    var o0 = sel.options[0] && !sel.options[0].value ? sel.options[0] : null;
    var pustyKrotko = (o0 && o0.getAttribute('data-krotko')) || (/^(wszys|każd)/i.test(pusty) ? pusty.split(/\s+/)[0] : 'Wszystkie');

    var box = document.createElement('div');
    box.className = 'ck-lista' + (etW ? ' ck-lista--et' : '');
    box.innerHTML = (etW
      ? '<button type="button" class="ck-lista__btn ck-lista__btn--et" id="' + sel.id + '-btn" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="' + sel.id + '-etw ' + sel.id + '-pelna">' +
        '<span class="ck-lista__et" id="' + sel.id + '-etw">' + esc(etTxt) + ':</span><span class="ck-lista__w" aria-hidden="true"></span>' +
        '<span class="visually-hidden" id="' + sel.id + '-pelna"></span><span class="ck-lista__chev" aria-hidden="true"></span></button>'
      : '<button type="button" class="ck-lista__btn" id="' + sel.id + '-btn" aria-haspopup="listbox" aria-expanded="false" aria-labelledby="' + (label ? label.id + ' ' : '') + sel.id + '-btn">' +
        '<span class="ck-lista__w"></span><span class="ck-lista__chev" aria-hidden="true"></span></button>') +
      '<div class="ck-lista__panel" hidden>' +
      (bezSz ? '' : '<input class="ck-lista__szukaj" type="text" role="combobox" aria-expanded="true" aria-autocomplete="list" aria-controls="ck-lb-' + n + '" ' +
      'aria-label="Szukaj: ' + (label ? label.textContent.trim() : pusty) + '" placeholder="' + (flagi ? 'Szukaj kraju' : 'Szukaj') + '" autocomplete="off" spellcheck="false">') +
      '<ul class="ck-lista__lb" role="listbox" id="ck-lb-' + n + '" aria-label="' + (label ? label.textContent.trim() : pusty) + '"' + (bezSz ? ' tabindex="-1"' : '') + '></ul>' +
      '<p class="ck-lista__brak" hidden>Nie ma takiej pozycji na liście</p></div>';
    sel.after(box);
    sel.classList.add('ck-lista__natywny');
    sel.tabIndex = -1;
    var btn = box.querySelector('.ck-lista__btn'), panel = box.querySelector('.ck-lista__panel'), sz = box.querySelector('.ck-lista__szukaj'),
      lb = box.querySelector('.ck-lista__lb'), brak = box.querySelector('.ck-lista__brak'), aktywny = -1, widoczne = [];
    var ctl = bezSz ? lb : sz, bufor = '', buforT = 0;   /* element z fokusem w otwartym panelu (pole wyszukiwania albo sama lista) */

    function opcjaHtml(o, i, pref) {
      return '<li role="option" id="ck-lb-' + n + '-' + pref + i + '" data-v="' + o.v + '" aria-selected="' + (o.v === sel.value) + '">' +
        (flagi ? flaga(o) : '') + (maZnak(o) ? znak(o) + '<span class="visually-hidden">' : '<span>') + o.t + '</span></li>';
    }
    /* trafność: 0 początek nazwy, 1 kod ISO (dokładnie: „ch” → Szwajcaria zaraz po Chile, Chinach…), 2 słowo w nazwie,
       3 nazwa alternatywna (początek słowa), −1 brak */
    function ranga(o, f, fs) {
      if (o.n.indexOf(f) === 0) return 0;
      if (f === o.k) return 1;
      if (o.s.indexOf(fs) !== -1) return 2;
      for (var i = 0; i < o.a.length; i++) if (o.a[i].indexOf(fs) !== -1) return 3;
      return -1;
    }
    function rysuj(fraza) {
      var f = norm(fraza || '').trim(), fs = ' ' + f.replace(/[^a-z0-9]+/g, ' ').trim();
      var trafione = !f ? opcje : opcje.map(function (o, i) { return { o: o, r: ranga(o, f, fs), i: i }; })
        .filter(function (x) { return x.r > -1; })
        .sort(function (a, b) { return a.r - b.r || a.i - b.i; })   // najpierw początek nazwy, w grupie kolejność alfabetyczna listy
        .map(function (x) { return x.o; });
      var html = '';
      if (!f && flagi) {
        var gora = NAJCZESCIEJ.map(function (k) { return opcje.filter(function (o) { return o.v === k; })[0]; }).filter(Boolean);
        html += '<li class="ck-lista__gr" role="presentation">Najczęściej wybierane</li>' + gora.map(function (o, i) { return opcjaHtml(o, i, 'g'); }).join('') +
          '<li class="ck-lista__gr" role="presentation">Wszystkie kraje</li>';
      }
      html += trafione.map(function (o, i) { return opcjaHtml(o, i, 'a'); }).join('');
      lb.innerHTML = html;
      widoczne = [].slice.call(lb.querySelectorAll('[role="option"]'));
      brak.hidden = trafione.length > 0;
      var wyb = widoczne.findIndex(function (li) { return li.getAttribute('data-v') === sel.value; });
      ustawAktywny(f ? 0 : Math.max(0, wyb));
    }
    function ustawAktywny(i) {
      if (!widoczne.length) { aktywny = -1; ctl.removeAttribute('aria-activedescendant'); return; }
      aktywny = Math.max(0, Math.min(widoczne.length - 1, i));
      widoczne.forEach(function (li, j) { li.classList.toggle('is-aktywna', j === aktywny); });
      ctl.setAttribute('aria-activedescendant', widoczne[aktywny].id);
      var li = widoczne[aktywny], top = li.offsetTop, h = li.offsetHeight;
      if (top < lb.scrollTop) lb.scrollTop = top - 8; else if (top + h > lb.scrollTop + lb.clientHeight) lb.scrollTop = top + h - lb.clientHeight + 8;
    }
    function sync() {
      var o = opcje.filter(function (x) { return x.v === sel.value; })[0];
      if (etW) {   /* 28.10 c: wartość mocniej (hf-pola.css .ck-lista__btn--et), pełna nazwa wartości dla czytnika */
        box.querySelector('.ck-lista__w').innerHTML = '<span class="ck-lista__v' + (maZnak(o) ? ' ck-lista__v--znak">' + znak(o) : '">' + esc(o ? o.t : pustyKrotko)) + '</span>';
        document.getElementById(sel.id + '-pelna').textContent = o ? o.t : pusty;
        btn.classList.toggle('is-pusty', !o);
        return;
      }
      box.querySelector('.ck-lista__w').innerHTML = o ? (flagi ? flaga(o) : '') + (maZnak(o) ? znak(o) + '<span class="visually-hidden">' : '<span>') + o.t + '</span>' : '<span class="ck-lista__pusty">' + pusty + '</span>';
      btn.classList.toggle('is-pusty', !o);
    }
    function otworz(fraza) {
      if (!panel.hidden) return;
      panel.hidden = false; btn.setAttribute('aria-expanded', 'true'); box.classList.add('is-otwarta');
      if (bezSz) { rysuj(''); ctl.focus(); if (fraza) skocz(fraza); return; }
      sz.value = fraza || ''; rysuj(sz.value); sz.focus();
    }
    function zamknij(fokus) {
      if (panel.hidden) return;
      panel.hidden = true; btn.setAttribute('aria-expanded', 'false'); box.classList.remove('is-otwarta');
      if (fokus) btn.focus();
    }
    function wybierz(v) {
      var zmiana = sel.value !== v;
      sel.value = v; sync(); zamknij(true);
      if (zmiana) { sel.dispatchEvent(new Event('input', { bubbles: true })); sel.dispatchEvent(new Event('change', { bubbles: true })); }
    }

    btn.addEventListener('click', function () { panel.hidden ? otworz() : zamknij(true); });
    btn.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); otworz(); }
      else if (e.key.length === 1 && /\S/.test(e.key) && !e.metaKey && !e.ctrlKey) { e.preventDefault(); otworz(e.key); }
    });
    /* typeahead listy bez wyszukiwania: kolejne litery w 600 ms składają się w frazę; ta sama litera powtarzana przechodzi dalej */
    function skocz(znak) {
      var t = Date.now();
      bufor = (t - buforT < 600 ? bufor : '') + norm(znak); buforT = t;
      var powt = bufor.length > 1 && bufor.split('').every(function (c) { return c === bufor[0]; });
      var fraza = powt ? bufor[0] : bufor, start = powt || bufor.length === 1 ? aktywny + 1 : aktywny;
      for (var k = 0; k < widoczne.length; k++) {
        var i = (start + k) % widoczne.length;
        if (norm(widoczne[i].lastElementChild ? widoczne[i].lastElementChild.textContent : widoczne[i].textContent).indexOf(fraza) === 0) { ustawAktywny(i); return; }
      }
    }
    if (sz) sz.addEventListener('input', function () { rysuj(sz.value); });
    ctl.addEventListener('keydown', function (e) {
      var pusto = bezSz || !sz.value;
      if (e.key === 'ArrowDown') { e.preventDefault(); ustawAktywny(aktywny + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); ustawAktywny(aktywny - 1); }
      else if (e.key === 'Home' && pusto) { e.preventDefault(); ustawAktywny(0); }
      else if (e.key === 'End' && pusto) { e.preventDefault(); ustawAktywny(widoczne.length - 1); }
      else if (e.key === 'Enter' || (bezSz && e.key === ' ')) { e.preventDefault(); if (aktywny > -1) wybierz(widoczne[aktywny].getAttribute('data-v')); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); zamknij(true); }
      else if (e.key === 'Tab') zamknij(false);
      else if (bezSz && e.key.length === 1 && /\S/.test(e.key) && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); skocz(e.key); }
    });
    lb.addEventListener('pointerdown', function (e) { e.preventDefault(); });   // fokus zostaje w wyszukiwaniu (albo na liście)
    lb.addEventListener('click', function (e) { var li = e.target.closest('[role="option"]'); if (li) wybierz(li.getAttribute('data-v')); });
    lb.addEventListener('pointermove', function (e) { var li = e.target.closest('[role="option"]'); if (li) ustawAktywny(widoczne.indexOf(li)); });
    document.addEventListener('pointerdown', function (e) { if (!box.contains(e.target)) zamknij(false); });
    /* fokus na natywnym (etykieta, link z podsumowania błędów) → przycisk; błąd i opis lustrzanie na przycisku */
    sel.addEventListener('focus', function () { btn.focus(); });
    var lustro = function () {
      ['aria-invalid', 'aria-describedby'].forEach(function (a) { sel.hasAttribute(a) ? btn.setAttribute(a, sel.getAttribute(a)) : btn.removeAttribute(a); });
      btn.disabled = sel.disabled;
    };
    new MutationObserver(lustro).observe(sel, { attributes: true, attributeFilter: ['aria-invalid', 'aria-describedby', 'disabled'] });
    lustro();   /* 12.10: także błąd wyrenderowany przez serwer (aria-invalid w HTML przed startem skryptu) */
    sel._ckSync = sync;
    sync();
  });

  /* 28.10 c — lista linków (pasek_hf.lista_linkow: <details data-lista-linki> + <summary class="ck-lista__btn"> + lista <a>): filtr, którego
     opcje są adresami (?kat=… na liście na typ, ?temat=… w wiedzy). Bez JS działa natywnie (details otwiera, link przeładowuje stronę z filtrem).
     Z JS — jak lista ck-lista: ↓/↑ na przycisku otwiera i stawia fokus na bieżącej pozycji, ↑/↓/Home/End przechodzą po pozycjach, Esc zamyka
     i oddaje fokus, Tab poza listę i klik poza nią zamykają; po wyborze lista się zamyka, fokus wraca na przycisk. Skrypt strony (hf-listy.js,
     hf-wiedza.js) przechwytuje klik i przestawia aria-current — wartość w polu („Kategoria: B2”) idzie za aria-current (MutationObserver). */
  [].slice.call(document.querySelectorAll('details[data-lista-linki]')).forEach(function (dl) {
    var sum = dl.querySelector('summary'), w = dl.querySelector('[data-ll-w]'), pelna = dl.querySelector('[data-ll-pelna]');
    var linki = function () { return [].slice.call(dl.querySelectorAll('.ck-lista__panel a')); };
    var biezacy = function () { return linki().filter(function (a) { return a.getAttribute('aria-current') === 'true'; })[0] || linki()[0]; };
    var zKlaw = false;
    function sync() {
      var a = biezacy();
      if (!a) return;
      var t = a.querySelector('.hf-pn-ll__t'), pel = (t || a).textContent.trim();
      w.textContent = a.getAttribute('data-krotko') || pel;
      pelna.textContent = pel;
      dl.classList.toggle('is-pusty', a === linki()[0]);
    }
    function zamknij(fokus) { if (!dl.open) return; dl.open = false; if (fokus) sum.focus(); }
    dl.addEventListener('toggle', function () {
      dl.classList.toggle('is-otwarta', dl.open);
      if (dl.open && zKlaw) { var a = biezacy(); if (a) a.focus(); }
      zKlaw = false;
    });
    sum.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (dl.open) { var a = biezacy(); if (a) a.focus(); } else { zKlaw = true; dl.open = true; } }
      else if (e.key === 'Enter' || e.key === ' ') zKlaw = !dl.open;
      else if (e.key === 'Escape' && dl.open) { e.preventDefault(); zamknij(true); }
    });
    dl.querySelector('.ck-lista__panel').addEventListener('keydown', function (e) {
      var l = linki(), i = l.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); l[Math.min(l.length - 1, i + 1)].focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); l[Math.max(0, i - 1)].focus(); }
      else if (e.key === 'Home') { e.preventDefault(); l[0].focus(); }
      else if (e.key === 'End') { e.preventDefault(); l[l.length - 1].focus(); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); zamknij(true); }
    });
    dl.addEventListener('click', function (e) { if (e.target.closest('.ck-lista__panel a')) zamknij(true); });   /* klik przechodzi dalej do skryptu strony */
    dl.addEventListener('focusout', function (e) { if (e.relatedTarget && !dl.contains(e.relatedTarget)) zamknij(false); });
    document.addEventListener('pointerdown', function (e) { if (!dl.contains(e.target)) zamknij(false); });
    new MutationObserver(sync).observe(dl, { subtree: true, attributes: true, attributeFilter: ['aria-current'] });
    sync();
  });
})();
