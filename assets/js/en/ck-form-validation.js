/* ck-form-validation.js — kopia Wszystkie-pliki-md/formularze-walidacja/scripts/form-validation.js (wersja PL) dla kasy ALL4JETS.
 * Zmiany względem skilla (PLAN J 3.1): SENDING_LABEL „Przetwarzanie…”; lockForm/unlockForm podmieniają tylko etykietę przycisku
 * ([data-fv-label]; dawniej .ck-btn__t — nadal działa) i ikonę na spinner (przycisk zachowuje szerokość); _fv.revalidate(el) dla wyników
 * asynchronicznych (VIES). Runda M (12.10, krok 4): reguły i EXPLAIN dostają pole jako drugi argument — rule(wartość, pole) — dla reguł
 * grupowych (data-rule="data-ur": trzy pola DD / MM / RRRR w jednym fieldsecie). Formularze podstron: <form class="hf-f" data-validate>.
 * 12.10 (krok 11): etykieta wysyłki z atrybutu formularza data-fv-wysylanie="Wysyłanie…" (domyślnie „Przetwarzanie…” — kasa);
 * FormValidation.clear(form) — czyści błędy pól, podsumowanie i „Błąd: ” w tytule (okna otwierane ponownie). Reszta 1:1.
 * 14.10 (W6, Z20 „komunikaty żyją tylko, gdy są aktualne”; wzór hf-book-steps.js:455–472 z landingu): podsumowanie błędów aktualizuje się
 * na bieżąco — po każdym `input` / `change` pozycja pola, które nie ma już błędu (poprawione, ukryte, wyłączone), znika, a tekst pozostałych
 * idzie za aktualnym komunikatem pola; przy zerze pozycji podsumowanie się chowa i tytuł traci „Błąd: ”. Bez osobnego ogłoszenia —
 * zniknięcie błędu przy polu już je niesie. */
/* form-validation.js — walidacja „karz późno, nagradzaj wcześnie” + wzorzec błędów GOV.UK, po polsku.
 *
 * Zwykły skrypt (bez modułów ES): działa z file://, w WordPressie przez wp_enqueue_script, na każdej stronie.
 * Kolejność: najpierw walidatory-pl.js, potem ten plik. API: window.FormValidation.
 * Każdy <form data-validate> jest podpinany automatycznie po załadowaniu strony.
 *
 * Co robi:
 *  - nic nie pokazuje przy fokusie, w trakcie pierwszego pisania ani przy przechodzeniu Tabem przez puste pola,
 *  - błąd formatu pokazuje po opuszczeniu ZMIENIONEGO, niepustego pola (albo od razu po wpisaniu kompletu cyfr),
 *  - pusty wymagany zgłasza dopiero przy wysyłce,
 *  - pole z błędem sprawdza przy każdym znaku: błąd trwa, dopóki wartość jest zła, znika przy pierwszym znaku,
 *    który ją naprawia; powrót do pola ani samo wyjście z niego błędu nie usuwa (dotyczy też błędów z serwera),
 *  - konkretne komunikaty z WalidatoryPL.EXPLAIN („W adresie e-mail brakuje znaku @…”) zamiast ogólników,
 *  - przy nieudanej wysyłce: „Błąd: ” w <title>, podsumowanie z linkami + fokus, komunikaty przy polach;
 *    formularz jednopolowy: bez podsumowania, fokus w polu (+ ogłoszenie, gdy fokus już tam był),
 *  - link z podsumowania: otwiera <details>, przewija do etykiety/legendy, fokus bez drugiego przewinięcia,
 *  - nie przesuwa przycisku pod kursorem: błąd z opuszczenia pola pokazuje po puszczeniu przycisku myszy,
 *  - przełączenie karty/okna w trakcie pisania to nie „wyjście z pola”,
 *  - blokuje podwójną wysyłkę (aria-disabled + „Wysyłanie…”), odblokowuje po powrocie z bfcache,
 *  - pokazuje błędy z serwera (RFC 9457 / 422) tym samym wzorcem: FormValidation.showServerErrors(form, errors).
 *
 * Kontrakt HTML (pełny przykład: demo.html):
 *   <div class="error-summary" id="error-summary" tabindex="-1" hidden>
 *     <div role="alert"><h2>Wystąpił problem</h2><ul></ul></div>
 *   </div>                                              ← na górze <main>, nad <h1>
 *   <form data-validate data-error-summary="error-summary">   ← BEZ novalidate w HTML (bez JS działa walidacja natywna)
 *     <div class="field">
 *       <label for="email">Adres e-mail</label>
 *       <p class="hint" id="email-hint">…</p>
 *       <p class="error-message" id="email-error" hidden></p>
 *       <input id="email" name="email" type="email" autocomplete="email" required aria-describedby="email-hint"
 *              data-error-required="Wpisz adres e-mail">
 *     </div>
 *     <fieldset class="field" data-error-required="Wybierz …"> <legend>…</legend> <p class="error-message" …> … </fieldset>
 *   </form>
 *
 * Atrybuty pól:
 *   data-error-required | data-error-format | data-error-length | data-error-range | data-error-step → treść komunikatu
 *   data-rule="nip|regon|pesel|nrb|postal-pl|phone-pl|card|email" → reguła + konkretne komunikaty z walidatory-pl.js
 *     (type="email" dostaje regułę „email” automatycznie; data-explain="off" wyłącza konkretne komunikaty)
 *   data-format="postal-pl"          → formatowanie po opuszczeniu pola
 *   data-complete-length="10"        → sprawdź od razu po wpisaniu N cyfr
 * Pola ukryte warunkowo: `disabled` albo kontener [hidden] — nie są walidowane ani wysyłane.
 * Własny akordeon/zakładki: nasłuchuj `form:reveal` (detail = pole) i otwórz panel.
 * Wysyłka przez fetch: własny handler `submit` odpala się tylko dla poprawnego formularza (walidacja działa w fazie
 * capture i zatrzymuje zdarzenie). Po odpowiedzi 422: FormValidation.showServerErrors(form, body.errors);
 * po błędzie sieci: FormValidation.unlockForm(form) + trwały komunikat nad formularzem.
 */
