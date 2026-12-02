/* hf-mapa.js — mapa stron hi-fi w lewym dolnym rogu (12.10.2026), wg Wszystkie-pliki-md/wireframe.md §2.6 pkt 6 „Sitemap-FAB”:
   - okrągły przycisk position: fixed; left 20; bottom 20 (prawy dolny róg zostaje wolny — tam jest Simple Commenter);
   - panel: wyszukiwarka po nazwie strony (fokus po otwarciu), lista pogrupowana, bieżąca strona pogrubiona, etykieta „Nowe”;
   - stała wysokość listy: ustawiana raz przy pierwszym otwarciu z 10 pierwszych pozycji, reszta przewijana (panel nie skacze
     przy filtrowaniu); komunikat „Brak strony o tej nazwie” w miejscu pustej listy;
   - klawiatura: po wpisaniu frazy pierwszy wynik zaznaczony, strzałki przesuwają zaznaczenie, Enter otwiera, Esc zamyka;
     przy pustym polu nic nie jest zaznaczone;
   - 17.10.2026 (uwaga usera): po otwarciu lista od razu przewinięta tak, że bieżąca strona stoi mniej więcej w środku listy —
     ustawiamy scrollTop samego kontenera (bez animacji, bez scrollIntoView, który potrafi przewinąć dokument), a fokus pola
     z preventScroll; gdy bieżącej strony nie ma na liście albo jest odfiltrowana, lista zostaje tam, gdzie była.
   Lista stron — STRONY niżej (wszystkie strony makiet; bez hi-fi = wyszarzone; „Nowe” zdejmujemy po akceptacji). */
