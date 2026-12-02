/* hf-platforma.js — widoki platformy szkoleniowej (platforma_hf.py): stany z ?stan=, slajdy, spis modułów, odpowiedzi, pokaż hasło, wymagania hasła */
document.documentElement.classList.add("pl-js");   /* 27.11 g: bez JS sterowanie odtwarzacza jest stale widoczne (fail-open) */
(function () {
  'use strict';
  var st = new URLSearchParams(location.search).get('stan');
  var bloki = [].slice.call(document.querySelectorAll('[data-pl-stan]'));
  if (st && bloki.some(function (b) { return b.getAttribute('data-pl-stan').split(' ').indexOf(st) !== -1; })) {
    bloki.forEach(function (b) { b.hidden = b.getAttribute('data-pl-stan').split(' ').indexOf(st) === -1; });
    // zagnieżdżone: rodzic widoczny, gdy pokazuje dziecko w tym stanie
    bloki.forEach(function (b) { if (!b.hidden) { var p = b.parentElement && b.parentElement.closest('[data-pl-stan]'); while (p) { p.hidden = false; p = p.parentElement && p.parentElement.closest('[data-pl-stan]'); } } });
  }
  /* slajdy */
  var s = [].slice.call(document.querySelectorAll('[data-pl-slajdy]')).filter(function (x) { return !x.closest('[hidden]'); })[0];
  if (s && document.getElementById('pl-kurs-dane') && (!st || st === 'w-toku')) s = null;   /* 27.11 n: odtwarzacz kursu prowadzi przepływ 1–10 (niżej) */
  if (s) {
    var n = Number(s.getAttribute('data-n')), a = Number(s.getAttribute('data-a')) || 1, licz = s.querySelector('[data-pl-slajd-a]'), nr = s.querySelector('[data-pl-slajd-nr]');
    var tor = s.querySelector('[data-pl-slajd-tor]'), zost = s.querySelector('[data-pl-slajd-zost]');
    var idz = function (d) { a = Math.min(n, Math.max(1, a + d)); licz.textContent = a; if (nr) nr.textContent = 'Slide ' + a;
      s.querySelector('[data-pl-slajd="-1"]').disabled = a === 1;
      if (tor) tor.style.width = Math.round(100 * a / n) + '%';
      if (zost) zost.textContent = a === n ? 'last slide' : (n - a) + ' slides left';
      /* 27.11 m: widoczny tylko bieżący slajd; „Next” na ostatnim slajdzie (albo →) kończy moduł */
      [].forEach.call(s.querySelectorAll('[data-slajd]'), function (x) { x.hidden = Number(x.getAttribute('data-slajd')) !== a; });
      var nx = s.querySelector('[data-pl-slajd="1"]'); if (nx) { var t = a === n ? 'Finish module (→)' : 'Next slide (→)'; nx.setAttribute('data-tip', t); var vh = nx.querySelector('.visually-hidden'); if (vh) vh.textContent = t; } };
    var dalejS = function (d) { if (d > 0 && a === n) { location.href = 'kurs-hf.html?stan=koniec'; return; } idz(d); };
    idz(0);
    s.addEventListener('click', function (ev) { var b = ev.target.closest('[data-pl-slajd]'); if (b) dalejS(Number(b.getAttribute('data-pl-slajd'))); });
    document.addEventListener('keydown', function (ev) { if (ev.target.closest('input, textarea, select')) return; if (ev.key === 'ArrowRight') dalejS(1); if (ev.key === 'ArrowLeft') dalejS(-1); });
    var pel = s.querySelector('[data-pl-pelny]'); if (pel) pel.addEventListener('click', function () { var k = s.querySelector('.pl-slajd__kadr'); if (k.requestFullscreen) k.requestFullscreen(); });
  }
  /* spis modułów (telefon) */
  var bs = document.querySelector('[data-pl-spis]'), spis = document.getElementById('pl-spis');
  if (bs && spis) bs.addEventListener('click', function () { var o = bs.getAttribute('aria-expanded') !== 'true'; bs.setAttribute('aria-expanded', o); spis.classList.toggle('is-otwarty', o); });
  /* pokaż hasło */
  document.querySelectorAll('[data-pl-pokaz]').forEach(function (b) {
    b.addEventListener('click', function () { var i = document.getElementById(b.getAttribute('data-pl-pokaz')), p = i.type === 'password';
      i.type = p ? 'text' : 'password'; b.setAttribute('aria-pressed', p); b.setAttribute('aria-label', p ? 'Hide password' : 'Show password'); });
  });
  /* wymagania hasła na żywo */
  document.querySelectorAll('[data-pl-wym]').forEach(function (i) {
    var lista = document.getElementById(i.getAttribute('aria-describedby'));
    i.addEventListener('input', function () { var v = i.value;
      var ok = { dl: v.length >= 12, lit: /[a-z]/.test(v) && /[A-Z]/.test(v), cyf: /\d/.test(v) };
      Object.keys(ok).forEach(function (k) { var li = lista.querySelector('[data-wym="' + k + '"]'); li.classList.toggle('is-ok', ok[k]); }); });
  });
  /* formularze prototypu: bez wysyłki na serwer */
  document.querySelectorAll('.pl-form').forEach(function (f) { f.addEventListener('submit', function (ev) { ev.preventDefault(); location.href = f.getAttribute('action'); }); });
})();
/* aktywny stan: jego nagłówek strony staje się H1, domyślny schodzi do H2 (jeden H1 w dokumencie) */
(function () {
  var st = new URLSearchParams(location.search).get('stan'); if (!st) return;
  var nowy = document.querySelector('[data-pl-stan]:not([hidden]) h2[data-pl-h1]'), stary = document.querySelector('main h1');
  if (!nowy || !stary || stary.closest('[data-pl-stan]:not([hidden])')) return;
  var zamien = function (el, tag) { var n = document.createElement(tag); [].slice.call(el.attributes).forEach(function (a) { n.setAttribute(a.name, a.value); }); n.innerHTML = el.innerHTML; el.replaceWith(n); return n; };
  zamien(stary, 'h2').setAttribute('data-pl-h1', ''); zamien(nowy, 'h1').removeAttribute('data-pl-h1');
})();
/* 27.11 c: skróty klawiszowe kursu, autostart następnego modułu, e-mail z logowania do „Forgot password” */
(function () {
  var widoczny = function (sel) { return [].slice.call(document.querySelectorAll(sel)).filter(function (x) { return !x.closest('[hidden]'); })[0]; };
  var wPolu = function (t) { return t.closest && t.closest('input, textarea, select, [contenteditable="true"]'); };
  var dalej = widoczny('[data-pl-dalej]'), auto = widoczny('[data-pl-auto]'), czas = null;
  var stop = function () { if (czas) { clearInterval(czas); czas = null; } if (auto) auto.hidden = true; };
  if (auto && dalej) {
    var s = Number(auto.getAttribute('data-s')), lic = auto.querySelector('[data-pl-auto-s]');
    czas = setInterval(function () { if (document.hidden) return; s -= 1; lic.textContent = s; if (s <= 0) { stop(); location.href = dalej.getAttribute('href'); } }, 1000);
    auto.querySelector('[data-pl-auto-stop]').addEventListener('click', function () { stop(); dalej.focus(); });
    ['pointerdown', 'scroll'].forEach(function (ev) { window.addEventListener(ev, function (e) { if (!e.target.closest || !e.target.closest('[data-pl-dalej]')) stop(); }, { once: true, passive: true }); });
  }
  var pow = widoczny('[data-pl-powtorz]');
  if (pow) pow.addEventListener('click', function () { stop(); location.href = 'kurs-hf.html'; });
  document.addEventListener('keydown', function (ev) {
    if (ev.metaKey || ev.ctrlKey || ev.altKey || wPolu(ev.target)) return;
    var k = ev.key, nainter = ev.target.closest && ev.target.closest('a, button, summary');
    if (k === 'Enter' && dalej && !nainter) { ev.preventDefault(); stop(); location.href = dalej.getAttribute('href'); }
    else if ((k === 'r' || k === 'R') && pow) { stop(); pow.click(); }
    else if (k === 'f' || k === 'F') { var p = widoczny('[data-pl-pelny]'); if (p) p.click(); }
    else if (k === 'm' || k === 'M') { var m = widoczny('[data-pl-moduly]'); if (m) { m.open = !m.open; if (m.open) m.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } }
    else if (k === '?') { var sk = widoczny('[data-pl-panel][aria-keyshortcuts="?"]'); if (sk) sk.click(); }
    else if (k === 'Escape') stop();
  });
  /* e-mail wpisany przy logowaniu → pole w „Reset your password” (sessionStorage, nie adres URL) */
  var zap = document.querySelector('[data-pl-zapom]'), login = document.getElementById('login');
  if (zap && login) zap.addEventListener('click', function () { try { var v = login.value.trim(); if (/@/.test(v)) sessionStorage.setItem('pl-email', v); else sessionStorage.removeItem('pl-email'); } catch (e) {} });
  var e3 = document.getElementById('email3');
  if (e3 && !document.querySelector('[data-pl-stan~="reset"]').hidden) { try { var z = sessionStorage.getItem('pl-email'); if (z) { e3.value = z; } } catch (e) {} }
})();

