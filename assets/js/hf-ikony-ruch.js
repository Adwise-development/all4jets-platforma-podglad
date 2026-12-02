/* hf-ikony-ruch.js — wspólny ruch ikon liniowych (runda 27.10 c, agent „Ikony”). Wdrożenie propozycji 27.10 b
   (propozycje-2710b-ikony-miejsca.html — „Ok wszystkie”) i propozycji A z propozycje-2710-kariera-ikony.html (Kariera #wartosci).
   Dane geometrii (blok DANE niżej) generuje _narzedzia/ikony_ruch_hf.py z hf.IKONY — logika poniżej pisana ręcznie.

   • Markup stron się nie zmienia: ikona rozpoznana po geometrii (atrybuty d jej <path>) dostaje wnętrze rozbite na części (ta sama
     geometria — wygląd bez zmian), dopiero gdy jest potrzebne (klik / wybór / zakładka: przy pierwszym zdarzeniu; stany i wejście w widok:
     przy starcie). Stan spoczynku części = atrybuty SVG (pathLength = 1, wzór kreski 1 / 1,5), bez osobnego arkusza.
   • Ruch (skill animate + emil-design-eng): Web Animations API, tylko transform i stroke-dashoffset (bez opacity, bez zmian układu —
     ruch w obrysie ikony), raz na zdarzenie (trwająca animacja nie startuje od nowa), pojedynczy ruch 260–520 ms, krzywe = tokeny motywu
     --hf-ease (odpowiedź na zdarzenie) i --hf-ease-ruch (tam i z powrotem / po torze). Wyjątek: „+” licznika miejsc — przejście CSS
     (klikany seriami: przejście przejmuje ruch od bieżącego kąta, klatki kluczowe zaczynałyby od zera).
   • Wyzwalacze (MIEJSCA niżej): klik (Pobierz PDF, Kopiuj, „+”), stan (ptaszek / okrąg rysują się, gdy potwierdzenie się pokaże — także
     po ponownym otwarciu okna), sesja (kafle podsumowania konta — raz na sesję, tylko gdy ikony są widoczne, < 1440 px), wejście w widok
     (kroki procesu albo argumenty — JEDNA grupa na stronę, pierwsza w kolejności dokumentu; ikony wchodzące razem — co 80 / 160 ms),
     wybór (kafel „Dobierz kurs” zaznaczony myszą / dotykiem; strzałki z klawiatury — bez ruchu), zakładka (Kariera #wartosci: mysz po
     90 ms intencji, fokus z klawiatury, dotyk).
   • „Ogranicz ruch”: skrypt nic nie robi — ikony zostają statyczne (stan końcowy: ptaszek narysowany, strzałka na miejscu).
   • Pobierz (27.10 c, uwaga „zanika dziwnie strzałka”): strzałka zsuwa się w dół pod krawędź przycięcia (clipPath tuż nad podstawą),
     wjeżdża od góry i ląduje; podstawa skinieniem „przyjmuje” plik. Bez gaszenia kreski.
   • Rysowana kreska (27.10 e, uwaga „animacja checka nie dochodzi do końca” — Dziękujemy AOG): wzór kreski w skali ekranu, gdy ikona
     ma vector-effect: non-scaling-stroke (patrz skalaKreski / dopasuj) — kreska zawsze domyka się do końca.
   • Najechanie (28.10 a, uwaga „moje-konto #moj-zespol — dalej nie widzę tych mikrointerakcji na ikonach”): w Moim koncie (.kt) każda
     ikona przycisku / linku / zakładki / summary / kafla-etykiety gra krótki gest (≤ 250 ms, HOV niżej) na wjazd myszą w element
     (delegacja — działa też w panelach ukrytych przy starcie i w wierszach dopisywanych z <template>) i na fokus z klawiatury
     (:focus-visible). Bez ruchu: element wyłączony (disabled / aria-disabled), bieżąca zakładka (aria-current), dotyk (brak hover),
     strzałki / chevron / spinner (ich ruch należy do arkuszy wspólnych — DANE.pomin), kafle-linki z własną strzałką, krzyżyk okna,
     kalendarz, kwadraty miejsc, mapa projektu. Klik „Pobierz” przerywa gest najechania i gra pełny ruch pobrania. */
