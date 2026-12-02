/* ck-walidatory.js — kopia Wszystkie-pliki-md/formularze-walidacja/scripts/walidatory-pl.js + formaty numerów VAT UE (kasa ALL4JETS, PLAN J 4.4). */
/* walidatory-pl.js — polskie identyfikatory i formaty + konkretne komunikaty błędów.
 *
 * Zwykły skrypt (bez modułów ES): działa z file://, w WordPressie przez wp_enqueue_script
 * i w node przez require(). W przeglądarce API jest w window.WalidatoryPL.
 *
 * Zasada „wybaczającego formatu”: przyjmij spacje, myślniki i prefiks PL/+48, znormalizuj,
 * dopiero potem sprawdź. Te same reguły uruchom na serwerze (przepisz 1:1 do PHP).
 *  - is*()        → true/false dla surowego tekstu z pola,
 *  - normalize*() → wartość do zapisu albo null,
 *  - EXPLAIN[reguła](wartość) → konkretny komunikat, co jest źle (albo null, gdy wartość poprawna).
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.WalidatoryPL = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const weighted = (s, weights) => weights.reduce((sum, w, i) => sum + w * Number(s[i]), 0);
  const repeated = (s) => /^(\d)\1+$/.test(s); // 1111111111 przechodzi sumę NIP, ale nie jest wydawany
  const digitsWord = (n) => {
    const last = n % 10, lastTwo = n % 100;
    if (n === 1) return '1 digit';
    if (last >= 2 && last <= 4 && !(lastTwo >= 12 && lastTwo <= 14)) return `${n} digits`;
    return `${n} digits`;
  };

  /* --- NIP: 10 cyfr, wagi 6,5,7,2,3,4,5,6,7, suma mod 11 = 10. cyfra (reszta 10 → nieważny) --- */
  const nipDigits = (input) => String(input).trim().toUpperCase().replace(/[\s.‐-―-]/g, '').replace(/^PL/, '');
  function isValidNip(input) {
    const s = nipDigits(input);
    if (!/^\d{10}$/.test(s) || repeated(s)) return false;
    const c = weighted(s, [6, 5, 7, 2, 3, 4, 5, 6, 7]) % 11;
    return c !== 10 && c === Number(s[9]);
  }

  /* --- REGON: 9 cyfr (wagi 8,9,2,3,4,5,6,7) albo 14 (pierwsze 9 = REGON-9, wagi 2,4,8,5,0,9,7,3,6,1,2,4,8); reszta 10 → 0 --- */
  function isValidRegon(input) {
    const s = String(input).replace(/[\s-]/g, '');
    const ok = (str, w) => (weighted(str, w) % 11) % 10 === Number(str[w.length]);
    const W9 = [8, 9, 2, 3, 4, 5, 6, 7];
    const W14 = [2, 4, 8, 5, 0, 9, 7, 3, 6, 1, 2, 4, 8];
    if (repeated(s)) return false;
    if (/^\d{9}$/.test(s)) return ok(s, W9);
    if (/^\d{14}$/.test(s)) return ok(s, W9) && ok(s, W14);
    return false;
  }

  /* --- PESEL: 11 cyfr, wagi 1,3,7,9…, poprawna data (stulecie w miesiącu). Zbieraj tylko, gdy wymaga tego prawo --- */
  function isValidPesel(input) {
    const s = String(input).replace(/\s/g, '');
    if (!/^\d{11}$/.test(s)) return false;
    if ((10 - (weighted(s, [1, 3, 7, 9, 1, 3, 7, 9, 1, 3]) % 10)) % 10 !== Number(s[10])) return false;
    const centuryByOffset = { 0: 1900, 20: 2000, 40: 2100, 60: 2200, 80: 1800 };
    const rawMonth = Number(s.slice(2, 4));
    const offset = Math.floor(rawMonth / 20) * 20;
    const y = centuryByOffset[offset] + Number(s.slice(0, 2));
    const m = rawMonth - offset;
    const d = Number(s.slice(4, 6));
    const date = new Date(Date.UTC(y, m - 1, d));
    return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
  }
  const peselSex = (pesel) => (Number(String(pesel).replace(/\s/g, '')[9]) % 2 === 0 ? 'K' : 'M');

  /* --- NRB / IBAN PL: 26 cyfr albo PL + 26 cyfr, mod 97 = 1 --- */
  function isValidNrb(input) {
    let s = String(input).replace(/[\s-]/g, '').toUpperCase();
    if (/^\d{26}$/.test(s)) s = 'PL' + s;
    if (!/^PL\d{26}$/.test(s)) return false;
    const rearranged = (s.slice(4) + s.slice(0, 4)).replace(/[A-Z]/g, (ch) => String(ch.charCodeAt(0) - 55));
    let mod = 0;
    for (const ch of rearranged) mod = (mod * 10 + Number(ch)) % 97;
    return mod === 1;
  }
  const formatNrb = (input) => {
    const d = String(input).replace(/\D/g, '');
    return d.length === 26 ? `${d.slice(0, 2)} ${d.slice(2).replace(/(\d{4})(?=\d)/g, '$1 ')}` : String(input);
  };

  /* --- Kod pocztowy PL: „00950”, „00 - 950” → „00-950”. Dla innych krajów nie stosuj --- */
  function normalizePostalPl(input) {
    const s = String(input).trim();
    if (!/^[\d\s-]+$/.test(s)) return null;
    const d = s.replace(/\D/g, '');
    return d.length === 5 ? `${d.slice(0, 2)}-${d.slice(2)}` : null;
  }
  const isValidPostalPl = (input) => normalizePostalPl(input) !== null;

  /* --- Telefon PL → E.164 (+48XXXXXXXXX). Numery zagraniczne: libphonenumber-js --- */
  function normalizePhonePl(input) {
    let s = String(input).trim().replace(/[\s\-().]/g, '');
    if (s.startsWith('00')) s = '+' + s.slice(2);
    if (/^\+48\d{9}$/.test(s)) return s;
    if (/^\d{9}$/.test(s)) return '+48' + s;
    return null;
  }
  const isValidPhonePl = (input) => normalizePhonePl(input) !== null;

  /* --- Karta: 12–19 cyfr + Luhn. Zwykle pola karty daje bramka w iframe — wtedy nie waliduj sam --- */
  function isValidCardNumber(input) {
    const s = String(input).replace(/[\s-]/g, '');
    if (!/^\d{12,19}$/.test(s)) return false;
    let sum = 0;
    for (let i = 0; i < s.length; i++) {
      let n = Number(s[s.length - 1 - i]);
      if (i % 2 === 1) { n *= 2; if (n > 9) n -= 9; }
      sum += n;
    }
    return sum % 10 === 0;
  }

  /* --- E-mail: lekko „coś@coś.domena”, końcówka domeny ≥ 2 znaki. Nie pisz ścisłego regexa RFC --- */
  const isValidEmail = (input) => /^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/.test(String(input).trim());

  /* Podpowiedź literówki w domenie („Czy chodziło Ci o …?”). Nigdy nie poprawiaj automatycznie. */
  const COMMON_DOMAINS = ['gmail.com', 'wp.pl', 'o2.pl', 'onet.pl', 'interia.pl', 'op.pl', 'outlook.com', 'hotmail.com', 'icloud.com', 'yahoo.com', 'poczta.fm', 'tlen.pl'];
  function suggestEmailDomain(input) {
    const [local, domain] = String(input).trim().toLowerCase().split('@');
    if (!local || !domain || COMMON_DOMAINS.includes(domain)) return null;
    const dist = (a, b) => {
      const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
      for (let j = 1; j <= b.length; j++) dp[0][j] = j;
      for (let i = 1; i <= a.length; i++)
        for (let j = 1; j <= b.length; j++)
          dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      return dp[a.length][b.length];
    };
    const best = COMMON_DOMAINS.map((d) => [d, dist(domain, d)]).sort((a, b) => a[1] - b[1])[0];
    return best && best[1] > 0 && best[1] <= 2 ? `${local}@${best[0]}` : null;
  }

  /* --- Konkretne komunikaty: co jest źle + jak naprawić (Baymard: 4–7 wariantów dla trudnych pól) --- */
  const EXPLAIN = {
    email(v) {
      const s = String(v).trim();
      if (isValidEmail(s)) return null;
      if (/\s/.test(s)) return 'An e-mail address cannot contain spaces';
      const at = (s.match(/@/g) || []).length;
      if (at === 0) return 'The e-mail address is missing the @ sign, e.g. john@company.com';
      if (at > 1) return 'An e-mail address can only contain one @ sign';
      const [local, domain] = s.split('@');
      if (!local) return 'Enter the mailbox name before the @ sign, e.g. john@company.com';
      if (!domain) return 'Enter the domain after the @ sign, e.g. company.com';
      if (!domain.includes('.')) return 'Add the domain ending, e.g. .pl or .com';
      return 'The domain ending must have at least 2 characters, e.g. .pl or .com';
    },
    nip(v) {
      if (isValidNip(v)) return null;
      const raw = String(v).trim().toUpperCase().replace(/[\s.‐-―-]/g, '');
      if (/^[A-Z]{2}/.test(raw) && !raw.startsWith('PL')) return 'Enter a Polish VAT number (NIP) – 10 digits, without another country code';
      const s = nipDigits(v);
      if (/\D/.test(s)) return 'A VAT number (NIP) consists of digits – remove letters and other characters, e.g. 123-456-32-18';
      if (s.length !== 10) return `A VAT number (NIP) has 10 digits – you entered ${digitsWord(s.length)}`;
      return 'Check the VAT number (NIP) – one of the digits is wrong or two have been swapped';
    },
    'postal-pl'(v) {
      if (isValidPostalPl(v)) return null;
      const s = String(v).trim();
      if (!/^[\d\s-]+$/.test(s)) return 'A postcode consists of digits, e.g. 00-950';
      return `A postcode has 5 digits – you entered ${digitsWord(s.replace(/\D/g, '').length)}, e.g. 00-950`;
    },
    'phone-pl'(v) {
      if (isValidPhonePl(v)) return null;
      const s = String(v).trim().replace(/[\s\-().]/g, '');
      if (/[^\d+]/.test(s)) return 'A phone number consists of digits, e.g. 600 700 800';
      if (/^(\+|00)(?!48)/.test(s)) return 'Enter a Polish number (9 digits) or a number with the +48 prefix';
      const d = s.replace(/^(\+48|0048)/, '').replace(/\D/g, '');
      return `A phone number has 9 digits – you entered ${digitsWord(d.length)}, e.g. 600 700 800`;
    },
    nrb(v) {
      if (isValidNrb(v)) return null;
      const d = String(v).replace(/[\s-]/g, '').toUpperCase().replace(/^PL/, '');
      if (/\D/.test(d)) return 'An account number consists of digits (optionally with PL at the start)';
      if (d.length !== 26) return `An account number has 26 digits – you entered ${digitsWord(d.length)}`;
      return 'Check the account number – one of the digits is wrong';
    },
    pesel(v) {
      if (isValidPesel(v)) return null;
      const d = String(v).replace(/\s/g, '');
      if (/\D/.test(d)) return 'A PESEL number consists of digits';
      if (d.length !== 11) return `A PESEL number has 11 digits – you entered ${digitsWord(d.length)}`;
      return 'Check the PESEL number – one of the digits is wrong';
    },
    regon(v) {
      if (isValidRegon(v)) return null;
      const d = String(v).replace(/[\s-]/g, '');
      if (/\D/.test(d)) return 'A REGON number consists of digits';
      if (d.length !== 9 && d.length !== 14) return `A REGON number has 9 or 14 digits – you entered ${digitsWord(d.length)}`;
      return 'Check the REGON number – one of the digits is wrong';
    },
    card(v) {
      if (isValidCardNumber(v)) return null;
      const d = String(v).replace(/[\s-]/g, '');
      if (/\D/.test(d)) return 'A card number consists of digits';
      if (d.length < 12 || d.length > 19) return 'A card number has 12 to 19 digits – check that it is complete';
      return 'Check the card number – one of the digits is wrong';
    },
  };

  /* Rejestr reguł dla data-rule="…" w form-validation.js */
  const RULES = {
    nip: isValidNip,
    regon: isValidRegon,
    pesel: isValidPesel,
    nrb: isValidNrb,
    'postal-pl': isValidPostalPl,
    'phone-pl': isValidPhonePl,
    card: isValidCardNumber,
    email: isValidEmail,
  };

  return {
    isValidNip, isValidRegon, isValidPesel, peselSex, isValidNrb, formatNrb,
    normalizePostalPl, isValidPostalPl, normalizePhonePl, isValidPhonePl,
    isValidCardNumber, isValidEmail, suggestEmailDomain, RULES, EXPLAIN,
  };
});