(function () {
  'use strict';
  /* 16.10.2026 (uwaga usera): lista = WSZYSTKIE strony z makiet w grupach i nazwach menu makiet; strony bez hi-fi (plik null) są
     wyszarzone, nieklikalne, pomijane przez strzałki i Enter. Kolumny: [grupa, nazwa, plik hi-fi albo null, „Nowe”, krok tylko w hi-fi].
     Źródło: _narzedzia/serwis_hf.py (SERWIS) — ta sama lista zasila Mapę strony; nowa strona hi-fi = wpis w SERWIS + uruchomienie skryptu. */
  /* SERWIS:od — blok generowany przez _narzedzia/serwis_hf.py, nie edytuj ręcznie */
  var STRONY = [
    ['Start', 'Strona główna', 'strona-glowna-v2.html'],
    ['Usługi', 'Usługi (strona zbiorcza)', 'uslugi-hf.html'],
    ['Usługi', 'BSI – boroskopia silników', 'usluga-bsi-hf.html'],
    ['Usługi', 'NDT – badania nieniszczące', 'usluga-ndt-hf.html'],
    ['Usługi', 'MRO – obsługa liniowa', 'usluga-mro-hf.html'],
    ['Usługi', 'CAMO – ciągła zdatność', 'usluga-camo-hf.html'],
    ['Usługi', 'Consulting i reprezentacja techniczna', 'usluga-consulting-hf.html'],
    ['Usługi', 'Warsztat komponentów lotniczych', 'usluga-warsztat-komponentow-hf.html'],
    ['Usługi', 'Warsztat silnikowy', 'usluga-warsztat-silnikowy-hf.html'],
    ['Usługi', 'Wsparcie awaryjne AOG', 'aog-hf.html', true],
    ['Usługi', 'Demontaż i rozbiórka samolotów', 'usluga-demontaz-hf.html'],
    ['Usługi', 'Parking i przechowanie samolotów', 'usluga-parking-hf.html'],
    ['Dla kogo', 'Dla firm leasingowych', 'dla-kogo-firmy-leasingowe-hf.html', true],
    ['Dla kogo', 'Dla linii lotniczych', 'dla-kogo-linie-lotnicze-hf.html', true],
    ['Dla kogo', 'Dla organizacji MRO', 'dla-kogo-organizacje-mro-hf.html', true],
    ['Dla kogo', 'Dla mechaników i inżynierów lotniczych', 'dla-kogo-mechanicy-hf.html', true],
    ['Szkolenia', 'Szkolenia na typ samolotu', 'szkolenia-na-typ-hf.html', true],
    ['Szkolenia', 'E-learning – kursy online', 'e-learning-hf.html', true],
    ['Szkolenia', 'Szkolenia specjalistyczne', 'szkolenia-specjalistyczne-hf.html', true],
    ['Szkolenia', 'Karta kursu online', 'karta-kursu-hf.html', true],
    ['Szkolenia', 'Szkolenie na typ (karta)', 'karta-typ-hf.html', true],
    ['Szkolenia', 'Karta szkolenia specjalistycznego', 'karta-spec-hf.html', true],
    ['Szkolenia', 'Dobierz kurs online', 'dobierz-kurs-hf.html', true],
    ['Szkolenia', 'Wiedza podstawowa (moduły)', 'wiedza-podstawowa-hf.html', true],
    ['Szkolenia', 'Koszyk', 'koszyk-hf.html'],
    ['Szkolenia', 'Koszyk – dane i płatność', 'zamowienie-hf.html', false, true],
    ['Szkolenia', 'Koszyk – ponowna płatność', 'zaplac-hf.html', false, true],
    ['Szkolenia', 'Dziękujemy – zamówienie szkolenia', 'dziekujemy-hf.html'],
    ['Szkolenia', 'Moje konto', 'moje-konto-hf.html'],
    ['Wiedza', 'Wiedza (hub)', 'wiedza-hf.html', true],
    ['Wiedza', 'Artykuł', 'artykul-hf.html'],
    ['Wiedza', 'Capability list', 'capability-list-hf.html'],
    ['Wiedza', 'Certyfikaty i zatwierdzenia', 'certyfikaty-hf.html'],
    ['Wiedza', 'FAQ', 'faq-hf.html'],
    ['Realizacje', 'Realizacje', 'realizacje-hf.html', true],
    ['Realizacje', 'Realizacja (szablon pojedynczej)', 'realizacja-hf.html', true],
    ['Realizacje', 'Realizacja – wariant ze zdjęciami', 'realizacja-hf-foto.html', true],
    ['O nas', 'O firmie', 'o-firmie-hf.html', true],
    ['O nas', 'Strona pracownika', 'pracownik-hf.html?osoba=nurzynska'],
    ['O nas', 'Kariera', 'kariera-hf.html', true],
    ['O nas', 'Oferta pracy (szablon ogłoszenia)', 'oferta-pracy-hf.html?oferta=safety', true],
    ['O nas', 'Dziękujemy – aplikacja', 'dziekujemy-kariera-hf-b.html'],
    ['Kontakt', 'Kontakt', 'kontakt-hf.html'],
    ['Kontakt', 'Landing targowy MRO Europe', 'landing-v3.html'],
    ['Kontakt', 'Dziękujemy – zapytanie', 'dziekujemy-zapytanie-hf-a.html?temat=usluga&usluga=bsi'],
    ['Kontakt', 'Dziękujemy – zgłoszenie AOG', 'dziekujemy-aog-hf-c.html?nr=AOG-2026-0142'],
    ['Techniczne', 'Polityka prywatności', 'polityka-prywatnosci-hf.html'],
    ['Techniczne', 'Polityka cookies', 'polityka-cookies-hf.html'],
    ['Techniczne', 'Regulamin sklepu', 'regulamin-sklepu-hf.html'],
    ['Techniczne', 'Strona 404', '404-hf-c.html'],
    ['Techniczne', 'Mapa strony', 'mapa-serwisu-hf.html', true]
  ];
  var U_KLIENTA = {'landing-v3.html': '22.10', 'wiedza-hf.html': '26.11', 'artykul-hf.html': '26.11', 'faq-hf.html': '26.11', 'o-firmie-hf.html': '26.11', 'pracownik-hf.html': '26.11', 'kontakt-hf.html': '26.11', 'dziekujemy-zapytanie-hf-a.html': '26.11', '404-hf-c.html': '26.11', 'polityka-prywatnosci-hf.html': '26.11', 'polityka-cookies-hf.html': '26.11', 'regulamin-sklepu-hf.html': '26.11', 'certyfikaty-hf.html': '26.11', 'kariera-hf.html': '26.11', 'oferta-pracy-hf.html': '26.11', 'dziekujemy-kariera-hf-b.html': '26.11', 'realizacje-hf.html': '26.11', 'realizacja-hf.html': '26.11', 'realizacja-hf-foto.html': '26.11', 'szkolenia-na-typ-hf.html': '26.11', 'e-learning-hf.html': '26.11', 'szkolenia-specjalistyczne-hf.html': '26.11', 'karta-kursu-hf.html': '26.11', 'karta-typ-hf.html': '26.11', 'karta-spec-hf.html': '26.11', 'dobierz-kurs-hf.html': '26.11', 'wiedza-podstawowa-hf.html': '26.11', 'koszyk-hf.html': '26.11', 'zamowienie-hf.html': '26.11', 'zaplac-hf.html': '26.11', 'dziekujemy-hf.html': '26.11', 'moje-konto-hf.html': '26.11', 'strona-glowna-v2.html': '26.11', 'uslugi-hf.html': '26.11', 'usluga-bsi-hf.html': '26.11', 'usluga-ndt-hf.html': '26.11', 'usluga-mro-hf.html': '26.11', 'usluga-camo-hf.html': '26.11', 'usluga-consulting-hf.html': '26.11', 'usluga-warsztat-komponentow-hf.html': '26.11', 'usluga-warsztat-silnikowy-hf.html': '26.11', 'aog-hf.html': '26.11', 'usluga-demontaz-hf.html': '26.11', 'usluga-parking-hf.html': '26.11', 'dla-kogo-firmy-leasingowe-hf.html': '26.11', 'dla-kogo-linie-lotnicze-hf.html': '26.11', 'dla-kogo-organizacje-mro-hf.html': '26.11', 'dla-kogo-mechanicy-hf.html': '26.11', 'capability-list-hf.html': '26.11', 'dziekujemy-aog-hf-c.html': '26.11', 'mapa-serwisu-hf.html': '26.11'};   /* wgrane dla klienta (design-all4jets): plik → data */
  var NA_SERWERZE_STARE = {};   /* starsze wersje na serwerze design (klikalne poza localhostem) */
  /* SERWIS:do */
  var IK_LISTA = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M8 6h12M4 6.01l.01-.011M4 12.01l.01-.011M4 18.01l.01-.011M8 12h12M8 18h12"/></svg>';
  var IK_X = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6.76 17.24 12 12m5.24-5.24L12 12m0 0L6.76 6.76M12 12l5.24 5.24"/></svg>';
  var IK_SZUKAJ = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m17 17 4 4M3 11a8 8 0 1 0 16 0 8 8 0 0 0-16 0Z"/></svg>';

  /* strona może leżeć w podkatalogu (_koncepcje/…): adresy liczymy od katalogu głównego projektu */
  var skrypt = document.currentScript || document.querySelector('script[src*="hf-mapa.js"]');
  var baza = new URL('../../', skrypt.src);
  var tu = location.pathname.replace(/\/+$/, '');
  var LOKALNIE = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);

  function zbuduj() {
    var w = document.createElement('div');
    w.className = 'hf-mapa';
    var html = '', grupa = '', makiety = STRONY.filter(function (s) { return !s[4]; }), gotowe = makiety.filter(function (s) { return s[2] && (LOKALNIE || U_KLIENTA[s[2].split('?')[0]] || NA_SERWERZE_STARE[s[2].split('?')[0]]); }).length;
    STRONY.forEach(function (s, i) {
      if (s[0] !== grupa) { grupa = s[0]; html += '<p class="hf-mapa__grupa">' + grupa + '</p>'; }
      if (!s[2]) {   /* strona jest w makietach, hi-fi jeszcze nie ma: tekst bez linku (nie dostaje fokusu), dla czytnika dopisek */
        html += '<span class="hf-mapa__poz is-brak" aria-disabled="true"><span>' + s[1] + '<span class="visually-hidden"> (jeszcze bez wersji hi-fi)</span></span></span>';
        return;
      }
      /* 28.10 (uwaga usera): poza localhostem (serwer design) strona, której tam nie wgrano, jest wyszarzona — bez linku na 404 */
      var plik = s[2].split('?')[0];
      if (!LOKALNIE && !U_KLIENTA[plik] && !NA_SERWERZE_STARE[plik]) {
        html += '<span class="hf-mapa__poz is-brak" aria-disabled="true" title="Jeszcze niewgrane"><span>' + s[1] + '<span class="visually-hidden"> (jeszcze niewgrane)</span></span></span>';
        return;
      }
      var url = new URL(s[2], baza);
      var biez = url.pathname === tu && url.search === location.search;   // stany (?…) to osobne pozycje
      /* 27.10 (prośba usera): zielona kropka po lewej = strona wgrana dla klienta (U_KLIENTA z serwis_hf.py); tylko lokalnie */
      var kl = LOKALNIE && U_KLIENTA[s[2].split('?')[0]];
      html += '<a class="hf-mapa__poz' + (kl ? ' is-klient' : '') + '" href="' + url.href + '" data-i="' + i + '"' + (biez ? ' aria-current="page"' : '') +
        (kl ? ' title="Wgrane dla klienta ' + kl + '"' : '') + '><span>' +
        (kl ? '<span class="hf-mapa__kl" aria-hidden="true"></span>' : '') + s[1] + (kl ? '<span class="visually-hidden"> (wgrane dla klienta ' + kl + ')</span>' : '') + '</span>' +
        (s[3] ? '<span class="hf-mapa__nowe">Nowe</span>' : '') + '</a>';
    });
    w.innerHTML =
      '<button type="button" class="hf-mapa__btn" aria-expanded="false" aria-controls="hf-mapa-panel" aria-label="Mapa stron projektu">' +
        '<span class="hf-mapa__ik-o">' + IK_LISTA + '</span><span class="hf-mapa__ik-z">' + IK_X + '</span></button>' +
      '<div class="hf-mapa__panel" id="hf-mapa-panel" role="dialog" aria-label="Mapa stron projektu" hidden>' +
        '<p class="hf-mapa__tytul">Strony projektu<span class="hf-mapa__licznik">' + gotowe + ' z ' + makiety.length + (LOKALNIE ? ' w hi-fi' : ' dostępnych') + '</span></p>' +
        '<label class="hf-mapa__szukaj">' + IK_SZUKAJ + '<input type="search" placeholder="Szukaj strony…" aria-label="Szukaj strony" autocomplete="off" spellcheck="false"></label>' +
        '<div class="hf-mapa__lista">' + html + '<p class="hf-mapa__pusto" hidden>Brak strony o tej nazwie</p></div>' +
      '</div>';
    document.body.appendChild(w);
    /* 26.10 (etap W — wspolne-do-zrobienia.md R3 pkt 2): przy końcu strony przycisk zasłaniał ostatni link lewej kolumny stopki
       („Certyfikaty” przy 320–599). Wartownik na końcu <body>: gdy jest w oknie, przycisk się chowa (bez zmiany układu stopki);
       otwarty panel zostaje. Bez IntersectionObserver — jak dotąd. */
    if ('IntersectionObserver' in window) {
      var koniec = document.createElement('div');
      koniec.className = 'hf-mapa__koniec'; koniec.setAttribute('aria-hidden', 'true');
      document.body.appendChild(koniec);
      new IntersectionObserver(function (e) { w.classList.toggle('is-koniec', e[0].isIntersecting); }, { rootMargin: '0px 0px 0px 0px' }).observe(koniec);
    }

    var btn = w.querySelector('.hf-mapa__btn'), panel = w.querySelector('.hf-mapa__panel');
    /* 28.10 e (Responsywność C — skill responsive): przycisk nie zasłania KONTROLEK pod sobą — dowolnych, bez znaczników w treści
       (pierwszy przypadek: ▶ paska odtwarzacza e-learningu #dobierz przy 320–1023 stał dokładnie pod przyciskiem; to samo dotyczy każdego
       przycisku / linku / pola / wideo w lewym dolnym rogu sekcji). Raz na klatkę przy przewijaniu i zmianie rozmiaru (passive, rAF)
       elementsFromPoint w siatce 5 × 5 punktów pola przycisku (+ 4 px zapasu): gdy pod spodem jest kontrolka albo [data-mapa-omin] — przycisk się
       chowa jak przy końcu strony (.is-omin → visibility: hidden, bez ruchu); otwarty panel zostaje. Zwykły tekst i tła nie chowają przycisku. */
    var KONTROLKA = 'a[href], button, input, select, textarea, summary, video, audio, iframe, [role="button"], [role="slider"], [data-mapa-omin]';   /* bez [tabindex]: przewijane tabele (region tabindex 0) chowałyby przycisk na całej powierzchni */
    var rafO = 0;
    var sprawdzOmin = function () {
      rafO = 0;
      if (!panel.hidden) return;
      var r = btn.getBoundingClientRect();
      if (!r.width) return;
      /* siatka 5 × 5 punktów na polu przycisku + 4 px zapasu (krok ~13 px) — trafia też krótkie linki i fragmenty wierszy (np. nazwa w tabeli) */
      var pkt = [], jest = false;
      for (var px = 0; px < 5; px++) for (var py = 0; py < 5; py++) pkt.push([r.left - 4 + (r.width + 8) * px / 4, r.top - 4 + (r.height + 8) * py / 4]);
      for (var i = 0; i < pkt.length && !jest; i++) {
        var pod = document.elementsFromPoint(pkt[i][0], pkt[i][1]);
        for (var j = 0; j < pod.length; j++) {
          if (w.contains(pod[j])) continue;
          if (pod[j].closest(KONTROLKA)) { jest = true; break; }
        }
      }
      w.classList.toggle('is-omin', jest);
    };
    var planuj = function () { if (!rafO) rafO = requestAnimationFrame(sprawdzOmin); };
    window.addEventListener('scroll', planuj, { passive: true });
    window.addEventListener('resize', planuj);
    /* przycisk zmienia miejsce bez przewijania: pasek dolny karty kursu / koszyka ustawia --ck-pasek-h w style <html> (i przejście `bottom`),
       treść pod nim zmienia się po interakcji (rozwinięcie, filtr) — pomiar także wtedy */
    if ('MutationObserver' in window) new MutationObserver(planuj).observe(document.documentElement, { attributes: true, attributeFilter: ['style', 'class'] });
    w.addEventListener('transitionend', planuj);
    document.addEventListener('click', function () { setTimeout(planuj, 250); });
    sprawdzOmin();
    var pole = w.querySelector('input'), lista = w.querySelector('.hf-mapa__lista');
    var poz = [].slice.call(w.querySelectorAll('.hf-mapa__poz')), grupy = [].slice.call(w.querySelectorAll('.hf-mapa__grupa'));
    var pusto = w.querySelector('.hf-mapa__pusto');
    var wysokosc = false, zazn = -1;

    /* przewija tylko kontener listy (scrollTop): srodek = pozycja na środku, inaczej „nearest” jak przy strzałkach */
    function przewin(el, srodek) {
      var od = el.getBoundingClientRect().top - lista.getBoundingClientRect().top - lista.clientTop + lista.scrollTop, h = el.offsetHeight;
      if (srodek) lista.scrollTop = Math.max(0, od - (lista.clientHeight - h) / 2);
      else if (od < lista.scrollTop) lista.scrollTop = od;
      else if (od + h > lista.scrollTop + lista.clientHeight) lista.scrollTop = od + h - lista.clientHeight;
    }
    function widoczne() { return poz.filter(function (a) { return !a.hidden && !a.classList.contains('is-brak'); }); }
    function zaznacz(i) {
      var v = widoczne();
      poz.forEach(function (a) { a.classList.remove('is-zazn'); });
      zazn = v.length ? Math.max(0, Math.min(i, v.length - 1)) : -1;
      if (zazn >= 0) { v[zazn].classList.add('is-zazn'); przewin(v[zazn], false); }
    }
    function filtruj() {
      var q = pole.value.trim().toLowerCase();
      poz.forEach(function (a) { a.hidden = q && a.firstChild.firstChild.nodeValue.toLowerCase().indexOf(q) < 0; });   // sama nazwa (bez dopisku dla czytnika)
      grupy.forEach(function (g) {
        var n = g.nextElementSibling, jest = false;
        while (n && !n.classList.contains('hf-mapa__grupa')) { if (n.classList.contains('hf-mapa__poz') && !n.hidden) jest = true; n = n.nextElementSibling; }
        g.hidden = !jest;
      });
      pusto.hidden = poz.some(function (a) { return !a.hidden; });
      if (q) zaznacz(0); else { zazn = -1; poz.forEach(function (a) { a.classList.remove('is-zazn'); }); }
    }
    function otworz(tak) {
      btn.setAttribute('aria-expanded', tak ? 'true' : 'false');
      panel.hidden = !tak;
      w.classList.toggle('is-open', tak);
      if (!tak) return;
      if (!wysokosc) {   /* stała wysokość z 10 pierwszych pozycji (z nagłówkami grup), liczona raz */
        var dzieci = [].slice.call(lista.children), suma = 0, n = 0;
        for (var i = 0; i < dzieci.length && n < 10; i++) { suma += dzieci[i].offsetHeight + parseFloat(getComputedStyle(dzieci[i]).marginTop) + parseFloat(getComputedStyle(dzieci[i]).marginBottom); if (dzieci[i].classList.contains('hf-mapa__poz')) n++; }
        lista.style.height = Math.round(suma) + 'px';
        wysokosc = true;
      }
      var biez = lista.querySelector('[aria-current="page"]');
      if (biez && !biez.hidden) przewin(biez, true);   // bieżąca strona od razu widoczna, bez ręcznego przewijania
      pole.focus({ preventScroll: true });
    }
    btn.addEventListener('click', function () { otworz(panel.hidden); planuj(); });
    pole.addEventListener('input', filtruj);
    pole.addEventListener('keydown', function (e) {
      var v = widoczne();
      if (e.key === 'ArrowDown') { e.preventDefault(); zaznacz(zazn < 0 ? 0 : zazn + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); zaznacz(zazn <= 0 ? 0 : zazn - 1); }
      else if (e.key === 'Enter' && zazn >= 0 && v[zazn]) { e.preventDefault(); location.href = v[zazn].href; }
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) { otworz(false); btn.focus(); } });
    document.addEventListener('pointerdown', function (e) { if (!panel.hidden && !w.contains(e.target)) otworz(false); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', zbuduj); else zbuduj();
})();
