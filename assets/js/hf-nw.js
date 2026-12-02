/* hf-nw.js — 30.10 e (Przeglądarki, KONCEPCJA 635 — decyzja D14 B: „Poprawić też w skryptach prototypu i rozszerzyć wzór nazwisk”).
   Ten sam wzór co hf.nierozdzielne (_narzedzia/hf.py, _NW_ZRODLO): oznaczenia typów i silników, Part-145, on-wing, e-learning, kod pocztowy,
   nazwiska — w <span class="hf-nw"> (white-space: nowrap; NHG nie ma U+2011), lista po „/” z <wbr> po ukośniku. Tekst (textContent, Ctrl+F,
   kopiowanie, wyszukiwarki) bez zmian. Kontekst osoby (klasa przodka z członem osoba/os/imie/autor/kto/opinia/zespol…) — także nazwiska
   dwuczłonowe dowolnego kształtu („Smith-Jones”, „García-López”), poza nim nie („Bolt-Shoulder” w capability).
   WZOR = hf.nw_wzor_js() — kopia; zgodność pilnuje _narzedzia/test-nw-wzor.js (ten sam wynik co Python na tekstach wszystkich stron).
   • HFnw.html(tekst, zakresyMark?, osoby?) → HTML (escapowany) z .hf-nw, <wbr> i <mark> (podświetlenie wyszukiwarek: hf-listy.js, hf-capability.js);
   • HFnw.owin(korzen) → owija tekst w drzewie (pomija script/style/textarea/option/svg/title i to, co już w .hf-nw);
   • MutationObserver na <body>: tekst wstawiony skryptem (karta typu ?poz=, warianty kalendarza sl-terminy-war, wyniki wyszukiwania i każde inne
     miejsce) owijany po wstawieniu. Landing v3 (html.v3) bez zmian — jak w hf.py. */