/* ── ck: numery VAT UE (format według kraju; ten sam katalog trzeba przepisać do PHP — woocommerce-faktura-nip) ── */
(function (W) {
  'use strict';
  if (!W) return;
  // prefiks VIES ≠ ISO tylko dla Grecji (EL). Opis = treść komunikatu „Numer VAT z … to …”.
  const VAT = {
    AT: ['AT', /^U\d{8}$/, 'ATU and 8 digits', 'ATU12345678', 'from Austria'], BE: ['BE', /^[01]\d{9}$/, 'BE and 10 digits', 'BE0123456789', 'from Belgium'],
    BG: ['BG', /^\d{9,10}$/, 'BG and 9 or 10 digits', 'BG123456789', 'from Bulgaria'], HR: ['HR', /^\d{11}$/, 'HR and 11 digits', 'HR12345678901', 'from Croatia'],
    CY: ['CY', /^\d{8}[A-Z]$/, 'CY, 8 digits and a letter', 'CY12345678X', 'from Cyprus'], CZ: ['CZ', /^\d{8,10}$/, 'CZ and 8 to 10 digits', 'CZ12345678', 'from Czechia'],
    DK: ['DK', /^\d{8}$/, 'DK and 8 digits', 'DK12345678', 'from Denmark'], EE: ['EE', /^\d{9}$/, 'EE and 9 digits', 'EE123456789', 'from Estonia'],
    FI: ['FI', /^\d{8}$/, 'FI and 8 digits', 'FI12345678', 'from Finland'], FR: ['FR', /^[0-9A-HJ-NP-Z]{2}\d{9}$/, 'FR, 2 characters and 9 digits', 'FR12345678901', 'from France'],
    GR: ['EL', /^\d{9}$/, 'EL and 9 digits', 'EL123456789', 'from Greece'], ES: ['ES', /^[A-Z0-9]\d{7}[A-Z0-9]$/, 'ES and 9 characters', 'ESX1234567X', 'from Spain'],
    NL: ['NL', /^\d{9}B\d{2}$/, 'NL, 9 digits, B and 2 digits', 'NL123456789B01', 'from the Netherlands'], IE: ['IE', /^\d[A-Z0-9+*]\d{5}[A-W][A-I]?$/, 'IE and 8 or 9 characters', 'IE1234567T', 'from Ireland'],
    LT: ['LT', /^(\d{9}|\d{12})$/, 'LT and 9 or 12 digits', 'LT123456789', 'from Lithuania'], LU: ['LU', /^\d{8}$/, 'LU and 8 digits', 'LU12345678', 'from Luxembourg'],
    LV: ['LV', /^\d{11}$/, 'LV and 11 digits', 'LV12345678901', 'from Latvia'], MT: ['MT', /^\d{8}$/, 'MT and 8 digits', 'MT12345678', 'from Malta'],
    DE: ['DE', /^\d{9}$/, 'DE and 9 digits', 'DE123456789', 'from Germany'], PL: ['PL', /^\d{10}$/, '10 digits', '5260250995', 'from Poland'],
    PT: ['PT', /^\d{9}$/, 'PT and 9 digits', 'PT123456789', 'from Portugal'], RO: ['RO', /^\d{2,10}$/, 'RO and 2 to 10 digits', 'RO1234567', 'from Romania'],
    SK: ['SK', /^\d{10}$/, 'SK and 10 digits', 'SK1234567890', 'from Slovakia'], SI: ['SI', /^\d{8}$/, 'SI and 8 digits', 'SI12345678', 'from Slovenia'],
    SE: ['SE', /^\d{10}01$/, 'SE and 12 digits (ending in 01)', 'SE123456789001', 'from Sweden'], HU: ['HU', /^\d{8}$/, 'HU and 8 digits', 'HU12345678', 'from Hungary'],
    IT: ['IT', /^\d{11}$/, 'IT and 11 digits', 'IT12345678901', 'from Italy'],
  };
  const PREFIKSY = Object.fromEntries(Object.entries(VAT).map(([k, v]) => [v[0], k]));

  /* „DE 123-456-789”, „de123456789”, „123456789” (kraj DE) → { kraj, prefiks, cyfry, zapis: 'DE123456789' } */
  function normalizeVat(input, kraj) {
    let s = String(input || '').toUpperCase().replace(/[\s.‐-―\-\/]/g, '');
    if (!s) return null;
    const m = s.match(/^([A-Z]{2})(.*)$/);
    let prefiks = null;
    if (m && PREFIKSY[m[1]] && !(kraj === 'ES' && /^[A-Z]\d/.test(s) && !PREFIKSY[s.slice(0, 2)])) { prefiks = m[1]; s = m[2]; }
    const k = prefiks ? PREFIKSY[prefiks] : kraj;
    if (!k || !VAT[k]) return { kraj: k, prefiks, cyfry: s, zapis: (prefiks || '') + s, nieznany: true };
    return { kraj: k, prefiks: prefiks || VAT[k][0], cyfry: s, zapis: (k === 'PL' ? '' : VAT[k][0]) + s, wpisanyPrefiks: prefiks };
  }

  W.VAT = VAT;
  W.normalizeVat = normalizeVat;
  /* format numeru dla kraju z pola „Kraj” (null = poprawny) */
  W.vatProblem = function (input, kraj) {
    const n = normalizeVat(input, kraj);
    if (!n) return null;
    if (kraj && n.wpisanyPrefiks && n.kraj !== kraj && VAT[kraj])
      return `The number starts with ${n.wpisanyPrefiks}, but the selected country is ${(document.querySelector('#kraj option:checked') || {}).textContent || kraj} – correct the number or the country`;
    const def = VAT[n.kraj];
    if (!def) return null;
    if (n.kraj === 'PL') return W.EXPLAIN.nip(n.cyfry);
    if (!def[1].test(n.cyfry)) return `A VAT number ${def[4]} is ${def[2]}, e.g. ${def[3]}`;
    return null;
  };
})(typeof self !== 'undefined' ? self.WalidatoryPL : null);