(function () {
  'use strict';
  if (!Element.prototype.animate || !window.IntersectionObserver) return;
  var mm = window.matchMedia;
  if (mm && mm('(prefers-reduced-motion: reduce)').matches) return;
  var EASE = 'cubic-bezier(0.23, 1, 0.32, 1)';    // --hf-ease
  var RUCH = 'cubic-bezier(0.77, 0, 0.175, 1)';   // --hf-ease-ruch
  var mysz = mm && mm('(hover: hover) and (pointer: fine)').matches;

  /* DANE:start — generuje _narzedzia/ikony_ruch_hf.py (geometria z hf.IKONY); nie edytuj ręcznie */
  var DANE = {"klucze":{"M7 12.5 10 15.5 17 8.5|M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z":"check-circle","m5 13 4 4L19 7":"check","M22 9 12 5 2 9l10 4 10-4v6|M6 10.6V16a6 3 0 0 0 12 0v-5.4":"graduation","M14.27 10.45 18 2M9.32 10.63 5 2m7.76 8.05L8.84 2m5.52 0-1.25 3M7 2h10|M12 22a6 6 0 1 0 0-12 6 6 0 0 0 0 12Z":"medal","M15 4V2m0 2v2m0-2h-4.5M3 10v9a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-9H3Z|M3 10V6a2 2 0 0 1 2-2h2M7 2v4m14 4V6a2 2 0 0 0-2-2h-.5":"calendar","M5 20v-1a7 7 0 0 1 7-7v0a7 7 0 0 1 7 7v1|M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z":"user","M1 20v-1a7 7 0 0 1 7-7v0a7 7 0 0 1 7 7v1|M13 14v0a5 5 0 0 1 5-5v0a5 5 0 0 1 5 5v.5|M8 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm10-3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z":"group","M19 21.4V2.6a.6.6 0 0 0-.94-.5L15.5 4l-2.9-1.9a.6.6 0 0 0-.64 0L9.06 4 5.94 2.1a.6.6 0 0 0-.94.5v18.8a.6.6 0 0 0 .94.5L9 20l2.9 1.9a.6.6 0 0 0 .64 0L15.5 20l2.56 1.9a.6.6 0 0 0 .94-.5Z|M9 8h6M9 12h6M9 16h3":"receipt","M6 20h12M12 4v12m0 0 3.5-3.5M12 16l-3.5-3.5":"download","M19.4 20H9.6a.6.6 0 0 1-.6-.6V9.6a.6.6 0 0 1 .6-.6h9.8a.6.6 0 0 1 .6.6v9.8a.6.6 0 0 1-.6.6Z|M15 9V4.6a.6.6 0 0 0-.6-.6H4.6a.6.6 0 0 0-.6.6v9.8a.6.6 0 0 0 .6.6H9":"copy","m7 9 5 3.5L17 9|M2 17V7a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2Z":"mail","M8 7h8m-8 5h8m-8 5h4|M4 21.4V2.6a.6.6 0 0 1 .6-.6h11.75a.6.6 0 0 1 .42.18l3.05 3.04a.6.6 0 0 1 .18.43V21.4a.6.6 0 0 1-.6.6H4.6a.6.6 0 0 1-.6-.6Z":"page-tekst","M4 21.4V2.6a.6.6 0 0 1 .6-.6h11.65a.6.6 0 0 1 .42.18l3.15 3.15a.6.6 0 0 1 .18.42V21.4a.6.6 0 0 1-.6.6H4.6a.6.6 0 0 1-.6-.6Z|M8 10h8M8 18h8M8 14h4M16 2v3.4a.6.6 0 0 0 .6.6H20":"page","M8 6h12M4 6.01l.01-.011M4 12.01l.01-.011M4 18.01l.01-.011M8 12h12M8 18h12":"list","m8.5 11.5 3 3 5-5|M5 18 3.13 4.91a1 1 0 0 1 .77-1.11l7.67-1.7a2 2 0 0 1 .86 0l7.67 1.7a1 1 0 0 1 .77 1.11L19 18c-.07.5-.5 3.5-7 3.5S5.07 18.5 5 18Z":"shield-check","M8.5 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h6m3.5-18H18a2 2 0 0 1 2 2v9|M8 6.4V4.5a.5.5 0 0 1 .5-.5c.28 0 .5-.22.55-.5.15-.85.72-2.5 2.95-2.5s2.8 1.65 2.95 2.5c.05.28.27.5.55.5.28 0 .5.22.5.5v1.9a.6.6 0 0 1-.6.6H8.6a.6.6 0 0 1-.6-.6Z|m15.5 20.5 2 2 5-5":"clipboard-check","M10.5 4.5v4.67a.6.6 0 0 1-.28.51l-7.44 4.64a.6.6 0 0 0-.28.51v.9c0 .39.37.68.75.58l6.5-1.63a.6.6 0 0 1 .75.58v2.96a.6.6 0 0 1-.2.45l-2.17 1.89c-.46.4-.1 1.15.5 1.04l3.26-.59a.6.6 0 0 1 .21 0l3.26.59c.6.11.96-.64.5-1.04l-2.16-1.89a.6.6 0 0 1-.21-.45v-2.96c0-.39.37-.68.75-.58l6.5 1.63c.38.1.75-.19.75-.58v-.9a.6.6 0 0 0-.28-.51l-7.44-4.64a.6.6 0 0 1-.28-.51V4.5a1.5 1.5 0 0 0-3 0Z":"airplane","m10.05 10.6-6.35 6.34a1.84 1.84 0 1 0 2.6 2.6l6.35-6.35m-2.6-2.6c-.86-2.19-.69-5.06 1.08-6.83 1.77-1.77 5.03-2.16 6.82-1.08l-3.06 3.07-.36 2.86 2.86-.36 3.07-3.07c1.08 1.79.69 5.05-1.08 6.82-1.77 1.77-4.64 1.94-6.83 1.08":"wrench","M9 9c0-3.5 5.5-3.5 5.5 0 0 2.5-2.5 2-2.5 5m0 4.01.01-.01|M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z":"help-circle","M12 6v6h6|M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z":"clock","M21.17 8C19.6 4.47 16.08 2 12 2 6.81 2 2.55 5.95 2.05 11|M17 8h4.4a.6.6 0 0 0 .6-.6V3M2.88 16c1.55 3.53 5.08 6 9.12 6 5.19 0 9.45-3.95 9.95-9|M7.05 16H2.6a.6.6 0 0 0-.6.6V21":"refresh-double","M6 12h6m6 0h-6m0 0V6m0 6v6":"plus","M9 18h6m-5 3h4M9 15c0-2-.5-2.5-1.5-3.5S6.02 9.49 6 8c-.05-3.05 2-5 6-5s6.05 1.95 6 5c-.02 1.49-.5 2.5-1.5 3.5S15 13 15 15":"light-bulb","M14 20.4v-5.8a.6.6 0 0 1 .6-.6h5.8a.6.6 0 0 1 .6.6v5.8a.6.6 0 0 1-.6.6h-5.8a.6.6 0 0 1-.6-.6Z|M3 20.4v-5.8a.6.6 0 0 1 .6-.6h5.8a.6.6 0 0 1 .6.6v5.8a.6.6 0 0 1-.6.6H3.6a.6.6 0 0 1-.6-.6Z|M14 9.4V3.6a.6.6 0 0 1 .6-.6h5.8a.6.6 0 0 1 .6.6v5.8a.6.6 0 0 1-.6.6h-5.8a.6.6 0 0 1-.6-.6Z|M3 9.4V3.6a.6.6 0 0 1 .6-.6h5.8a.6.6 0 0 1 .6.6v5.8a.6.6 0 0 1-.6.6H3.6a.6.6 0 0 1-.6-.6Z":"view-grid","M6.9 4.6v14.8a.6.6 0 0 0 .9.5l12.4-7.4a.6.6 0 0 0 0-1L7.8 4.1a.6.6 0 0 0-.9.5Z":"play","M3 6h19l-3 10H6L3 6Zm0 0-.75-3H1|M11 19.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Zm6 0a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z":"cart","M4.5 8h10a5 5 0 0 1 0 10h-7m-3-10 4-4m-4 4 4 4":"undo","M6.76 17.24 12 12m5.24-5.24L12 12m0 0L6.76 6.76M12 12l5.24 5.24":"xmark","m14.36 4.08.93-.93a3 3 0 1 1 4.24 4.24l-.93.93m-4.24-4.24L8.12 10.3a2 2 0 0 0-.55 1.02L7 15l3.68-.57a2 2 0 0 0 1.02-.55l6.22-6.22m-4.24-4.24 4.24 4.24|M19 15v3a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3h3":"edit-pencil","M17 10h3m3 0h-3m0 0V7m0 3v3|M1 20v-1a7 7 0 0 1 7-7v0a7 7 0 0 1 7 7v1|M8 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z":"user-plus","M16 12h1.4a.6.6 0 0 1 .6.6v6.8a.6.6 0 0 1-.6.6H6.6a.6.6 0 0 1-.6-.6v-6.8a.6.6 0 0 1 .6-.6H8m8 0V8c0-1.33-.8-4-4-4S8 6.67 8 8v4m8 0H8":"lock","m20 9-1.99 11.32A2 2 0 0 1 16.04 22H7.96a2 2 0 0 1-1.97-1.68L4 9m17-3h-5.63M3 6h5.63m0 0V4a2 2 0 0 1 2-2h2.74a2 2 0 0 1 2 2v2m-6.74 0h6.74":"trash","M12 12h7m0 0-3 3m3-3-3-3|M19 6V5a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-1":"log-out"},"czesci":{"check-circle":"<path class=\"ir-kr\" pathLength=\"1\" stroke-dasharray=\"1 1.5\" d=\"M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20Z\"/><path class=\"ir-pt\" pathLength=\"1\" stroke-dasharray=\"1 1.5\" d=\"M7 12.5 10 15.5 17 8.5\"/>","check":"<path class=\"ir-pt\" pathLength=\"1\" stroke-dasharray=\"1 1.5\" d=\"m5 13 4 4L19 7\"/>","graduation":"<g class=\"ir-czapka\"><path d=\"M22 9 12 5 2 9l10 4 10-4\"/><path class=\"ir-fr\" pathLength=\"1\" stroke-dasharray=\"1 1.5\" d=\"M22 9v6\"/></g><path d=\"M6 10.6V16a6 3 0 0 0 12 0v-5.4\"/>","medal":"<path d=\"M14.27 10.45 18 2M9.32 10.63 5 2m7.76 8.05L8.84 2m5.52 0-1.25 3M7 2h10\"/><path class=\"ir-kr\" pathLength=\"1\" stroke-dasharray=\"1 1.5\" style=\"transform-origin:12px 10px\" d=\"M12 10a6 6 0 1 1 0 12 6 6 0 0 1 0-12Z\"/>","calendar":"<path d=\"M15 4h-4.5M3 10v9a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-9H3Z\"/><path d=\"M3 10V6a2 2 0 0 1 2-2h2M21 10V6a2 2 0 0 0-2-2h-.5\"/><g class=\"ir-ko\"><path d=\"M7 2v4\"/></g><g class=\"ir-ko\"><path d=\"M15 2v4\"/></g>","user":"<path d=\"M5 20v-1a7 7 0 0 1 7-7v0a7 7 0 0 1 7 7v1\"/><g class=\"ir-glowa\"><path d=\"M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z\"/></g>","group":"<path d=\"M1 20v-1a7 7 0 0 1 7-7v0a7 7 0 0 1 7 7v1\"/><path d=\"M13 14v0a5 5 0 0 1 5-5v0a5 5 0 0 1 5 5v.5\"/><g class=\"ir-glowa\" style=\"transform-box:fill-box;transform-origin:center\"><path d=\"M8 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z\"/></g><g class=\"ir-glowa\" style=\"transform-box:fill-box;transform-origin:center\"><path d=\"M18 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z\"/></g>","receipt":"<path d=\"M19 21.4V2.6a.6.6 0 0 0-.94-.5L15.5 4l-2.9-1.9a.6.6 0 0 0-.64 0L9.06 4 5.94 2.1a.6.6 0 0 0-.94.5v18.8a.6.6 0 0 0 .94.5L9 20l2.9 1.9a.6.6 0 0 0 .64 0L15.5 20l2.56 1.9a.6.6 0 0 0 .94-.5Z\"/><path class=\"ir-li\" pathLength=\"1\" stroke-dasharray=\"1 1.5\" d=\"M9 8h6\"/><path class=\"ir-li\" pathLength=\"1\" stroke-dasharray=\"1 1.5\" d=\"M9 12h6\"/><path class=\"ir-li\" pathLength=\"1\" stroke-dasharray=\"1 1.5\" d=\"M9 16h3\"/>","download":"<path class=\"ir-podst\" d=\"M6 20h6h6\"/><g class=\"ir-klip\"><g class=\"ir-str\"><path d=\"M12 4v12m0 0 3.5-3.5M12 16l-3.5-3.5\"/></g></g>","copy":"<path class=\"ir-kopia\" d=\"M19.4 20H9.6a.6.6 0 0 1-.6-.6V9.6a.6.6 0 0 1 .6-.6h9.8a.6.6 0 0 1 .6.6v9.8a.6.6 0 0 1-.6.6Z\"/><path d=\"M15 9V4.6a.6.6 0 0 0-.6-.6H4.6a.6.6 0 0 0-.6.6v9.8a.6.6 0 0 0 .6.6H9\"/>","mail":"<path class=\"ir-kl\" pathLength=\"1\" stroke-dasharray=\"1 1.5\" d=\"m7 9 5 3.5L17 9\"/><path d=\"M2 17V7a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2Z\"/>","page-tekst":"<path class=\"ir-li\" pathLength=\"1\" stroke-dasharray=\"1 1.5\" d=\"M8 7h8\"/><path class=\"ir-li\" pathLength=\"1\" stroke-dasharray=\"1 1.5\" d=\"M8 12h8\"/><path class=\"ir-li\" pathLength=\"1\" stroke-dasharray=\"1 1.5\" d=\"M8 17h4\"/><path d=\"M4 21.4V2.6a.6.6 0 0 1 .6-.6h11.75a.6.6 0 0 1 .42.18l3.05 3.04a.6.6 0 0 1 .18.43V21.4a.6.6 0 0 1-.6.6H4.6a.6.6 0 0 1-.6-.6Z\"/>","page":"<path d=\"M4 21.4V2.6a.6.6 0 0 1 .6-.6h11.65a.6.6 0 0 1 .42.18l3.15 3.15a.6.6 0 0 1 .18.42V21.4a.6.6 0 0 1-.6.6H4.6a.6.6 0 0 1-.6-.6Z\"/><path class=\"ir-li\" pathLength=\"1\" stroke-dasharray=\"1 1.5\" d=\"M8 10h8\"/><path class=\"ir-li\" pathLength=\"1\" stroke-dasharray=\"1 1.5\" d=\"M8 14h4\"/><path class=\"ir-li\" pathLength=\"1\" stroke-dasharray=\"1 1.5\" d=\"M8 18h8\"/><path d=\"M16 2v3.4a.6.6 0 0 0 .6.6H20\"/>","list":"<path d=\"M4 6.01l.01-.011M4 12.01l.01-.011M4 18.01l.01-.011\"/><path class=\"ir-li\" pathLength=\"1\" stroke-dasharray=\"1 1.5\" d=\"M8 6h12\"/><path class=\"ir-li\" pathLength=\"1\" stroke-dasharray=\"1 1.5\" d=\"M8 12h12\"/><path class=\"ir-li\" pathLength=\"1\" stroke-dasharray=\"1 1.5\" d=\"M8 18h12\"/>","shield-check":"<path class=\"ir-pt\" pathLength=\"1\" stroke-dasharray=\"1 1.5\" d=\"m8.5 11.5 3 3 5-5\"/><path d=\"M5 18 3.13 4.91a1 1 0 0 1 .77-1.11l7.67-1.7a2 2 0 0 1 .86 0l7.67 1.7a1 1 0 0 1 .77 1.11L19 18c-.07.5-.5 3.5-7 3.5S5.07 18.5 5 18Z\"/>","clipboard-check":"<path d=\"M8.5 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h6m3.5-18H18a2 2 0 0 1 2 2v9\"/><path d=\"M8 6.4V4.5a.5.5 0 0 1 .5-.5c.28 0 .5-.22.55-.5.15-.85.72-2.5 2.95-2.5s2.8 1.65 2.95 2.5c.05.28.27.5.55.5.28 0 .5.22.5.5v1.9a.6.6 0 0 1-.6.6H8.6a.6.6 0 0 1-.6-.6Z\"/><path class=\"ir-pt\" pathLength=\"1\" stroke-dasharray=\"1 1.5\" d=\"m15.5 20.5 2 2 5-5\"/>","airplane":"<g class=\"ir-cale\" style=\"transform-origin:12px 12px\"><path d=\"M10.5 4.5v4.67a.6.6 0 0 1-.28.51l-7.44 4.64a.6.6 0 0 0-.28.51v.9c0 .39.37.68.75.58l6.5-1.63a.6.6 0 0 1 .75.58v2.96a.6.6 0 0 1-.2.45l-2.17 1.89c-.46.4-.1 1.15.5 1.04l3.26-.59a.6.6 0 0 1 .21 0l3.26.59c.6.11.96-.64.5-1.04l-2.16-1.89a.6.6 0 0 1-.21-.45v-2.96c0-.39.37-.68.75-.58l6.5 1.63c.38.1.75-.19.75-.58v-.9a.6.6 0 0 0-.28-.51l-7.44-4.64a.6.6 0 0 1-.28-.51V4.5a1.5 1.5 0 0 0-3 0Z\"/></g>","wrench":"<g class=\"ir-cale\" style=\"transform-origin:12px 12px\"><path d=\"m10.05 10.6-6.35 6.34a1.84 1.84 0 1 0 2.6 2.6l6.35-6.35m-2.6-2.6c-.86-2.19-.69-5.06 1.08-6.83 1.77-1.77 5.03-2.16 6.82-1.08l-3.06 3.07-.36 2.86 2.86-.36 3.07-3.07c1.08 1.79.69 5.05-1.08 6.82-1.77 1.77-4.64 1.94-6.83 1.08\"/></g>","help-circle":"<path class=\"ir-pyt\" pathLength=\"1\" stroke-dasharray=\"1 1.5\" d=\"M9 9c0-3.5 5.5-3.5 5.5 0 0 2.5-2.5 2-2.5 5\"/><path d=\"M12 18.01l.01-.01\"/><path d=\"M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z\"/>","clock":"<g class=\"ir-wsk\" style=\"transform-origin:12px 12px\"><path d=\"M12 6v6h6\"/></g><path d=\"M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z\"/>","refresh-double":"<g class=\"ir-obr\" style=\"transform-origin:12px 12px\"><path d=\"M21.17 8C19.6 4.47 16.08 2 12 2 6.81 2 2.55 5.95 2.05 11\"/><path d=\"M17 8h4.4a.6.6 0 0 0 .6-.6V3M2.88 16c1.55 3.53 5.08 6 9.12 6 5.19 0 9.45-3.95 9.95-9\"/><path d=\"M7.05 16H2.6a.6.6 0 0 0-.6.6V21\"/></g>","plus":"<g class=\"ir-obr\" style=\"transform-origin:12px 12px\"><path d=\"M6 12h6m6 0h-6m0 0V6m0 6v6\"/></g>","light-bulb":"<path d=\"M9 18h6m-5 3h4M9 15c0-2-.5-2.5-1.5-3.5S6.02 9.49 6 8c-.05-3.05 2-5 6-5s6.05 1.95 6 5c-.02 1.49-.5 2.5-1.5 3.5S15 13 15 15\"/><g class=\"ir-prom\"><path pathLength=\"1\" stroke-dasharray=\"1 1.5\" stroke-dashoffset=\"1.25\" d=\"M12 1V-1\"/><path pathLength=\"1\" stroke-dasharray=\"1 1.5\" stroke-dashoffset=\"1.25\" d=\"M16.95 3.05l1.41-1.41\"/><path pathLength=\"1\" stroke-dasharray=\"1 1.5\" stroke-dashoffset=\"1.25\" d=\"M7.05 3.05 5.64 1.64\"/><path pathLength=\"1\" stroke-dasharray=\"1 1.5\" stroke-dashoffset=\"1.25\" d=\"M19 8h2\"/><path pathLength=\"1\" stroke-dasharray=\"1 1.5\" stroke-dashoffset=\"1.25\" d=\"M5 8H3\"/></g>","view-grid":"<path class=\"ir-kw\" data-kw=\"lg\" style=\"transform-box:fill-box;transform-origin:center\" d=\"M3 9.4V3.6a.6.6 0 0 1 .6-.6h5.8a.6.6 0 0 1 .6.6v5.8a.6.6 0 0 1-.6.6H3.6a.6.6 0 0 1-.6-.6Z\"/><path class=\"ir-kw\" data-kw=\"pg\" style=\"transform-box:fill-box;transform-origin:center\" d=\"M14 9.4V3.6a.6.6 0 0 1 .6-.6h5.8a.6.6 0 0 1 .6.6v5.8a.6.6 0 0 1-.6.6h-5.8a.6.6 0 0 1-.6-.6Z\"/><path class=\"ir-kw\" data-kw=\"pd\" style=\"transform-box:fill-box;transform-origin:center\" d=\"M14 20.4v-5.8a.6.6 0 0 1 .6-.6h5.8a.6.6 0 0 1 .6.6v5.8a.6.6 0 0 1-.6.6h-5.8a.6.6 0 0 1-.6-.6Z\"/><path class=\"ir-kw\" data-kw=\"ld\" style=\"transform-box:fill-box;transform-origin:center\" d=\"M3 20.4v-5.8a.6.6 0 0 1 .6-.6h5.8a.6.6 0 0 1 .6.6v5.8a.6.6 0 0 1-.6.6H3.6a.6.6 0 0 1-.6-.6Z\"/>","play":"<g class=\"ir-cale\"><path d=\"M6.9 4.6v14.8a.6.6 0 0 0 .9.5l12.4-7.4a.6.6 0 0 0 0-1L7.8 4.1a.6.6 0 0 0-.9.5Z\"/></g>","cart":"<g class=\"ir-cale\"><path d=\"M3 6h19l-3 10H6L3 6Zm0 0-.75-3H1\"/><path d=\"M11 19.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Zm6 0a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0Z\"/></g>","undo":"<g class=\"ir-cale\" style=\"transform-origin:12px 12px\"><path d=\"M4.5 8h10a5 5 0 0 1 0 10h-7m-3-10 4-4m-4 4 4 4\"/></g>","xmark":"<g class=\"ir-obr\" style=\"transform-origin:12px 12px\"><path d=\"M6.76 17.24 12 12m5.24-5.24L12 12m0 0L6.76 6.76M12 12l5.24 5.24\"/></g>","edit-pencil":"<g class=\"ir-olowek\" style=\"transform-origin:7px 15px\"><path d=\"m14.36 4.08.93-.93a3 3 0 1 1 4.24 4.24l-.93.93m-4.24-4.24L8.12 10.3a2 2 0 0 0-.55 1.02L7 15l3.68-.57a2 2 0 0 0 1.02-.55l6.22-6.22m-4.24-4.24 4.24 4.24\"/></g><path d=\"M19 15v3a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3h3\"/>","user-plus":"<g class=\"ir-plus\" style=\"transform-origin:20px 10px\"><path d=\"M17 10h3m3 0h-3m0 0V7m0 3v3\"/></g><path d=\"M1 20v-1a7 7 0 0 1 7-7v0a7 7 0 0 1 7 7v1\"/><g class=\"ir-glowa\"><path d=\"M8 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z\"/></g>","lock":"<path d=\"M16 12h1.4a.6.6 0 0 1 .6.6v6.8a.6.6 0 0 1-.6.6H6.6a.6.6 0 0 1-.6-.6v-6.8a.6.6 0 0 1 .6-.6H8M8 12h8\"/><g class=\"ir-palak\"><path d=\"M16 12V8c0-1.33-.8-4-4-4S8 6.67 8 8v4\"/></g>","trash":"<path d=\"M20 9l-1.99 11.32A2 2 0 0 1 16.04 22H7.96a2 2 0 0 1-1.97-1.68L4 9\"/><g class=\"ir-wieko\" style=\"transform-origin:3px 6px\"><path d=\"M21 6h-5.63M3 6h5.63m0 0V4a2 2 0 0 1 2-2h2.74a2 2 0 0 1 2 2v2m-6.74 0h6.74\"/></g>","log-out":"<g class=\"ir-str\"><path d=\"M12 12h7m0 0-3 3m3-3-3-3\"/></g><path d=\"M19 6V5a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-1\"/>"},"pomin":{"M3 12h18m0 0-8.5-8.5M21 12l-8.5 8.5":"arrow-right","M21 12H3m0 0 8.5-8.5M3 12l8.5 8.5":"arrow-left","M6 19 19 6m0 0v12.48M19 6H6.52":"arrow-up-right","M12 3v18m0 0 8.5-8.5M12 21l-8.5-8.5":"arrow-down","m9 6 6 6-6 6":"nav-arrow-right","m6 9 6 6 6-6":"chevron","M21 12a9 9 0 1 1-6.22-8.56":"spinner","M3 6h18M3 12h18M3 18h18":"menu"}};
  /* DANE:koniec */

  var $$ = function (s, el) { return [].slice.call((el || document).querySelectorAll(s)); };

  /* ── miejsca: selektor <svg>, ikony (null = każda rozpoznana, '*' = także nierozpoznana → ruch całej ikony), wyzwalacz ── */
  var MIEJSCA = [
    { sel: '.kt-ikbtn > svg, .kt-link > svg', ikony: ['download'], wyzw: 'klik' },
    { sel: '.ck-ikbtn > svg, .ce-kopiuj > svg, .hf-aog__kopiuj > svg', ikony: ['copy'], wyzw: 'klik' },
    { sel: '.ck-licznik__b > svg', ikony: ['plus'], wyzw: 'licznik' },
    { sel: '.hf-okno__ok > svg, .ck-kom[data-dodano] > svg, .hf-kf__ok-zn > svg, li.is-ok > svg, .dza-h1__ik > svg, .kr-pw__ok-ik > svg',
      ikony: ['check-circle', 'check'], wyzw: 'stan' },
    { sel: '.kt-podsum .hf-kafel-link__ik > svg', ikony: ['graduation', 'medal', 'calendar'], wyzw: 'sesja', odstep: 80 },
    { sel: '.dk-kafel__ik > svg', ikony: null, wyzw: 'wybor' },
    { sel: '.kn-krok__ik > svg, .dzq-mat__ik > svg, .sl-pr__st > svg', ikony: '*', wyzw: 'wejscie', odstep: 160 },
    { sel: '.hf-arg__ik > svg, .us-arg__ik > svg', ikony: '*', wyzw: 'wejscie', odstep: 80 },
    { sel: '.kr-wart__tab .kr-wart__ik > svg', ikony: null, wyzw: 'zakladka' }
  ];
  /* najechanie (28.10 a): zasięg strony, elementy klikalne, wyłączenia (element albo ikona wewnątrz) */
  var NAJ = {
    zasieg: '.kt',
    ster: 'a[href], button, summary, label, [role="tab"]',
    bez: '.hf-nav__logo, .hf-nav__menu-btn, .hf-kafel-link, .hf-okno__x, .hf-kal, .hf-mapa, .ck-licznik__b, .kt-miejsca__kw'
  };

  /* ── rozpoznanie i rozbicie na części ── */
  function klucz(svg) { return $$('path', svg).map(function (p) { return p.getAttribute('d'); }).join('|'); }
  function nazwa(svg) { return svg.getAttribute('data-ir') || DANE.klucze[klucz(svg)] || null; }
  function pasuje(svg, m) {
    if (!svg.matches(m.sel)) return false;
    if (m.ikony === '*') return true;
    var n = nazwa(svg);
    return !!n && (!m.ikony || m.ikony.indexOf(n) >= 0);
  }
  var nrKlipu = 0;
  function rozbij(svg) {
    var n = svg.getAttribute('data-ir');
    if (n) return n;
    n = DANE.klucze[klucz(svg)];
    if (n) {
      var w = DANE.czesci[n];
      if (n === 'download') {   // przycięcie tuż nad podstawą: strzałka znika „w tacy”, wraca od górnej krawędzi kadru
        var id = 'hf-ir-klip-' + (++nrKlipu);
        w = '<defs><clipPath id="' + id + '" clipPathUnits="userSpaceOnUse"><rect x="-2" y="-4" width="28" height="22.4"/></clipPath></defs>'
          + w.replace('class="ir-klip"', 'class="ir-klip" clip-path="url(#' + id + ')"');
      }
      svg.innerHTML = w;
      if (n === 'light-bulb') svg.style.overflow = 'visible';   // promienie wychodzą 1 jednostkę poza kadr — układ bez zmian
    } else {   // ikona spoza zestawu (argumenty usług): skinienie całej ikony
      var g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      g.setAttribute('class', 'ir-cale');
      while (svg.firstChild) g.appendChild(svg.firstChild);
      svg.appendChild(g);
      n = 'cale';
    }
    svg.setAttribute('data-ir', n);
    return n;
  }

  /* ── wzór kreski w skali ekranu (27.10 e, uwaga „animacja checka nie dochodzi do końca” — Dziękujemy AOG) ──
     Przy vector-effect: non-scaling-stroke (np. ptaszek przy H1 Dziękujemy AOG: obrys stały w px ekranu) Chrome odmierza wzór kreski
     — już przeliczony przez pathLength — w px ekranu, nie w jednostkach ikony. Ikona 1,6× większa od viewBox: kreska kończyła się
     w 1 / 1,6 drogi, a z przerwy wychodził kolejny odcinek wzoru. Dlatego wzór i przesunięcia części z pathLength mnożone są przez skalę
     ikony (getCTM: jednostki ikony → px jej kadru), mierzoną przy każdym czekaniu / rysowaniu; po narysowaniu wzór zdjęty (spoczynek =
     pełna linia, także po zmianie rozmiaru okna). Bez non-scaling-stroke skala = 1 — nic się nie zmienia. */
  function skalaKreski(p) {
    if (getComputedStyle(p).vectorEffect !== 'non-scaling-stroke') return 1;
    var m = p.getCTM && p.getCTM();
    var k = m ? Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) : 1;
    return k > 0.01 ? k : 1;
  }
  function dopasuj(svg) {
    $$('[pathLength]', svg).forEach(function (p) {
      var k = skalaKreski(p);
      p.__irK = k;
      p.style.strokeDasharray = k === 1 ? '' : k + ' ' + 1.5 * k;
    });
  }
  function kd(el, v) { return v * (el.__irK || 1); }   // przesunięcie wzoru w skali części

  /* ── klocki ruchu ── */
  function a(el, kf, o) { o.fill = o.fill || 'both'; return el.animate(kf, o); }
  function pojaw(el, czas, opozn) {   // kreska rysuje się od początku (schowana → cała)
    return a(el, [{ strokeDashoffset: kd(el, 1.25) }, { strokeDashoffset: 0 }], { duration: czas, delay: opozn || 0, easing: EASE });
  }
  function ponow(el, czas, opozn) {   // znika od początku i rysuje się od nowa — jeden okres wzoru (0 → −2,5), bez przeskoku
    return a(el, [{ strokeDashoffset: 0, easing: EASE }, { strokeDashoffset: kd(el, -1.25), offset: 0.3, easing: EASE }, { strokeDashoffset: kd(el, -2.5) }],
      { duration: czas || 460, delay: opozn || 0 });
  }
  function tam(el, t, czas, opozn, szczyt) {   // gest tam i z powrotem: dojazd ease-out, powrót ease-in-out
    return a(el, [{ transform: 'none', easing: EASE }, { transform: t, offset: szczyt || 0.4, easing: RUCH }, { transform: 'none' }],
      { duration: czas || 380, delay: opozn || 0 });
  }
  function zapadka(g) {   // +90° zgodnie z zegarem i zostaje (kąt w data-kat; ikona odświeżania ma symetrię 180°)
    var k = +(g.getAttribute('data-kat') || 0), n = k + 90;
    var x = g.animate([{ transform: 'rotate(' + k + 'deg)' }, { transform: 'rotate(' + n + 'deg)' }], { duration: 360, easing: EASE, fill: 'forwards' });
    x.__zostaje = true;
    x.finished.then(function () {
      n = n % 360; g.style.transform = n ? 'rotate(' + n + 'deg)' : ''; g.setAttribute('data-kat', String(n)); x.cancel();
    }).catch(function () {});
    return x;
  }
  function rysujGas(el, czas, opozn) {   // promień: rysuje się od żarówki, chwilę stoi, znika końcem na zewnątrz (sama linia)
    return a(el, [{ strokeDashoffset: kd(el, 1.25), easing: EASE }, { strokeDashoffset: 0, offset: 0.42 }, { strokeDashoffset: 0, offset: 0.58, easing: EASE },
      { strokeDashoffset: kd(el, -1.25) }], { duration: czas, delay: opozn || 0 });
  }
  var SKOK = { lg: [11, 0], pg: [0, 11], pd: [-11, 0], ld: [0, -11] };   // view-grid: do następnego rogu zgodnie z zegarem
  var q = function (s, el) { return el.querySelector(s); };

  var ANIM = {
    'check-circle:pojaw': function (s) { return [pojaw(q('.ir-kr', s), 340, 0), pojaw(q('.ir-pt', s), 240, 180)]; },
    'check:pojaw': function (s) { return [pojaw(q('.ir-pt', s), 260, 0)]; },
    'check-circle': function (s) { return [ponow(q('.ir-pt', s))]; },
    'shield-check': function (s) { return [ponow(q('.ir-pt', s))]; },
    'clipboard-check': function (s) { return [ponow(q('.ir-pt', s))]; },
    'help-circle': function (s) { return [ponow(q('.ir-pyt', s))]; },
    'mail': function (s) { return [ponow(q('.ir-kl', s))]; },
    'medal': function (s) { return [ponow(q('.ir-kr', s))]; },
    'graduation': function (s) { return [tam(q('.ir-czapka', s), 'translateY(-1.5px)'), ponow(q('.ir-fr', s), 460, 60)]; },
    'calendar': function (s) { return $$('.ir-ko', s).map(function (k, i) { return tam(k, 'translateY(-1.5px)', 380, i * 80); }); },
    'user': function (s) { return [tam(q('.ir-glowa', s), 'translateY(-1.5px)')]; },
    'group': function (s) { return $$('.ir-glowa', s).map(function (g, i) { return tam(g, 'translateY(-1.5px)', 380, i * 80); }); },
    'receipt': linie, 'page-tekst': linie, 'page': linie, 'list': linie,
    // Pobierz: strzałka w dół pod przycięcie (≈ 90 ms), skok nad kadr, wjazd od góry z miękkim lądowaniem; podstawa +1 w chwili „wpadnięcia”
    'download': function (s) {
      return [
        a(q('.ir-str', s), [{ transform: 'translateY(0)', easing: EASE }, { transform: 'translateY(16px)', offset: 0.22 },
          { transform: 'translateY(-16px)', offset: 0.22, easing: EASE }, { transform: 'translateY(0)' }], { duration: 420 }),
        a(q('.ir-podst', s), [{ transform: 'none', easing: EASE }, { transform: 'none', offset: 0.06, easing: EASE },
          { transform: 'translateY(1px)', offset: 0.22, easing: RUCH }, { transform: 'none', offset: 0.55 }, { transform: 'none' }], { duration: 420 })
      ];
    },
    'copy': function (s) {
      return [a(q('.ir-kopia', s), [{ transform: 'none', easing: RUCH }, { transform: 'translate(-5px, -5px)', offset: 0.4, easing: EASE },
        { transform: 'none' }], { duration: 420 })];
    },
    'airplane': function (s) { return [tam(q('.ir-cale', s), 'translateY(-2px)')]; },
    'wrench': function (s) { return [tam(q('.ir-cale', s), 'rotate(25deg)', 420)]; },
    'clock': function (s) {   // wskazówka obiega tarczę raz (koniec = wygląd wyjściowy)
      return [a(q('.ir-wsk', s), [{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], { duration: 480, easing: RUCH })];
    },
    'refresh-double': function (s) { return [zapadka(q('.ir-obr', s))]; },
    'light-bulb': function (s) {
      var grupa = [0, 1, 1, 2, 2];   // góra → skosy → boki, co 40 ms
      return $$('.ir-prom path', s).map(function (p, i) { return rysujGas(p, 520, grupa[i] * 40); });
    },
    'view-grid': function (s) {
      return $$('.ir-kw', s).map(function (k) {
        var d = SKOK[k.getAttribute('data-kw')];
        return a(k, [{ transform: 'translate(0, 0) rotate(0deg)' }, { transform: 'translate(' + d[0] + 'px, ' + d[1] + 'px) rotate(90deg)' }],
          { duration: 480, easing: RUCH });
      });
    },
    'cale': function (s) { return [tam(q('.ir-cale', s), 'translateY(-1.5px)')]; }
  };
  function linie(s) { return $$('.ir-li', s).map(function (l, i) { return ponow(l, 400, i * 50); }); }

  /* ── najechanie (28.10 a): gesty ≤ 250 ms, ten sam język co wyżej (gest tam i z powrotem, ćwierć obrotu, kreska rysowana od nowa),
       krótko — element widziany dziesiątki razy dziennie (skill animate: hover = szybko i subtelnie); amplituda ≈ 2 px ekranu przy
       ikonach 16–20 px (1,5 jednostki = 1 px — prawie niewidoczne przy uwadze „nie widzę”) ── */
  function cwierc(el, czas) {   // ćwierć obrotu z zegarem — koniec wygląda jak początek (krzyż / plus), potem zdjęte
    return a(el, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(90deg)' }], { duration: czas || 220, easing: EASE });
  }
  function linieH(s) { return $$('.ir-li', s).map(function (l, i) { return ponow(l, 190, i * 30); }); }
  var HOV = {
    'download': function (s) {   // strzałka zanurza się w tacy (przycięcie nad podstawą) i wraca; podstawa skinienie +1
      return [tam(q('.ir-str', s), 'translateY(3.5px)', 240, 0, 0.45), tam(q('.ir-podst', s), 'translateY(1px)', 240, 0, 0.45)];
    },
    'copy': function (s) { return [tam(q('.ir-kopia', s), 'translate(-3px, -3px)', 220)]; },
    'plus': function (s) { return [cwierc(q('.ir-obr', s))]; },
    'xmark': function (s) { return [cwierc(q('.ir-obr', s))]; },
    'user': function (s) { return [tam(q('.ir-glowa', s), 'translateY(-2.5px)', 220)]; },
    'user-plus': function (s) { return [tam(q('.ir-glowa', s), 'translateY(-2.5px)', 220), cwierc(q('.ir-plus', s), 220)]; },
    'group': function (s) { return $$('.ir-glowa', s).map(function (g, i) { return tam(g, 'translateY(-2.5px)', 200, i * 40); }); },
    'graduation': function (s) { return [tam(q('.ir-czapka', s), 'translateY(-2.5px)', 220)]; },
    'calendar': function (s) { return $$('.ir-ko', s).map(function (k, i) { return tam(k, 'translateY(-2.5px)', 200, i * 40); }); },
    'medal': function (s) { return [tam(q('.ir-kr', s), 'rotate(12deg)', 240)]; },   // krążek kołysze się na wstążce
    'receipt': linieH, 'page-tekst': linieH, 'page': linieH, 'list': linieH,
    'mail': function (s) { return [ponow(q('.ir-kl', s), 240)]; },                   // klapka koperty rysuje się od nowa
    'check-circle': function (s) { return [ponow(q('.ir-pt', s), 240)]; },
    'shield-check': function (s) { return [ponow(q('.ir-pt', s), 240)]; },
    'clipboard-check': function (s) { return [ponow(q('.ir-pt', s), 240)]; },
    'help-circle': function (s) { return [ponow(q('.ir-pyt', s), 240)]; },
    'edit-pencil': function (s) { return [tam(q('.ir-olowek', s), 'rotate(-15deg)', 240)]; },   // ołówek „pisze”
    'lock': function (s) { return [tam(q('.ir-palak', s), 'translateY(-3px)', 240)]; },         // pałąk się unosi
    'trash': function (s) { return [tam(q('.ir-wieko', s), 'translateY(-1.5px) rotate(-15deg)', 240)]; },   // wieko uchyla się
    'play': function (s) { return [tam(q('.ir-cale', s), 'translateX(2.5px)', 220)]; },
    'cart': function (s) { return [tam(q('.ir-cale', s), 'translateX(2.5px)', 220)]; },
    'undo': function (s) { return [tam(q('.ir-cale', s), 'rotate(-35deg)', 240)]; },
    'log-out': function (s) { return [tam(q('.ir-str', s), 'translateX(3px)', 220)]; },
    'airplane': function (s) { return [tam(q('.ir-cale', s), 'translateY(-2.5px)', 220)]; },
    'wrench': function (s) { return [tam(q('.ir-cale', s), 'rotate(20deg)', 240)]; },
    'cale': function (s) { return [tam(q('.ir-cale', s), 'translateY(-2.5px)', 220)]; }
  };
  function hovOgolny(s) {   // rozpoznana ikona bez gestu najechania (żarówka, zegar …): całe wnętrze skinienie w górę
    return [].filter.call(s.children, function (c) { return c.tagName.toLowerCase() !== 'defs'; })
      .map(function (c) { return tam(c, 'translateY(-2.5px)', 220); });
  }

  /* raz na zdarzenie: trwająca animacja ikony nie startuje od nowa; po końcu wszystkie naraz zdjęte (wygląd = spoczynek).
     tryb: true / 'pojaw' (stan pokazany), 'hover' (najechanie — krótkie gesty HOV), brak (klik, wybór, zakładka, wejście).
     Wyjątek: zdarzenie inne niż najechanie przerywa trwający gest najechania (klik „Pobierz” zaraz po wjeździe kursora). */
  var nrGry = 0;
  function graj(svg, tryb) {
    tryb = tryb === true ? 'pojaw' : (tryb || '');
    var n = rozbij(svg);
    var f = tryb === 'hover' ? (HOV[n] || hovOgolny) : (ANIM[tryb ? n + ':' + tryb : n] || ANIM[n] || HOV[n]);
    if (!f) return false;
    if (svg.__irGra) {
      if (tryb === 'hover' || svg.__irTryb !== 'hover') return false;
      (svg.__irLista || []).forEach(function (x) { x.cancel(); });
    }
    $$('[pathLength]', svg).forEach(function (p) { p.style.strokeDashoffset = ''; });   // zdjęcie stanu „czeka” (animacja trzyma 1. klatkę)
    dopasuj(svg);
    var lista = f(svg), nr = ++nrGry;
    svg.__irGra = true; svg.__irTryb = tryb; svg.__irLista = lista; svg.__irNr = nr;
    svg.setAttribute('data-ir-gra', '');
    Promise.all(lista.map(function (x) { return x.finished.catch(function () {}); })).then(function () {
      if (svg.__irNr !== nr) return;   // przerwane przez nowsze odtworzenie — sprząta tamto
      lista.forEach(function (x) { if (!x.__zostaje && x.playState !== 'idle') x.cancel(); });
      // spoczynek po narysowaniu: przy skali ≠ 1 wzór zdjęty — linia pełna niezależnie od późniejszej zmiany rozmiaru
      $$('[pathLength]', svg).forEach(function (p) { if (p.__irK !== 1 && !p.hasAttribute('stroke-dashoffset')) p.style.strokeDasharray = 'none'; });
      svg.__irGra = false; svg.__irLista = null; svg.removeAttribute('data-ir-gra');
    });
    return true;
  }
  function czekaj(svg) {   // stan jeszcze niepokazany: kreski schowane przed drogą (rysują się, gdy potwierdzenie się pokaże)
    rozbij(svg);
    dopasuj(svg);
    $$('.ir-kr, .ir-pt', svg).forEach(function (p) { p.style.strokeDashoffset = String(kd(p, 1.25)); });
  }
  function widoczna(el) { return el.getClientRects().length > 0; }
  function poKolei(svgi, odstep, pojawTryb) {   // kolejność dokumentu, co „odstep” ms
    svgi.sort(function (x, y) { return x.compareDocumentPosition(y) & 4 ? -1 : 1; });
    svgi.forEach(function (s, i) { if (i) setTimeout(function () { graj(s, pojawTryb); }, i * odstep); else graj(s, pojawTryb); });
  }
  window.hfIkonyRuch = { graj: graj, rozbij: rozbij, nazwa: nazwa, pomin: function (svg) { return !!DANE.pomin[klucz(svg)]; } };   // dla testów

  /* ── klik (Pobierz, Kopiuj) i „+” licznika ── */
  var mKlik = MIEJSCA.filter(function (m) { return m.wyzw === 'klik' || m.wyzw === 'licznik'; });
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest && ev.target.closest('a, button');
    if (!b || b.disabled || b.getAttribute('aria-disabled') === 'true') return;
    var svg = b.querySelector(':scope > svg');
    if (!svg) return;
    for (var i = 0; i < mKlik.length; i++) {
      if (!pasuje(svg, mKlik[i])) continue;
      if (mKlik[i].wyzw === 'licznik') plus(svg); else graj(svg);
      return;
    }
  });
  // „+”: ćwierć obrotu z zegarem na każdy klik (krzyż wygląda tak samo co 90°); przejście CSS przejmuje ruch od bieżącego kąta
  function plus(svg) {
    rozbij(svg);
    var g = svg.querySelector('.ir-obr');
    if (!g) return;
    var kat = (+(g.getAttribute('data-kat') || 0)) + 90;
    if (!g.__irPrzejscie) {
      g.__irPrzejscie = true;
      g.style.transition = 'transform 180ms ' + EASE;
      g.addEventListener('transitionend', function () {   // po końcu kąt wraca do 0–270 bez ruchu (wygląd ten sam)
        var k = +(g.getAttribute('data-kat') || 0) % 360;
        g.style.transition = 'none'; g.style.transform = k ? 'rotate(' + k + 'deg)' : ''; g.setAttribute('data-kat', String(k));
        void g.getBoundingClientRect();
        g.style.transition = 'transform 180ms ' + EASE;
      });
      void getComputedStyle(g).transform;   // świeżo rozbita ikona: styl „przed zmianą” musi istnieć, inaczej pierwszy klik skacze bez przejścia
    }
    g.setAttribute('data-kat', String(kat));
    g.style.transform = 'rotate(' + kat + 'deg)';
  }

  /* ── najechanie (28.10 a): delegacja na dokumencie — elementy w panelach ukrytych przy starcie i dopisywane później działają bez
       inicjalizacji; ikona dzielona na części dopiero przy pierwszym wjeździe ── */
  function celNaj(t) {
    var el = t && t.closest && t.closest(NAJ.ster);
    if (!el || !el.closest(NAJ.zasieg) || el.closest(NAJ.bez)) return null;
    if (el.disabled || el.getAttribute('aria-disabled') === 'true') return null;
    var cur = el.getAttribute('aria-current');
    if (cur && cur !== 'false') return null;   // bieżąca zakładka / część widoku — nic do zrobienia
    if (el.tagName === 'LABEL') { var inp = el.querySelector('input'); if (inp && inp.disabled) return null; }
    return el;
  }
  function najedz(el) {
    $$('svg', el).forEach(function (s) {
      if (s.closest(NAJ.ster) !== el || s.closest(NAJ.bez) || !widoczna(s)) return;
      if (!s.hasAttribute('data-ir') && DANE.pomin[klucz(s)]) return;   // strzałka / chevron — ruch z arkusza wspólnego
      graj(s, 'hover');
    });
  }
  if (document.querySelector(NAJ.zasieg)) {   // .kt = <html> Mojego konta
    if (mysz) {
      document.addEventListener('pointerover', function (ev) {
        if (ev.pointerType && ev.pointerType !== 'mouse' && ev.pointerType !== 'pen') return;
        var el = celNaj(ev.target);
        if (!el || (ev.relatedTarget && el.contains(ev.relatedTarget))) return;   // ruch kursora wewnątrz elementu — nie od nowa
        najedz(el);
      });
    }
    document.addEventListener('focusin', function (ev) {
      var el = celNaj(ev.target);
      if (!el) return;
      var kl = true;
      try { kl = ev.target.matches(':focus-visible'); } catch (e) { /* stara przeglądarka */ }
      if (kl) najedz(el);
    });
  }

  /* ── wybór (Dobierz kurs): zaznaczenie myszą / dotykiem; strzałki z klawiatury bez ruchu ── */
  var mWybor = MIEJSCA.filter(function (m) { return m.wyzw === 'wybor'; });
  var wskaznik = 0;
  document.addEventListener('pointerdown', function () { wskaznik = Date.now(); }, true);
  document.addEventListener('change', function (ev) {
    if (Date.now() - wskaznik > 800) return;
    var l = ev.target.closest && ev.target.closest('label');
    if (!l || !ev.target.checked) return;
    $$('svg', l).forEach(function (s) { if (mWybor.some(function (m) { return pasuje(s, m); })) graj(s); });
  });

  /* ── zakładki Kariery #wartosci: mysz po 90 ms intencji (przelot kursora nie odpala), fokus z klawiatury, dotyk ── */
  var mZak = MIEJSCA.filter(function (m) { return m.wyzw === 'zakladka'; })[0];
  $$(mZak.sel).forEach(function (svg) {
    if (!pasuje(svg, mZak)) return;
    var w = svg.closest('.kr-wart__tab'), intencja = 0;
    if (mysz) {
      w.addEventListener('mouseenter', function () { clearTimeout(intencja); intencja = setTimeout(function () { graj(svg); }, 90); });
      w.addEventListener('mouseleave', function () { clearTimeout(intencja); });
    } else {
      w.addEventListener('click', function () { graj(svg); });
    }
    w.addEventListener('focus', function () {
      var kl = true;
      try { kl = w.matches(':focus-visible'); } catch (e) { /* stara przeglądarka */ }
      if (kl) graj(svg);
    });
  });

  /* ── stany (potwierdzenia): rysują się, gdy element się pokaże i wejdzie w widok; schowany → znów czeka (ponowne otwarcie okna) ── */
  var mStan = MIEJSCA.filter(function (m) { return m.wyzw === 'stan'; })[0];
  var ioStan = new IntersectionObserver(function (wp) {
    wp.forEach(function (w) {
      var s = w.target;
      if (w.isIntersecting && w.intersectionRatio >= 0.49) {
        if (s.__irCzeka) { s.__irCzeka = false; graj(s, true); }
      } else if (!widoczna(s) && !s.__irCzeka && !s.__irGra) {
        s.__irCzeka = true; czekaj(s);
      }
    });
  }, { threshold: 0.5 });
  function stan(svg) {
    if (svg.__irStan || !pasuje(svg, mStan)) return;
    svg.__irStan = true; svg.__irCzeka = true;
    czekaj(svg);
    ioStan.observe(svg);
  }

  /* ── wejście w widok (kroki / argumenty — jedna grupa na stronę) i sesja (kafle konta): każda ikona gra raz, gdy wejdzie w widok;
       ikony wchodzące w tej samej chwili — po kolei co „odstep” ms ── */
  function grupaWejscia(m, svgi, przed) {
    var io = new IntersectionObserver(function (wp) {
      var teraz = wp.filter(function (w) { return w.isIntersecting && w.intersectionRatio >= 0.74; }).map(function (w) { io.unobserve(w.target); return w.target; });
      if (!teraz.length) return;
      if (przed && !przed(teraz)) { teraz.forEach(function (s) { io.observe(s); }); return; }
      poKolei(teraz, m.odstep || 0, false);
    }, { threshold: 0.75 });
    svgi.forEach(function (s) { rozbij(s); io.observe(s); });
  }
  var mSesja = MIEJSCA.filter(function (m) { return m.wyzw === 'sesja'; })[0];
  var KLUCZ_SESJI = 'hf-ir-konto';
  var juz = false;
  try { juz = sessionStorage.getItem(KLUCZ_SESJI) === '1'; } catch (e) { /* bez pamięci sesji: raz na wczytanie */ }
  if (!juz) {
    var kafle = $$(mSesja.sel).filter(function (s) { return pasuje(s, mSesja); });
    if (kafle.length) {
      grupaWejscia(mSesja, kafle, function (teraz) {   // od 1440 px ikony kafli są ukryte — wtedy nic nie gra i sesja nie jest zużyta
        if (!teraz.some(widoczna)) return false;
        try { sessionStorage.setItem(KLUCZ_SESJI, '1'); } catch (e) { /* bez pamięci */ }
        return true;
      });
    }
  }
  var mWej = MIEJSCA.filter(function (m) { return m.wyzw === 'wejscie'; });
  var grupa = null;
  $$(mWej.map(function (m) { return m.sel; }).join(', ')).some(function (s) {   // pierwsza widoczna grupa w kolejności dokumentu
    if (!widoczna(s)) return false;
    var m = mWej.filter(function (x) { return pasuje(s, x); })[0];
    if (!m) return false;
    var korzen = s.closest('ol, ul') || s.parentNode.parentNode;
    grupa = { m: m, svgi: $$(m.sel, korzen).filter(function (x) { return pasuje(x, m); }) };
    return true;
  });
  if (grupa) grupaWejscia(grupa.m, grupa.svgi);

  /* start: stany obecne w dokumencie + dopisane później (bloki podmieniane z <template>, wyniki wyszukiwania) */
  $$(mStan.sel).forEach(stan);
  if (window.MutationObserver) {
    new MutationObserver(function (zm) {
      zm.forEach(function (z) {
        [].forEach.call(z.addedNodes, function (el) {
          if (el.nodeType !== 1) return;
          if (el.matches && el.matches(mStan.sel)) stan(el);
          if (el.querySelectorAll) $$(mStan.sel, el).forEach(stan);
        });
      });
    }).observe(document.body, { childList: true, subtree: true });
  }
})();