(function (root) {
  'use strict';

  const W = root.WalidatoryPL;
  if (!W) {
    console.error('form-validation.js: najpierw załaduj walidatory-pl.js');
    return;
  }

  const TITLE_PREFIX = 'Error: ';
  const SENDING_LABEL = 'Przetwarzanie…';
  const FORMATTERS = { 'postal-pl': (v) => W.normalizePostalPl(v) ?? v };
  const ICON = // ck: warning-circle z Iconoir (liniowa, jak reszta ikon hf)
    '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.875" stroke-linecap="round" stroke-linejoin="round">' +
    '<path d="M12 7v6m0 4.01.01-.01"/><path d="M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z"/></svg>';

  const isChoice = (el) => el.type === 'radio' || el.type === 'checkbox';
  const ruleOf = (el) => el.dataset.rule || (el.type === 'email' ? 'email' : '');
  const tokens = (el, attr) => (el.getAttribute(attr) || '').split(/\s+/).filter(Boolean);
  const setTokens = (el, attr, list) => (list.length ? el.setAttribute(attr, list.join(' ')) : el.removeAttribute(attr));

  function initFormValidation(form) {
    if (form._fv) return form._fv;
    form.noValidate = true; // natywne dymki wyłączone dopiero, gdy działa JS
    const baseTitle = document.title.startsWith(TITLE_PREFIX) ? document.title.slice(TITLE_PREFIX.length) : document.title;
    const summary = document.getElementById(form.dataset.errorSummary) || form.querySelector('.error-summary');
    const dirty = new WeakSet(); // pola zmienione przez użytkownika
    const shown = new WeakSet(); // .field z widocznym błędem
    const lastMsg = new WeakMap(); // .field → bieżący komunikat (W6: tekst pozycji w podsumowaniu)
    let pointerOnSubmit = false; // wciśnięty (jeszcze nie puszczony) przycisk wysyłki
    let pendingBlur = null; // .field do oceny po puszczeniu przycisku

    // Jeden region na żywo na formularz: ogłasza błędy pokazane po opuszczeniu pola (fokus jest już w następnym polu).
    const live = Object.assign(document.createElement('div'), { className: 'visually-hidden' });
    live.setAttribute('aria-live', 'polite');
    form.append(live);
    let liveTimer;
    let announcedBox = null; // pole, którego błąd siedzi w regionie – po poprawce czyścimy, żeby czytnik nie trafił na nieaktualny tekst
    const announce = (msg, box = null) => {
      clearTimeout(liveTimer);
      live.textContent = '';
      announcedBox = msg ? box : null;
      if (msg) liveTimer = setTimeout(() => (live.textContent = msg), 100);
    };

    // ck: pola zagnieżdżone (grupa „Sposób płatności” zawiera pola karty, BLIK, PO) – każda kontrolka należy tylko do najbliższego .field,
    // inaczej błąd pola karty pojawia się drugi raz na całej grupie (podwójny wpis w podsumowaniu i czerwona ramka wokół metod płatności)
    const own = (box) => [...box.querySelectorAll('input, select, textarea')].filter((el) => el.closest('.field') === box);
    const controls = (box) => own(box).filter((el) => el.willValidate && !el.closest('[hidden]'));

    const boxes = () => {
      const seen = new Set();
      for (const el of form.elements) {
        if (!el.willValidate || el.closest('[hidden]')) continue;
        const box = el.closest('.field');
        if (box) seen.add(box);
      }
      return [...seen];
    };

    function errorEl(box) {
      let err = [...box.querySelectorAll('.error-message')].find((e) => e.closest('.field') === box);
      if (!err) {
        err = Object.assign(document.createElement('p'), { className: 'error-message', hidden: true });
        const after = box.querySelector('.hint') || box.querySelector('legend, label');
        after ? after.after(err) : box.prepend(err);
      }
      if (!err.id) err.id = `${controls(box)[0]?.id || box.id || 'field'}-error`;
      return err;
    }

    const blank = new WeakSet(); // wymagane pola wypełnione samymi spacjami – traktujemy jak puste

    function messageFor(el, box) {
      const d = { ...box.dataset, ...el.dataset };
      const v = el.validity;
      const label = (box.querySelector('legend, label')?.textContent || el.name).replace(/\(opcjonalnie\)/i, '').trim();
      if (v.valueMissing || blank.has(el)) return d.errorRequired || `Fill in the field "${label}"`;
      if (v.badInput) return d.errorFormat || `Enter a valid value in the field "${label}"`;
      if (v.stepMismatch) return d.errorStep || d.errorFormat || `Check the value in the field "${label}"`;
      if (v.rangeUnderflow || v.rangeOverflow) return d.errorRange || d.errorFormat || `Check the value in the field "${label}"`;
      if (v.tooShort || v.tooLong) return d.errorLength || d.errorFormat || `Check the length of the field "${label}"`;
      const explain = el.dataset.explain !== 'off' && W.EXPLAIN[ruleOf(el)];
      const specific = explain && el.value.trim() ? explain(el.value, el) : null;
      return specific || d.errorFormat || `Check the format of the field "${label}"`;
    }

    function check(box) {
      let first = null;
      for (const el of controls(box)) {
        const rule = W.RULES[ruleOf(el)];
        const onlySpaces = el.required && !isChoice(el) && el.value !== '' && el.value.trim() === '';
        if (onlySpaces) blank.add(el);
        else blank.delete(el);
        if (onlySpaces) el.setCustomValidity('blank');
        else if (rule) el.setCustomValidity(el.value.trim() && !rule(el.value, el) ? 'rule' : ''); // "" zdejmuje błąd (pole: reguły grupowe)
        else if (el.validity.customError) el.setCustomValidity('');
        if (!first && !el.validity.valid) first = { box, el, msg: messageFor(el, box) };
      }
      return first;
    }

    function show({ box, el, msg }, { speak = false } = {}) {
      const err = errorEl(box);
      const prefix = Object.assign(document.createElement('span'), { className: 'visually-hidden', textContent: 'Error: ' });
      err.innerHTML = ICON;
      err.append(prefix, msg);
      err.hidden = false;
      lastMsg.set(box, msg);
      box.classList.add('field--error');
      for (const c of controls(box)) {
        if (!isChoice(c) && (c === el || !c.validity.valid)) c.setAttribute('aria-invalid', 'true');
        else c.removeAttribute('aria-invalid');
      }
      const target = box.matches('fieldset') ? box : el; // grupy: opis na <fieldset>, pola: na <input>
      setTokens(target, 'aria-describedby', [...new Set([...tokens(target, 'aria-describedby'), err.id])]);
      shown.add(box);
      if (speak) announce(msg, box);
    }

    function clear(box) {
      const err = errorEl(box);
      err.hidden = true;
      err.textContent = '';
      box.classList.remove('field--error');
      for (const t of [box, ...own(box)]) {
        t.removeAttribute('aria-invalid');
        setTokens(t, 'aria-describedby', tokens(t, 'aria-describedby').filter((id) => id !== err.id));
      }
      shown.delete(box);
      lastMsg.delete(box);
      if (announcedBox === box) announce('');
    }

    // W6 (14.10): podsumowanie na bieżąco — pozycja znika, gdy pole nie ma już błędu (także pole ukryte/wyłączone), przy zerze znika lista
    function refreshSummary() {
      if (!summary || summary.hidden) return;
      for (const li of [...summary.querySelectorAll('li')]) {
        const a = li.querySelector('a');
        const target = document.getElementById(decodeURIComponent(a?.hash.slice(1) || ''));
        const box = target?.closest('.field');
        if (!target || !target.willValidate || target.closest('[hidden]') || !box || !shown.has(box)) { li.remove(); continue; }
        const msg = lastMsg.get(box);
        if (msg && a.textContent !== msg) a.textContent = msg; // np. „Wpisz adres e-mail” → „W adresie e-mail brakuje znaku @”
      }
      if (!summary.querySelector('li')) {
        summary.hidden = true;
        if (document.title.startsWith(TITLE_PREFIX)) document.title = baseTitle;
      }
    }

    function renderSummary(errors) {
      summary.querySelector('ul').replaceChildren(
        ...errors.map(({ el, msg }) => {
          const li = document.createElement('li');
          li.append(Object.assign(document.createElement('a'), { href: `#${el.id}`, textContent: msg }));
          return li;
        })
      );
      summary.hidden = false;
    }

    // Po nieudanej wysyłce (klient albo serwer): tytuł + podsumowanie z fokusem, a w formularzu jednopolowym fokus w polu.
    function reportErrors(errors) {
      announce(''); // wycisz zaległe ogłoszenie z opuszczenia pola — teraz mówi podsumowanie albo pole
      document.title = TITLE_PREFIX + baseTitle;
      // ck: przycisk w środku formularza (Apple Pay / Google Pay – data-fv-do-pola na <form>) albo błędy tylko w sekcji tuż nad
      // przyciskiem (zgody – [data-fv-do-pola]): fokus i przewinięcie do pierwszego pola z błędem, nie do podsumowania na górze strony
      const doPola = form.dataset.fvDoPola === 'true' || errors.every((r) => r.box.closest('[data-fv-do-pola]'));
      if (boxes().length === 1 || !summary || doPola) {
        if (summary && doPola) renderSummary(errors);   // lista na górze zostaje aktualna (powrót z dowolnego miejsca)
        const el = errors[0].el;
        const hadFocus = document.activeElement === el;
        focusControl(el, { block: doPola ? 'center' : 'nearest' });
        if (hadFocus) announce(errors[0].msg, errors[0].box); // fokus się nie zmienił, więc czytnik sam nie przeczyta opisu pola
      } else {
        renderSummary(errors);
        summary.focus();
      }
    }

    // --- zdarzenia -------------------------------------------------------------------------------

    form.addEventListener('input', (e) => {
      const el = e.target;
      const box = el.closest?.('.field');
      if (!box || !el.willValidate) return;
      dirty.add(el);
      if (shown.has(box)) {
        // nagradzaj wcześnie: pole z błędem sprawdzane przy każdym znaku; podsumowanie idzie za polem (W6)
        const r = check(box);
        r ? show(r) : clear(box);
        return refreshSummary();
      }
      const len = Number(el.dataset.completeLength);
      if (len && el.value.replace(/\D/g, '').length >= len) {
        const r = check(box); // pola o stałej długości: ocena po wpisaniu kompletu cyfr
        if (r) show(r, { speak: true });
      }
    });

    form.addEventListener('focusout', (e) => {
      const el = e.target;
      const box = el.closest?.('.field');
      if (!box || !el.willValidate) return;
      const fmt = FORMATTERS[el.dataset.format];
      if (fmt && el.value.trim()) el.value = fmt(el.value);
      if (isChoice(el) || box.contains(e.relatedTarget)) return; // grupy: dopiero przy wysyłce; fokus został w grupie
      if (shown.has(box)) return; // pole z błędem ocenia `input`; samo wyjście błędu nie zmienia (także błędu serwera)
      if (!document.hasFocus()) return; // przełączenie karty/okna to nie „wyjście z pola”
      if (summary?.contains(e.relatedTarget)) return; // fokus przeniósł skrypt po wysyłce
      if (!dirty.has(el) || !el.value.trim()) return; // karz późno: nie oceniaj pól nieruszonych ani pustych
      // Wciśnięty (myszą/palcem) przycisk wysyłki: nie przesuwaj go pod kursorem – oceń po puszczeniu albo przy wysyłce.
      // Tab na przycisk to zwykłe wyjście z pola: klawiaturze przesunięcie nie przeszkadza, błąd pokazujemy od razu.
      if (pointerOnSubmit) return void (pendingBlur = box);
      const r = check(box);
      if (r) show(r, { speak: true });
    });

    let releaseTimer;
    form.addEventListener('pointerdown', (e) => {
      if (!e.target.closest?.('[type="submit"]')) return;
      pointerOnSubmit = true;
      clearTimeout(releaseTimer);
    });
    const release = () => {
      if (!pointerOnSubmit) return;
      clearTimeout(releaseTimer);
      // Po `click`/`submit` (submit zeruje pendingBlur). Zapas czasu, bo na dotyku fokus i `click` przychodzą po `pointerup`.
      // Gdy kursor zjechał z przycisku i wysyłki nie było – pokaż odroczony błąd.
      releaseTimer = setTimeout(() => {
        pointerOnSubmit = false;
        if (!pendingBlur) return;
        const r = check(pendingBlur);
        pendingBlur = null;
        if (r) show(r, { speak: true });
      }, 400);
    };
    document.addEventListener('pointerup', release);
    document.addEventListener('pointercancel', release);

    // Faza capture: walidacja zawsze przed handlerami strony (np. wysyłką przez fetch), niezależnie od kolejności skryptów.
    form.addEventListener(
      'submit',
      (e) => {
        pendingBlur = null;
        if (e.submitter?.formNoValidate) return; // „Zapisz szkic”, „Wstecz”
        if (form.dataset.submitting === 'true') {
          e.preventDefault(); // podwójne kliknięcie
          e.stopImmediatePropagation();
          return;
        }
        const errors = [];
        for (const box of boxes()) {
          const r = check(box);
          if (r) {
            errors.push(r);
            show(r);
          } else if (shown.has(box)) clear(box);
        }
        if (errors.length) {
          e.preventDefault();
          e.stopImmediatePropagation();
          reportErrors(errors);
          return;
        }
        if (summary) summary.hidden = true;
        document.title = baseTitle;
        lockForm(form, e.submitter);
      },
      true
    );

    // Pole ukryte/wyłączone po pokazaniu błędu (np. odznaczone „Chcę fakturę”): zdejmij błąd i pozycję z podsumowania.
    // W6 (14.10): pole z błędem poprawione wyborem (radio, checkbox, lista) też zdejmuje błąd od razu — jak `input` przy znaku.
    form.addEventListener('change', (e) => {
      for (const box of form.querySelectorAll('.field')) {
        if (shown.has(box) && !controls(box).length) clear(box);
      }
      const box = e.target?.closest?.('.field');
      if (box && shown.has(box) && e.target.willValidate) {
        const r = check(box);
        r ? show(r) : clear(box);
      }
      refreshSummary();
    });

    summary?.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#"]');
      const el = a && document.getElementById(decodeURIComponent(a.hash.slice(1)));
      if (!el) return;
      e.preventDefault();
      focusControl(el);
    });

    // bfcache: po „Wstecz” strona wraca z zablokowanym przyciskiem — odblokuj.
    root.addEventListener('pageshow', (e) => e.persisted && unlockForm(form));

    // Błędy z serwera (odpowiedź 422, RFC 9457): [{ pointer: '#/email', detail: '…' }] | [{ name, detail }] | { email: '…' }
    function showServerErrors(list) {
      unlockForm(form);
      const items = Array.isArray(list) ? list : Object.entries(list || {}).map(([name, detail]) => ({ name, detail }));
      const errors = [];
      for (const it of items) {
        const name = it.name || String(it.pointer || '').replace(/^#\//, '').split('/')[0];
        const found = name && form.elements.namedItem(name);
        const el = found && typeof found.length === 'number' && !found.tagName ? found[0] : found; // RadioNodeList → pierwsza opcja
        const box = el?.closest?.('.field');
        if (!box) continue;
        const r = { box, el, msg: it.detail || it.message || messageFor(el, box) };
        show(r);
        errors.push(r);
      }
      if (errors.length) reportErrors(errors);
      return errors.length > 0;
    }

    // Błędy wyrenderowane przez serwer w HTML (odpowiedź 422 bez JS): zarejestruj je i ustaw fokus na podsumowaniu.
    for (const box of form.querySelectorAll('.field')) {
      if (box.querySelector('.error-message:not([hidden])')) shown.add(box);
    }
    if (summary && !summary.hidden) summary.focus();

    // ck: ocena jednego pola po wyniku asynchronicznym (VIES) — pokazuje albo zdejmuje błąd bez czekania na wysyłkę
    function revalidate(el) {
      const box = el.closest('.field');
      if (!box || !el.willValidate) return null;
      const r = check(box);
      if (r) show(r, { speak: true });
      else if (shown.has(box)) clear(box);
      return r;
    }

    // stan bez błędów (okno otwarte ponownie, „Wyślij kolejne”): pola, podsumowanie, tytuł i region na żywo
    function clearAll() {
      for (const box of form.querySelectorAll('.field')) if (shown.has(box) || box.classList.contains('field--error')) clear(box);
      if (summary) { summary.hidden = true; summary.querySelector('ul')?.replaceChildren(); }
      if (document.title.startsWith(TITLE_PREFIX)) document.title = document.title.slice(TITLE_PREFIX.length); // tylko prefiks — strona mogła zmienić tytuł (widoki konta)
      announce('');
    }

    form._fv = { showServerErrors, revalidate, clear: clearAll, check: () => boxes().map(check).filter(Boolean) };
    return form._fv;
  }

  function focusControl(el, { block = 'start' } = {}) {
    for (let p = el.parentElement; p; p = p.parentElement) if (p.tagName === 'DETAILS' && !p.open) p.open = true;
    el.dispatchEvent(new CustomEvent('form:reveal', { bubbles: true, detail: el })); // hook dla własnych akordeonów
    const box = el.closest('.field');
    if (block === 'nearest' || block === 'center') {
      (box || el).scrollIntoView({ block }); // nearest: np. newsletter w stopce – tylko gdy trzeba; center: pole z błędem na środku ekranu
    } else {
      const legend = box?.matches('fieldset') ? box.querySelector('legend') : null;
      const label = el.id ? document.querySelector(`label[for="${CSS.escape(el.id)}"]`) : null;
      (legend || label || el).scrollIntoView({ block: 'start' }); // scroll-margin-top w CSS omija przyklejony nagłówek
    }
    el.focus({ preventScroll: true });
  }

  function lockForm(form, button = form.querySelector('[type="submit"]')) {
    form.dataset.submitting = 'true';
    if (!button) return;
    button.setAttribute('aria-disabled', 'true'); // nie `disabled`: przycisk zostaje w kolejności fokusu
    button.setAttribute('aria-busy', 'true');
    button.style.minWidth = button.getBoundingClientRect().width + 'px'; // ck: zamrożona szerokość
    const t = button.querySelector('[data-fv-label], .ck-btn__t');
    const ikona = button.querySelector('svg');
    if (ikona) { button.dataset.icon = ikona.outerHTML; const sp = document.getElementById('ck-ik-spinner'); if (sp) ikona.outerHTML = sp.innerHTML.replace('hf-ik', 'hf-ik ck-spin'); }
    const prop = t ? null : button.tagName === 'INPUT' ? 'value' : 'textContent';
    button.dataset.label = t ? t.textContent : button[prop];
    const label = form.dataset.fvWysylanie || SENDING_LABEL; // np. „Wysyłanie…” w formularzu zapytania
    if (t) t.textContent = label; else button[prop] = label;
    form._lockedButton = button;
  }

  function unlockForm(form) {
    delete form.dataset.submitting;
    const button = form._lockedButton;
    if (!button?.dataset.label) return;
    const t = button.querySelector('[data-fv-label], .ck-btn__t');
    if (t) t.textContent = button.dataset.label; else button[button.tagName === 'INPUT' ? 'value' : 'textContent'] = button.dataset.label;
    if (button.dataset.icon) { const sp = button.querySelector('svg'); if (sp) sp.outerHTML = button.dataset.icon; delete button.dataset.icon; }
    delete button.dataset.label;
    button.style.minWidth = '';
    button.removeAttribute('aria-disabled');
    button.removeAttribute('aria-busy');
  }

  const initAll = (scope = document) => scope.querySelectorAll('form[data-validate]').forEach(initFormValidation);

  root.FormValidation = {
    init: initFormValidation,
    initAll,
    focusControl,
    lockForm,
    unlockForm,
    clear: (form) => initFormValidation(form).clear(),
    showServerErrors: (form, errors) => initFormValidation(form).showServerErrors(errors),
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => initAll());
  else initAll();
})(window);