(function () {
  'use strict';
  var de = document.documentElement;
  if (de.classList.contains('v3')) return;
  var WZOR = String.raw`(?<![\p{L}\p{N}_\u2011-])(?:Part-(?:[0-9]+[A-Z]?|CAMO|M|ML|CAO|FCL|MED|ORA|NCO|SPO|IS)(?![\p{L}\p{N}_])|[Oo](?:n|ff)-wing(?![\p{L}\p{N}_])|[Ee]-learning[\p{L}\p{N}_]*|2-REG(?![\p{L}\p{N}_])|(?:^|(?<=,[ \u00a0]))\s*\d{2}-\d{3}[ \u00a0][A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż][\p{L}\p{N}_-]*|(?:B?7[0-9]7|A[23][0-9]0|1[79][05])-\d{1,3}[A-Z]{0,2}(?:/\d{1,3}[A-Z]{0,2})*(?![\p{L}\p{N}_-])|(?:ATR|Dash|MAX)[ \u00a0]\d{1,2}-\d{3}(?:/\d{3})*(?![\p{L}\p{N}_-])|(?:CFM56|LEAP|CF34|CF6|GEnx|GE90|PW\d{3,4}G?|V2500|TFE731|RB211|AE3007|PT6[A-Z]?|TPE331)-[0-9A-Z]{1,4}(?:-[0-9A-Z]{1,4})?(?:/[0-9A-Z]{1,4})*(?![\p{L}\p{N}_-])|(?:E1[79]\d|E2\d{2})-E\d(?![\p{L}\p{N}_-])|(?:EMB|ERJ|CRJ|DHC|MD|DC|CN|PC|C|S|T)-\d{1,3}[A-Z]?(?:-\d{2,3}[A-Z]?)*(?:/\d{2,3})*(?![\p{L}\p{N}_-])|Rolls-Royce(?![\p{L}\p{N}_-])|[A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż]*(?:sk|ck|dzk|ck)[aiy]-[A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż]+(?![\p{L}\p{N}_-])|[A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż]*(?:wicz|czyk|wna|owa|ak|ek|ik|uk|yk)-[A-ZĄĆĘŁŃÓŚŹŻ][a-ząćęłńóśźż]+(?![\p{L}\p{N}_-]))`;
  var NW = 'hf-nw';
  var OSOBY = { osoba: 1, osoby: 1, os: 1, imie: 1, autor: 1, autorzy: 1, kto: 1, opinia: 1, opinie: 1, zespol: 1 };
  var POMIN = /^(SCRIPT|STYLE|TEXTAREA|OPTION|TITLE|NOSCRIPT|TEMPLATE)$/;
  var reW, reN;
  try { reW = new RegExp(WZOR, 'gu'); reN = /(?<![\p{L}\p{N}_‑-])\p{L}{2,}(?:-\p{L}{2,})+(?![\p{L}\p{N}_-])/gu; } catch (e) { return; }   // stara przeglądarka bez lookbehind / \p{}
  var reCzlon = /^\p{Lu}\p{Ll}+$/u;

  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function nazwiskoOk(t) { return t.split('-').every(function (c) { return reCzlon.test(c); }); }
  function wOsobie(el) {
    for (; el && el.nodeType === 1; el = el.parentElement) {
      var k = el.getAttribute('class');
      if (k && k.split(/[\s_-]+/).some(function (c) { return OSOBY[c]; })) return true;
    }
    return false;
  }
  /* odcinki [od, do] w .hf-nw i pozycje <wbr> (po indeksie) dla tekstu */
  function odcinki(t, osoby) {
    var nw = [], wbr = {}, m, zajete = [];
    if (osoby) {
      reN.lastIndex = 0;
      while ((m = reN.exec(t))) if (nazwiskoOk(m[0])) { nw.push([m.index, m.index + m[0].length]); zajete.push([m.index, m.index + m[0].length]); }
    }
    reW.lastIndex = 0;
    while ((m = reW.exec(t))) {
      var s = m.index, e = s + m[0].length;
      if (!m[0].length) { reW.lastIndex++; continue; }
      if (zajete.some(function (z) { return s < z[1] && e > z[0]; })) continue;
      var sl = m[0].indexOf('/');
      if (sl < 0) { nw.push([s, e]); continue; }
      nw.push([s, s + sl]);
      for (var i = s + sl; i < e; i++) if (t[i] === '/') wbr[i] = 1;
    }
    return { nw: nw, wbr: wbr };
  }
  function wZakresie(z, i) { for (var k = 0; k < z.length; k++) if (i >= z[k][0] && i < z[k][1]) return true; return false; }
  /* HTML z .hf-nw, <wbr> i <mark>; <mark> nie przecina granicy .hf-nw (zamykany i otwierany ponownie) */
  function html(t, marki, osoby) {
    var o = odcinki(t, osoby), mk = marki || [], out = '', wNw = false, wMk = false;
    for (var i = 0; i <= t.length; i++) {
      var chceNw = i < t.length && wZakresie(o.nw, i), chceMk = i < t.length && wZakresie(mk, i);
      if (wMk && (!chceMk || chceNw !== wNw)) { out += '</mark>'; wMk = false; }
      if (wNw && !chceNw) { out += '</span>'; wNw = false; }
      if (!wNw && chceNw) { out += '<span class="' + NW + '">'; wNw = true; }
      if (!wMk && chceMk) { out += '<mark>'; wMk = true; }
      if (i < t.length) { out += esc(t[i]); if (o.wbr[i]) out += '<wbr>'; }
    }
    return out;
  }
  function pomijany(el) {
    for (; el && el.nodeType === 1; el = el.parentElement) {
      if (POMIN.test(el.tagName) || el.namespaceURI === 'http://www.w3.org/2000/svg' || el.classList.contains(NW) || el.isContentEditable) return true;
      if (el.classList.contains('visually-hidden') || el.classList.contains('sr-only')) return true;   // tekst tylko dla czytnika — jak hf.py (_NW_UKRYTE)
    }
    return false;
  }
  function owinWezel(n) {
    var t = n.nodeValue;
    if (!t || !/-/.test(t) || !n.parentNode || pomijany(n.parentNode)) return;
    var osoby = wOsobie(n.parentNode), o = odcinki(t, osoby);
    if (!o.nw.length) return;
    var tpl = document.createElement('template');
    tpl.innerHTML = html(t, null, osoby);
    n.parentNode.replaceChild(tpl.content, n);
  }
  function owin(korzen) {
    if (!korzen) return;
    if (korzen.nodeType === 3) { owinWezel(korzen); return; }
    if (korzen.nodeType !== 1 && korzen.nodeType !== 11) return;
    if (korzen.nodeType === 1 && pomijany(korzen)) return;
    var tw = document.createTreeWalker(korzen, NodeFilter.SHOW_TEXT), lista = [];
    for (var x = tw.nextNode(); x; x = tw.nextNode()) lista.push(x);
    lista.forEach(owinWezel);
  }
  window.HFnw = { html: html, owin: owin, wOsobie: wOsobie };

  if (!window.MutationObserver) return;
  var kolejka = [], zaplanowane = false;
  function przetworz() {
    zaplanowane = false;
    var q = kolejka; kolejka = [];
    q.forEach(function (n) { if (n.isConnected) owin(n); });
    obs.takeRecords();   // własne podmiany węzłów — nic nowego do owinięcia
  }
  var obs = new MutationObserver(function (rek) {
    rek.forEach(function (r) {
      if (r.type === 'characterData') kolejka.push(r.target);
      else for (var i = 0; i < r.addedNodes.length; i++) kolejka.push(r.addedNodes[i]);
    });
    if (kolejka.length && !zaplanowane) { zaplanowane = true; (window.queueMicrotask || setTimeout)(przetworz); }
  });
  /* start: raz cała strona — skrypty w treści (np. ?terminy= podmienia #kalendarz na wariant z JSON) działają przed tym plikiem (defer);
     tekst z serwera jest już owinięty (hf.nierozdzielne), więc to tylko dogonienie wstawek sprzed startu obserwatora */
  function start() { owin(document.body); obs.observe(document.body, { childList: true, subtree: true, characterData: true }); }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