/* ── runda M (12.10, PLAN M krok 4): data urodzenia — data-rule="data-ur" na trzech polach jednego fieldsetu [data-ur]
   Kontrakt (hf.data_ur): <fieldset class="field" data-ur data-ur-min="16" data-ur-max="100"> z polami [data-ur-czesc="d|m|r"].
   Reguła jest grupowa: błąd trafia do JEDNEGO pola, które go powoduje (31.02 → dzień, przyszły rok → rok, wiek → rok);
   puste pola zgłasza `required` (każde pole ma własne data-error-required). Wymaga ck-form-validation.js z rule(wartość, pole). ── */
(function (W) {
  'use strict';
  if (!W) return;
  const MIES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const dniWMies = (m, r) => new Date(Date.UTC(r, m, 0)).getUTCDate();
  function czesci(el) {
    const g = el && el.closest ? el.closest('[data-ur]') : null;
    const v = (k) => ((g && g.querySelector(`[data-ur-czesc="${k}"]`)) || {}).value || '';
    return { g, d: v('d').trim(), m: v('m').trim(), r: v('r').trim() };
  }
  /* { pole: 'd' | 'm' | 'r', msg } albo null; dzis — do testów (domyślnie dziś według zegara przeglądarki) */
  function problem(el, dzis) {
    const { g, d, m, r } = czesci(el);
    if (!g) return null;
    const D = Number(d), M = Number(m), R = Number(r);
    if (d && (!/^\d{1,2}$/.test(d) || D < 1 || D > 31)) return { pole: 'd', msg: 'The day is a number from 1 to 31' };
    if (m && (!/^\d{1,2}$/.test(m) || M < 1 || M > 12)) return { pole: 'm', msg: 'The month is a number from 1 to 12' };
    if (r && !/^\d{4}$/.test(r)) return { pole: 'r', msg: 'Rok wpisz w 4 cyfrach, np. 1994' };
    if (!(d && m && r)) return null;
    const dni = dniWMies(M, R);
    if (D > dni) {
      const nazwa = MIES[M - 1].charAt(0).toUpperCase() + MIES[M - 1].slice(1);
      return { pole: 'd', msg: `${nazwa} ${R} has ${dni} days – check the day` };
    }
    const t = dzis || new Date();
    const ty = t.getFullYear(), tm = t.getMonth() + 1, td = t.getDate();
    if (R > ty || (R === ty && (M > tm || (M === tm && D > td))))
      return { pole: R > ty ? 'r' : M > tm ? 'm' : 'd', msg: 'The date of birth cannot be in the future' };
    const wiek = ty - R - (tm < M || (tm === M && td < D) ? 1 : 0);
    const min = Number(g.dataset.urMin || 16), max = Number(g.dataset.urMax || 100);
    if (wiek < min) return { pole: 'r', msg: `Trainee details must be given by a person aged at least ${min} – check the year of birth` };
    if (wiek > max) return { pole: 'r', msg: `Check the year of birth – this gives an age over ${max}` };
    return null;
  }
  const czesc = (el) => (el && el.dataset ? el.dataset.urCzesc : '');
  W.RULES['data-ur'] = function (v, el) { const p = problem(el); return !(p && p.pole === czesc(el)); };
  W.EXPLAIN['data-ur'] = function (v, el) { const p = problem(el); return p && p.pole === czesc(el) ? p.msg : null; };
  W.dataUrProblem = problem;
  /* wartość do zapisu (RRRR-MM-DD) albo null */
  W.dataUr = function (el) {
    const { d, m, r } = czesci(el);
    return problem(el) || !(d && m && r) ? null : `${r}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  };
})(typeof self !== 'undefined' ? self.WalidatoryPL : null);