/* 27.11 d: panele pod paskiem odtwarzacza (tekst slajdu, skróty) – jeden otwarty naraz, Esc zamyka */
(function () {
  var przyciski = [].slice.call(document.querySelectorAll('[data-pl-panel]'));
  var zamknij = function (b) { b.setAttribute('aria-expanded', 'false'); document.getElementById(b.getAttribute('aria-controls')).hidden = true; };
  przyciski.forEach(function (b) {
    b.addEventListener('click', function () {
      var otw = b.getAttribute('aria-expanded') !== 'true';
      przyciski.forEach(function (x) { if (x !== b) zamknij(x); });
      b.setAttribute('aria-expanded', String(otw)); document.getElementById(b.getAttribute('aria-controls')).hidden = !otw;
    });
  });
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') przyciski.forEach(zamknij); });
})();
/* 27.11 e: sterowanie na slajdzie jak w odtwarzaczu wideo – widoczne przy ruchu myszy / fokusie / dotknięciu, znika po 2,5 s bezczynności */
(function () {
  [].slice.call(document.querySelectorAll('[data-pl-kadr]')).forEach(function (k) {
    var t = null;
    var pokaz = function () { k.classList.add('is-ui'); clearTimeout(t); t = setTimeout(function () { if (!k.matches(':focus-within') && !k.querySelector('.pl-ster:hover')) k.classList.remove('is-ui'); }, 2500); };
    k.addEventListener('pointermove', pokaz);
    k.addEventListener('pointerdown', pokaz);
    k.addEventListener('focusin', pokaz);
    k.addEventListener('pointerleave', function () { clearTimeout(t); if (!k.matches(':focus-within')) k.classList.remove('is-ui'); });
    document.addEventListener('keydown', function (ev) { if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') pokaz(); });
  });
})();
/* 27.11 i: kalendarz dopasowany do urządzenia – pierwszy z podpisem, pozostałe jako ikony z dymkiem */
(function () {
  var k = document.querySelector('[data-pl-kal]'); if (!k) return;
  var ua = navigator.userAgent, plat = (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || '';
  var naj = /iPhone|iPad|iPod|Macintosh|Mac OS X/i.test(ua + plat) ? 'apple' : (/Android/i.test(ua) ? 'google' : (/Win/i.test(plat + ua) ? 'microsoft' : 'google'));
  var b = k.querySelector('[data-kal="' + naj + '"]'); if (b) { k.insertBefore(b, k.firstChild); b.classList.add('is-glowny'); }
  k.classList.add('is-dopasowany');
})();
/* 27.11 k: okno edycji danych do certyfikatu na stronie egzaminu – zapis podmienia dane w ramie (prototyp) */
(function () {
  var f = document.querySelector('[data-pl-dane-f]'); if (!f) return;
  f.addEventListener('submit', function (ev) {
    ev.preventDefault(); ev.stopImmediatePropagation();
    var v = function (id) { return document.getElementById(id).value.trim(); }, puste = ['d-imie', 'd-data', 'd-miasto', 'd-kraj'].filter(function (id) { return !v(id); });
    if (puste.length) { document.getElementById(puste[0]).focus(); return; }
    var d = new Date(v('d-data') + 'T00:00:00'), mies = ['January','February','March','April','May','June','July','August','September','October','November','December'];
    document.querySelector('[data-pl-d="imie"]').textContent = v('d-imie');
    document.querySelector('[data-pl-d="ur"]').textContent = d.getDate() + ' ' + mies[d.getMonth()] + ' ' + d.getFullYear() + ', ' + v('d-miasto') + ', ' + v('d-kraj');
    var dlg = f.closest('dialog'); if (dlg && dlg.open) dlg.close();
    var b = document.querySelector('[data-hf-okno="okno-dane"]'); if (b) b.focus();
  }, true);
})();

/* 27.11 m: przepływ egzaminu (prototyp) – pytania po kolei, odpowiedzi w sessionStorage, odliczanie, przegląd, wynik */
(function () {
  var KL = 'pl-egzamin', CZ = 'pl-egzamin-start', LIMIT = 30 * 60;
  var czytaj = function () { try { return JSON.parse(sessionStorage.getItem(KL)) || {}; } catch (e) { return {}; } };
  var zapisz = function (o) { try { sessionStorage.setItem(KL, JSON.stringify(o)); } catch (e) {} };
  var st = new URLSearchParams(location.search).get('stan');
  var f = document.querySelector('[data-pl-egz]');
  var n = f ? Number(f.getAttribute('data-n')) : 5;
  var wynikuj = function () {
    var ok = (f || document.querySelector('[data-pl-egz]')).getAttribute('data-ok').split(','), odp = czytaj(), dobre = 0;
    ok.forEach(function (o, i) { if (odp[i + 1] === o) dobre += 1; });
    var proc = Math.round(100 * dobre / ok.length), prog = Number((f || document.querySelector('[data-pl-egz]')).getAttribute('data-prog'));
    try { sessionStorage.setItem('pl-wynik', JSON.stringify({ proc: proc, dobre: dobre, z: ok.length, t: Date.now() })); sessionStorage.removeItem(KL); sessionStorage.removeItem(CZ); } catch (e) {}
    location.href = 'wynik-hf.html?stan=' + (proc >= prog ? 'zdany' : 'niezdany');
  };
  /* czas */
  var czasEl = document.querySelector('[data-pl-czas]');
  if (czasEl && (st === 'pytanie' || st === 'przeglad')) {
    var start; try { start = Number(sessionStorage.getItem(CZ)); if (!start) { start = Date.now(); sessionStorage.setItem(CZ, String(start)); } } catch (e) { start = Date.now(); }
    var tik = function () { var r = Math.max(0, LIMIT - Math.floor((Date.now() - start) / 1000)); czasEl.textContent = Math.floor(r / 60) + ':' + ('0' + r % 60).slice(-2); if (r === 0 && f) wynikuj(); };
    tik(); setInterval(tik, 1000);
  }
  if (f && st === 'pytanie') {
    var akt = Number((location.hash.match(/^#p(\d+)$/) || [])[1]) || 1;
    window.addEventListener('hashchange', function () { var h = Number((location.hash.match(/^#p(\d+)$/) || [])[1]); if (h) { akt = h; pokaz(); } });
    var odp = czytaj();
    [].forEach.call(f.querySelectorAll('input[type="radio"]'), function (r) { var k = r.name.slice(1); if (odp[k] === r.value) r.checked = true;
      r.addEventListener('change', function () { var o = czytaj(); o[k] = r.value; zapisz(o); }); });
    var pokaz = function () {
      [].forEach.call(f.querySelectorAll('[data-pyt]'), function (x) { x.hidden = Number(x.getAttribute('data-pyt')) !== akt; });
      document.querySelector('[data-pl-nr]').textContent = akt;
      document.querySelector('[data-pl-pyt-tor]').style.width = Math.round(100 * akt / n) + '%';
      f.querySelector('[data-pl-pyt="-1"]').style.visibility = akt === 1 ? 'hidden' : 'visible';
      f.querySelector('[data-pl-dalej-t]').textContent = akt === n ? 'Review answers' : 'Next question';
      history.replaceState(null, '', '?stan=pytanie#p' + akt);
      var q = f.querySelector('[data-pyt="' + akt + '"] legend'); if (q && document.activeElement && document.activeElement !== document.body) { q.setAttribute('tabindex', '-1'); q.focus({ preventScroll: true }); }
    };
    f.addEventListener('click', function (ev) { var b = ev.target.closest('[data-pl-pyt]'); if (!b) return; var d = Number(b.getAttribute('data-pl-pyt'));
      if (d > 0 && akt === n) { location.href = 'egzamin-hf.html?stan=przeglad'; return; } akt = Math.min(n, Math.max(1, akt + d)); pokaz(); scrollTo(0, 0); });
    f.addEventListener('submit', function (ev) { ev.preventDefault(); });
    pokaz();
  }
  /* przegląd */
  if (st === 'przeglad') {
    var o = czytaj(), brak = [];
    [].forEach.call(document.querySelectorAll('[data-pl-idz]'), function (a) { var k = a.getAttribute('data-pl-idz'), jest = o[k] !== undefined;
      a.classList.toggle('is-ok', jest); a.classList.toggle('is-brak', !jest); a.setAttribute('aria-label', 'Question ' + k + ', ' + (jest ? 'answered' : 'no answer')); if (!jest) brak.push(k); });
    var ile = document.querySelector('[data-pl-ile]'); if (ile) ile.textContent = (n - brak.length) + ' of ' + n;
    var bt = document.querySelector('[data-pl-brak]'); if (bt) bt.textContent = brak.length ? (brak.length === 1 ? '1 question has no answer.' : brak.length + ' questions have no answer.') : 'All questions are answered.';
    var wr = document.querySelector('a[data-pl-wroc]'); if (wr) { wr.href = 'egzamin-hf.html?stan=pytanie#p' + (brak[0] || 1); wr.querySelector('span').textContent = brak.length ? 'Back to question ' + brak[0] : 'Back to the questions'; }
    var ws = document.querySelector('a[data-pl-wyslij]'); if (ws) ws.addEventListener('click', function (ev) { ev.preventDefault();
      if (brak.length && !confirm(brak.length + (brak.length === 1 ? ' question has' : ' questions have') + ' no answer. Submit anyway?')) return; wynikuj(); });
  }
  /* wynik: procent z przeglądarki */
  var w; try { w = JSON.parse(sessionStorage.getItem('pl-wynik')); } catch (e) {}
  if (w) {
    var ring = document.querySelector('[data-pl-stan="zdany"] [data-pl-ring]'); if (ring && st !== 'niezdany') { ring.style.setProperty('--p', w.proc); ring.querySelector('b').textContent = w.proc + '%'; ring.setAttribute('aria-label', 'Your score ' + w.proc + '%'); }
    var wn = document.querySelector('[data-pl-wynik]'); if (wn && st === 'niezdany') wn.textContent = w.proc + '%'; var rn = document.querySelector('[data-pl-ring-nie]'); if (rn && st === 'niezdany') { rn.style.setProperty('--p', w.proc); rn.setAttribute('aria-label', 'Your score ' + w.proc + '%'); }
  }
})();

/* 27.11 n: przepływ kursu – moduły 1–10, slajdy, koniec modułu, mikroanimacje postępu (medal, segment, ✓) */
(function () {
  var el = document.getElementById('pl-kurs-dane'); if (!el) return;
  var st = new URLSearchParams(location.search).get('stan'); if (st && st !== 'w-toku') return;
  var D = JSON.parse(el.textContent), N = D.mod.length, KEY = 'pl-kurs', IK = D.ik;
  var S = (function () { try { return JSON.parse(sessionStorage.getItem(KEY)); } catch (e) { return null; } })() || { done: 6, cur: 6, slide: 2 };
  var zapisz = function () { try { sessionStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
  var q = function (sel, r) { return (r || document).querySelector(sel); }, qa = function (sel, r) { return [].slice.call((r || document).querySelectorAll(sel)); };
  var gra = q('[data-pl-stan~="w-toku"] #modul'), sekcja = gra && gra.parentNode, karta = q('#postep [data-pl-stan="w-toku"]'), lista = q('#moduly [data-pl-stan~="w-toku"]');
  if (!gra) return;
  var fin = null, czas = null, ruch = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  var zdanie = function (d) { var z = N - d;
    if (z === 0) return '<b>All modules done</b> – one step to your certificate: the final exam.';
    if (z <= 3) return '<b>Almost there</b> – ' + z + (z === 1 ? ' module' : ' modules') + ' to the final exam.';
    if (d === 0) return '<b>Your account is ready</b> – ' + N + ' modules to the final exam.';
    return (d * 2 > N ? '<b>More than halfway</b> – ' : '') + z + ' modules to the final exam.'; };
  var postep = function (nowy) {
    if (karta) {
      var seg = qa('.pl-cel__seg li', karta);
      seg.forEach(function (li, i) { if (i >= 2 && i < 2 + N) li.classList.toggle('is-zrobiony', i - 2 < S.done); li.classList.remove('is-nowy'); });
      if (nowy && seg[1 + S.done]) { void seg[1 + S.done].offsetWidth; seg[1 + S.done].classList.add('is-nowy'); }
      var t = q('.pl-cel__t', karta); if (t) t.innerHTML = zdanie(S.done);
      var pd = q('.pl-cel__podp span', karta); if (pd) pd.textContent = S.done + ' of ' + N + ' modules';
      var med = q('.pl-cel__meta', karta); if (med) { if (nowy && ruch) { med.classList.remove('is-puls'); void med.offsetWidth; med.classList.add('is-puls'); } }
      var eh = q('.pl-kkarta__st span', karta); if (eh) eh.textContent = S.done >= N ? 'Final exam ready to take' : 'Final exam unlocks after Module ' + N;
      q('.pl-cel__seg', karta).setAttribute('aria-label', (S.done + 2) + ' of ' + (N + 3) + ' steps to the certificate completed');
    }
    if (lista) {
      qa('.pl-mod', lista).forEach(function (li, i) { var stn = i < S.done ? 'z' : (i === S.cur && S.done < N ? 'b' : '');
        li.className = 'pl-mod' + (stn === 'z' ? ' is-zrobiony' : stn === 'b' ? ' is-biezacy' : '');
        var ik = q('.pl-mod__st', li); if (ik) ik.innerHTML = stn === 'z' ? IK['check-circle'] : stn === 'b' ? IK.play : IK.circle;
        var a = q('a', li); a.setAttribute('data-mod', i); });
      var b = q('.pl-akord__s b', lista); if (b) b.textContent = S.done + '/' + N;
    }
  };
  /* odtwarzacz */
  var obraz = q('.pl-slajd__obraz', gra), tor = q('[data-pl-slajd-tor]', gra), licz = q('[data-pl-slajd-a]', gra), ln = q('[data-pl-slajd-n]', gra), mn = q('[data-pl-meta-n]', gra);
  var odtworz = function () {
    var m = D.mod[S.cur], n = m.sl.length; S.slide = Math.min(Math.max(1, S.slide), n);
    q('.pl-odtw__gl--pod .pl-nad', gra).textContent = 'Module ' + (S.cur + 1) + ' of ' + N;
    q('.pl-odtw__h', gra).textContent = m.t;
    if (mn) mn.textContent = n; if (ln) ln.textContent = n;
    obraz.innerHTML = m.sl.map(function (h, i) { return '<div class="pl-ex" data-slajd="' + (i + 1) + '"' + (i + 1 === S.slide ? '' : ' hidden') + '>' + h + '</div>'; }).join('');
    slajd(0);
  };
  var slajd = function (d) {
    var n = D.mod[S.cur].sl.length;
    if (d > 0 && S.slide === n) { koniecModulu(); return; }
    S.slide = Math.min(n, Math.max(1, S.slide + d)); zapisz();
    qa('[data-slajd]', obraz).forEach(function (x) { x.hidden = Number(x.getAttribute('data-slajd')) !== S.slide; });
    licz.textContent = S.slide; tor.style.width = Math.round(100 * S.slide / n) + '%';
    q('[data-pl-slajd="-1"]', gra).disabled = S.slide === 1;
    var nx = q('[data-pl-slajd="1"]', gra), t = S.slide === n ? 'Finish module (→)' : 'Next slide (→)'; nx.setAttribute('data-tip', t); q('.visually-hidden', nx).textContent = t;
  };
  gra.addEventListener('click', function (ev) { var b = ev.target.closest('[data-pl-slajd]'); if (b) slajd(Number(b.getAttribute('data-pl-slajd')));
    var p = ev.target.closest('[data-pl-pelny]'); if (p) { var k = q('.pl-slajd__kadr', gra); if (k.requestFullscreen) k.requestFullscreen(); } });
  /* koniec modułu */
  var stop = function () { if (czas) { clearInterval(czas); czas = null; } var a = fin && q('[data-pl-auto]', fin); if (a) a.hidden = true; };
  var start = function (i) { stop(); if (fin) { fin.remove(); fin = null; } S.cur = i; S.slide = 1; zapisz(); gra.hidden = false; postep(false); odtworz(); q('.pl-odtw__h', gra).setAttribute('tabindex', '-1'); q('.pl-odtw__h', gra).focus({ preventScroll: true }); };
  var koniecModulu = function () {
    var nr = S.cur + 1, nowy = S.cur >= S.done; if (nowy) S.done = S.cur + 1; zapisz();
    var z = N - S.done, nast = S.done < N ? S.done : -1;
    var seg = ''; for (var i = 0; i < N; i++) seg += '<i class="' + (i < S.done ? 'is-z' : '') + (nowy && i === S.done - 1 ? ' is-nowy' : '') + '"></i>';
    fin = document.createElement('div'); fin.className = 'pl-odtw hf-pan pl-odtw--fin';
    fin.innerHTML = '<div class="pl-fin"><div class="pl-fin__l"><span class="pl-koniec__ik">' + IK.check + '</span>'
      + '<p class="pl-fin__t">' + (z ? 'Great pace!' : 'All modules done!') + '</p><p class="pl-fin__o">' + (z ? z + (z === 1 ? ' module' : ' modules') + ' to go before the exam.' : 'You are ready for the final exam.') + '</p>'
      + '<div class="pl-fin__pas" role="img" aria-label="' + S.done + ' of ' + N + ' modules completed"><span class="pl-fin__seg">' + seg + '</span><b>' + S.done + '/' + N + '</b></div>'
      + '<button type="button" class="pl-fin__pow" data-pl-pow aria-keyshortcuts="R">' + IK['refresh-double'] + '<span>Replay Module ' + nr + '</span><kbd>R</kbd></button></div>'
      + '<div class="pl-fin__p"><p class="pl-fin__et">Up next</p><div class="pl-fin__kadr" aria-hidden="true"><span>' + (nast >= 0 ? 'Module ' + (nast + 1) : 'Final exam') + '</span></div>'
      + '<p class="pl-fin__nast"><b>' + (nast >= 0 ? 'Module ' + (nast + 1) + '</b> · ' + D.mod[nast].t : 'Final exam</b> · pass mark ' + D.prog + '%') + '</p>'
      + '<div class="pl-fin__btn"><a class="hf-btn hf-btn--glowny" href="' + (nast >= 0 ? '#modul' : 'egzamin-hf.html') + '" data-pl-dalej2><span>' + (nast >= 0 ? 'Start Module ' + (nast + 1) : 'Go to the exam') + '</span></a>'
      + '<span class="pl-fin__kbd">or press <kbd>Enter</kbd></span></div>'
      + (nast >= 0 ? '<p class="pl-fin__auto" data-pl-auto role="status">Starting automatically in <b data-pl-auto-s>10</b> s · <button type="button" class="pl-tekstbtn" data-pl-auto-stop>Cancel</button></p>' : '')
      + '</div></div>';
    gra.hidden = true; sekcja.insertBefore(fin, gra);
    postep(nowy);
    var h = q('.pl-fin__t', fin); h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true });
    q('[data-pl-pow]', fin).addEventListener('click', function () { start(nr - 1); });
    q('[data-pl-dalej2]', fin).addEventListener('click', function (ev) { if (nast >= 0) { ev.preventDefault(); start(nast); } });
    if (nast >= 0) { var s = 10, b = q('[data-pl-auto-s]', fin);
      czas = setInterval(function () { if (document.hidden) return; s -= 1; b.textContent = s; if (s <= 0) start(nast); }, 1000);
      q('[data-pl-auto-stop]', fin).addEventListener('click', stop); }
  };
  document.addEventListener('keydown', function (ev) {
    if (ev.metaKey || ev.ctrlKey || ev.altKey || (ev.target.closest && ev.target.closest('input, textarea, select'))) return;
    if (fin) { if (ev.key === 'Enter' && !(ev.target.closest && ev.target.closest('a, button, summary'))) { ev.preventDefault(); q('[data-pl-dalej2]', fin).click(); }
      else if (ev.key === 'r' || ev.key === 'R') q('[data-pl-pow]', fin).click(); else if (ev.key === 'Escape') stop(); return; }
    if (ev.key === 'ArrowRight') slajd(1); else if (ev.key === 'ArrowLeft') slajd(-1);
  });
  if (lista) lista.addEventListener('click', function (ev) { var a = ev.target.closest('a[data-mod]'); if (!a) return; var i = Number(a.getAttribute('data-mod')); if (i > S.done) return; ev.preventDefault(); start(i); gra.scrollIntoView({ block: 'start', behavior: 'smooth' }); });
  postep(false); odtworz();
})();
/* 27.11 n (user: „ABCD też z klawiatury”): egzamin – A–D albo 1–4 wybiera odpowiedź w bieżącym pytaniu, Enter = dalej */
(function () {
  var f = document.querySelector('[data-pl-egz]'); if (!f || new URLSearchParams(location.search).get('stan') !== 'pytanie') return;
  document.addEventListener('keydown', function (ev) {
    if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
    var fs = f.querySelector('[data-pyt]:not([hidden])'); if (!fs) return;
    var k = ev.key.toUpperCase(), i = 'ABCD'.indexOf(k); if (i < 0 && /^[1-4]$/.test(k)) i = Number(k) - 1;
    if (i >= 0 && k.length === 1) { var r = fs.querySelectorAll('input[type="radio"]')[i]; if (r) { r.checked = true; r.dispatchEvent(new Event('change', { bubbles: true })); r.focus({ preventScroll: true }); ev.preventDefault(); } }
    else if (ev.key === 'Enter' && !(ev.target.closest && ev.target.closest('a, button'))) { ev.preventDefault(); f.querySelector('[data-pl-pyt="1"]').click(); }
  });
})();

/* 27.11 q: wynik niezdany – termin następnego podejścia (czas wysłania + 24 h), liczba dni, „Retake the exam” aktywny dopiero od terminu */
(function () {
  var r = document.querySelector('[data-pl-retake]'); if (!r) return;
  var w; try { w = JSON.parse(sessionStorage.getItem('pl-wynik')); } catch (e) {}
  var od = new Date(((w && w.t) || Date.now()) + 24 * 3600 * 1000);
  var dd = function (x) { return ('0' + x).slice(-2); }, tekst = dd(od.getDate()) + '.' + dd(od.getMonth() + 1) + '.' + od.getFullYear() + ', ' + dd(od.getHours()) + ':' + dd(od.getMinutes());
  var t = document.querySelector('[data-pl-termin]'), za = document.querySelector('[data-pl-za]');
  var odswiez = function () {
    var ms = od - Date.now(), dni = Math.ceil(ms / 86400000);
    if (t) t.textContent = tekst;
    if (ms <= 0) { r.classList.remove('is-off'); r.removeAttribute('aria-disabled'); r.setAttribute('href', 'egzamin-hf.html'); r.removeAttribute('data-tip'); if (za) za.textContent = '· available now'; return true; }
    if (za) za.textContent = '· in ' + dni + (dni === 1 ? ' day' : ' days');
    r.setAttribute('data-tip', 'Available from ' + tekst);
  };
  if (!odswiez()) { var iv = setInterval(function () { if (odswiez()) clearInterval(iv); }, 60000); }
  r.addEventListener('click', function (ev) { if (r.classList.contains('is-off')) ev.preventDefault(); });
})();
