/* Seraphic Styler — grounded basket estimator
   ----------------------------------------------------------------------
   An ESTIMATE tool, not a checkout. Final quote is confirmed by DM.
   Model: per-item service fee + flat base fee (+ optional complexity)
          + shipping range, with live VND->USD.
   Everything you might change is in CONFIG below.
   ====================================================================== */

var CONFIG = {
  /* Per-ITEM service fee tiers (VND). Includes domestic VN shipping. */
  fee: {
    minFee: 500000,                             // every item pays at least 500,000₫ (~$20; raised 7 Nov 2026, was 350,000₫)
    midThreshold: 5000000,  midRate: 0.08,      // item ≤ 5M -> 8%
    highRate: 0.07                              // > 5M -> 7%
  },
  baseFee: 250000,        // flat per-order coordination, rides & packing fee (raised 4 Aug 2026)
  complexFee: 200000,     // optional surcharge for rare/rush sourcing
  stops: { included: 2, perExtra: 150000 }, // first two boutiques included; +150,000₫ per additional store
  greenDiscount: 0.10,    // modest discount on the SERVICE FEE for green/eco shopping (0.10 = 10% off fees)

  /* Optional styling-service add-ons (VND) — the SAME prices as the gift tiers
     ($235 / $460 / $600 = 5,875,000 / 11,500,000 / 15,000,000₫), and like the
     gifts each includes a piece CREDIT ($100 / $190 / $290 = 2,500,000 /
     4,750,000 / 7,250,000₫) applied against the itemized pieces in the estimate
     (capped at the items subtotal, never negative; with no items yet, it
     applies once pieces are added). The remainder is my styling TIME.
     Repriced 1 Oct 2026: The Discovery retired; every styling fee now clears
     what plain sourcing of the same piece count would earn (8%, 500,000₫
     minimum per piece) with room for the styling itself. Keep prices, credits
     and the gift-card split lines in step. */
  styling: {
    edit:      { vnd: 5875000,  credit: 2500000, label: 'The Edit' },
    capsule:   { vnd: 11500000,  credit: 4750000, label: 'The Capsule' },
    atelier:   { vnd: 15000000, credit: 7250000, label: 'The Atelier' }
  },

  /* Gift cards sold before 1 Oct 2026 keep the credit they were bought with —
     the redemption calculator lists these beside the current tiers. Never
     re-price an issued gift. */
  legacyGifts: {
    discovery_2026: { credit: 850000,  label: 'The Discovery (gifted before Oct 2026)' },
    edit_2026:      { credit: 2600000, label: 'The Edit (gifted before Oct 2026)' },
    capsule_2026:   { credit: 4350000, label: 'The Capsule (gifted before Oct 2026)' },
    atelier_2026:   { credit: 5975000, label: 'The Atelier (gifted before Oct 2026)' }
  },

  /* The one FX dial. `spread` is the margin held back from the live mid-market
     rate — it covers what it actually costs to move money into Vietnam plus the
     2–7 days between quoting and payment landing. REAL Wise USD→VND costs:
     $3.97 on $125 = 3.18% (July 2026 receipt, bank-funded) and Wise's own
     comparison API, 14 Aug 2026: $8.55/$125 = 6.8% · $10.56/$500 = 2.1% ·
     $13.26/$1,000 = 1.3% · $18.62/$2,000 = 0.9%. Shape: a FIXED fee ($3–8
     depending on funding method) + ~0.5% variable — never budget the
     "from 0.24%" headline, and never send small. The effective margin is
     spread PLUS the maxVndPerUsd cap below: at mid 26,034 the charged 25,000
     rate holds back ~4% total — enough for BATCHED transfers ($500+, ~1–2%
     cost), not solo per-order sends. Ops rule + ledger:
     ~/Desktop/Seraphic Styler Internal/wise-payout-playbook.md.
     WATCH RULE: if mid-market falls below ~25,600₫/$, the margin thins to
     ~2% and stops covering the batch cost comfortably — re-peg maxVndPerUsd
     down per the FX-peg policy (USD-anchored ₫ figures move down). Raised to
     2.5% on 7 Aug 2026; the page discloses it as "transfer costs included".
     `step` floors the result to a calm figure (26,148 → 25,450) so the printed
     rate IS the charged rate. Flooring never rounds toward the client.
     `fallbackVndPerUsd` is only used if both live feeds fail — keep it near
     the real market so an offline estimate is not wildly off.
     `maxVndPerUsd` is the upper bound on the printed rate, so an estimate and
     a published price always agree. Scaled by the client's currency, so EUR
     and KRW quotes are bounded in the same proportion. */
  fx: { fallbackVndPerUsd: 25850, spread: 0.025, step: 50, maxVndPerUsd: 25000 },

  /* Card (Stripe) processing pass-through: charged = (amount + fixedUsd*fx) / (1 - rate).
     Bank transfer / Wise / Zelle carry no fee.

     Stripe stacks its surcharges, and I cannot tell from an estimate whose card is
     domestic, so every card estimate is priced at the INTERNATIONAL rate — the
     ceiling, never short. If the real card turns out to be domestic, the payment
     link costs less than this line, never more. Stripe's published rates (Aug 2026):
       base 2.9% + $0.30  ·  +1.5% international card  ·  +1% currency conversion
     manualEntry (+0.5%) applies only to cards typed in by hand — payment links and
     Checkout are never manually entered, so it stays 0. Set it if that ever changes. */
  card: { rate: 0.029, intl: 0.015, fx: 0.01, manualEntry: 0, fixedUsd: 0.30 },

  /* Explicit currency-transfer allowance (her call; raised 1.5% → 3% on
     15 Aug 2026): 3% of the payable amount before shipping, its own line on
     every estimate. Sized for the REAL operating model — Ba often needs the
     money within ~30 minutes, so sends are solo and instant-funded (debit
     card, the expensive Wise tier ≈ $8 fixed + 0.5%). Peg (~4%) + this line
     (3%) ≈ 7% total covers a solo instant send down to ~$125; batching is
     pure upside, never required. At cost, never marked up; applies to all
     payment methods (cash-out to ₫ happens regardless of how the client pays). */
  fxFee: 0.03,

  /* US import duty on clothing from Vietnam (29 Oct 2026): normal apparel duty
     16–32% plus the 12.5% Section 301 tariff in force since 24 Jul 2026, so
     28.5–44.5%, shown rounded. Charged on the item prices only, never on my fee
     or the freight, and paid to US customs, so it is a note under the total,
     never part of it. Keep in step with BTQ.duty in js/boutique-estimator.js. */
  usDuty: { low: 0.30, high: 0.45 },

  /* Payment is taken in two parts, so the card fee lands on each part separately
     (Stripe charges its fixed $0.30 per charge, not per order):
       deposit  — pieces + service fees + base (+ styling, complexity, less credits)
       balance  — exact shipping, once the parcel is packed and weighed */
  splitPayment: true,

  /* Shipping estimate ranges in VND [economy low, express high].
     Two estimable classes: light (0.5-3kg) & standard (3-10kg). Anchored to a REAL
     shipment (Jul 2026): 0.5-1 kg international parcel = 1,950,000₫ — courier rates
     for clothes are genuinely expensive, so lows are honest floors, not teasers.
     heavy (10-20kg) & haul (20kg+) are custom-quoted after consolidation, so they
     show "custom quote" not a number. */
  shipping: {
    asia:    { light: [900000, 2200000],  standard: [1800000, 5000000] },   // East & SE Asia
    oceania: { light: [1500000, 3300000], standard: [2800000, 7500000] },   // Australia & New Zealand
    us:      { light: [1400000, 4500000], standard: [3800000, 10000000] },  // US & Canada; light low = Helen Express's audited 2 kg rate (Jul 2026), high = DHL
    eu:      { light: [1800000, 4300000], standard: [3600000, 9500000] },   // Europe & UK
    mena:    { light: [1800000, 4300000], standard: [3500000, 9300000] },   // Middle East & North Africa
    sca:     { light: [1700000, 4100000], standard: [3400000, 9200000] },   // South & Central Asia
    latam:   { light: [2200000, 5100000], standard: [4500000, 11500000] },  // Latin America
    africa:  { light: [2300000, 5300000], standard: [4600000, 12000000] }   // Africa
  },
  customWeights: ['heavy', 'haul'],

  contact: {
    instagram: 'https://instagram.com/seraphicstyler',
    tiktok: 'https://tiktok.com/@seraphicstyler',
    email: 'seraphicstyler@gmail.com',
    tally: 'https://tally.so/r/gD10Kl', // inquiry form — estimates prefill the "Your estimate" question
    whatsapp: '' // your WhatsApp number, digits only incl. country code, e.g. '84901234567' (84 = Vietnam). Leave '' to hide WhatsApp.
  }
};

/* Fees and styling tiers come from js/pricing.js — the one source for every
   price on the site — whenever it is loaded first (it is on every page that
   loads this file). The literals above are the fallback and should match it;
   tools/verify-pricing.cjs checks both. */
(function () {
  var P = window.SS_PRICING && window.SS_PRICING.data;
  if (!P) return;
  var s = P.sourcing, fx = P.fx.vndPerUsd;
  CONFIG.fee.minFee = s.minFeeVnd; CONFIG.fee.midThreshold = s.highFromVnd;
  CONFIG.fee.midRate = s.rate; CONFIG.fee.highRate = s.highRate;
  CONFIG.baseFee = s.orderFeeVnd; CONFIG.complexFee = s.rareVnd; CONFIG.fxFee = s.transferPct;
  CONFIG.stops.included = s.shopsIncluded; CONFIG.stops.perExtra = s.extraShopVnd;
  P.styling.forEach(function (t) {
    var c = CONFIG.styling[t.id];
    if (c) { c.vnd = t.totalUsd * fx; c.credit = t.creditUsd * fx; }
  });
})();

/* The rate the site both SHOWS and CHARGES, from a raw market rate in VND per
   one unit of the client's currency. Live mid-market, less the transfer margin,
   floored to a readable step — so a client who multiplies by the printed rate
   lands on our exact figure instead of one a few hundred đồng away. Global on
   purpose: links.html, the tray and the redeem page all quote from this.
   `unitsPerUsd` (1 for USD, 0.92 for EUR, …) scales the CONFIG.fx.maxVndPerUsd
   ceiling into the client's currency; omit it and the cap is read as USD. */
function SS_allInRate(vndPerUnit, unitsPerUsd) {
  var v = vndPerUnit * (1 - CONFIG.fx.spread);
  /* Bounded so an estimate never exceeds the published rate. */
  var cap = CONFIG.fx.maxVndPerUsd;
  if (cap) { cap = cap / (unitsPerUsd || 1); if (v > cap) v = cap; }
  /* Coarse steps on big numbers, finer on small ones, so 25,450₫/USD and
     18.89₫/KRW are both legible and both exact. */
  var step = v >= 20000 ? (CONFIG.fx.step || 50)
           : v >= 2000  ? 10
           : v >= 200   ? 1
           : v >= 20    ? 0.1 : 0.01;
  return Math.floor(v / step) * step;
}
/* Printed form of a rate — decimals only where the number needs them. */
function SS_fmtRate(v) {
  return v.toLocaleString('en-US', { maximumFractionDigits: v >= 200 ? 0 : 2 });
}

/* ---------------------------------------------------------------------- */
(function () {
  'use strict';
  var fxRate = CONFIG.fx.fallbackVndPerUsd;
  var allRates = null; // full USD-based rate table from the API
  var fxLive = false, fxWhen = '';
  var API = 'https://api.seraphicstyler.com';
  var preview = null;   // set when the page was opened from a 24h preview link: inputs + the quoted rate
  // approximate USD-based rates for offline fallback (only used if the API can't load)

  var el = {};
  ['lineItems','addItem','region','region2','compareDest','compareWrap','destCompare','weight','stops','complex','green','styling','payMethod','estCurrency','rSubtotal','rFee','rFeeNote','rBase','rStopsRow','rStops',
   'rStyleRow','rStyle','rStyleNote','rCreditRow','rCredit','rLeftoverRow','rLeftover','rLeftoverUsd','rComplexRow','rComplex','rGreenRow','rGreen','rFxRow','rFx','rCardRow','rCard','rShip','rShipNote','rDutyNote','rDepositRow','rDeposit','rDepositCur','rBalanceRow','rBalance','rBalanceCur','rDepositCard','rDepositCardV','tipDepCard','rDepositTot','rDepositTotV','rBalanceCard','rBalanceCardV','tipBalCard','rBalanceTot','rBalanceTotV','previewLink','previewMsg','previewNote','shareCard','shareRow','shareUrl','shareCopy','rTotal','rUsd','fxStatus','sendBasket','copiedMsg','estEmptyMsg','estAnswer','estAllIn','rMyFee','payChoice','rPayBank','rPayCard','rPayCardTag','estSplit','rCardLineRow','rCardLine','rCount','rMyFee2','rDepositWhat','rBalanceWhat','complexAmt']
    .forEach(function (id) { el[id] = document.getElementById(id); });
  if (!el.lineItems) return; // not on a page with the estimator
  var isPage = !!document.querySelector('.est-page'); // the /estimate page and its embed; the homepage quiz keeps its own flow
  var weightChosen = false;                           // once a visitor picks a parcel size, never change it for them

  var CURRENCIES=['USD','EUR','GBP','AUD','CAD','NZD','CHF','SEK','NOK','DKK','PLN','CZK','SGD','HKD','JPY','KRW','TWD','CNY','THB','MYR','PHP','IDR','INR','AED','SAR','BHD','MXN','BRL','ZAR','VND'];
  function populateCurrencies() {
    if(!el.estCurrency)return;
    var selected=el.estCurrency.value||'USD';
    /* A short list of the currencies clients actually pay in — US dollar first,
       đồng last. A currency a shared link was made in is kept even if it isn't
       listed. Edit CURRENCIES to add one. */
    var codes=CURRENCIES.slice();
    if(codes.indexOf(selected)<0&&/^[A-Z]{3}$/.test(selected))codes.splice(1,0,selected);
    var names;try{names=new Intl.DisplayNames([document.documentElement.lang||'en'],{type:'currency'});}catch(e){}
    el.estCurrency.textContent='';
    codes.forEach(function(code){var option=document.createElement('option');option.value=code;option.textContent=code+(names?' — '+names.of(code):'');el.estCurrency.appendChild(option);});
    el.estCurrency.value=selected;
  }
  populateCurrencies();
  document.addEventListener('ss:lang',populateCurrencies);
  function curCode() { return (el.estCurrency && el.estCurrency.value) || 'USD'; }
  function dualCur() { var c = curCode(); return c !== 'VND' && Number.isFinite(chargeRate(c)); }
  /* The starting currency comes from the visitor's time zone (no permission,
     no pop-up): Asia/Bahrain → BHD, Europe/London → GBP, and so on; anywhere
     not on the short list starts in US dollars. A currency the visitor picks
     themselves is remembered and wins; a shared link keeps the one it was
     made in. */
  var PICKED_KEY = 'ss-est-cur';
  var EURO_TZ = /^Europe\/(Paris|Berlin|Madrid|Rome|Amsterdam|Brussels|Vienna|Lisbon|Athens|Helsinki|Dublin|Luxembourg|Bratislava|Ljubljana|Tallinn|Riga|Vilnius|Malta|Zagreb|Monaco|Andorra|San_Marino|Vatican)$|^Atlantic\/(Madeira|Canary|Azores)$|^Asia\/(Nicosia|Famagusta)$/;
  function timeZoneCurrency() {
    var tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    var exact = { 'Europe/London': 'GBP', 'Europe/Belfast': 'GBP', 'Asia/Singapore': 'SGD', 'Asia/Hong_Kong': 'HKD', 'Asia/Tokyo': 'JPY', 'Asia/Seoul': 'KRW',
      'Asia/Shanghai': 'CNY', 'Asia/Chongqing': 'CNY', 'Asia/Harbin': 'CNY', 'Asia/Urumqi': 'CNY', 'Asia/Bangkok': 'THB', 'Asia/Dubai': 'AED',
      'Asia/Riyadh': 'SAR', 'Asia/Bahrain': 'BHD', 'Asia/Kolkata': 'INR', 'Asia/Calcutta': 'INR', 'Asia/Ho_Chi_Minh': 'VND', 'Asia/Saigon': 'VND',
      'Pacific/Auckland': 'NZD', 'Europe/Zurich': 'CHF', 'Europe/Stockholm': 'SEK', 'Europe/Oslo': 'NOK', 'Europe/Copenhagen': 'DKK', 'Europe/Warsaw': 'PLN', 'Europe/Prague': 'CZK',
      'Asia/Taipei': 'TWD', 'Asia/Kuala_Lumpur': 'MYR', 'Asia/Manila': 'PHP', 'Asia/Jakarta': 'IDR', 'America/Mexico_City': 'MXN', 'America/Sao_Paulo': 'BRL', 'Africa/Johannesburg': 'ZAR' };
    var code = exact[tz] || (/^Australia\//.test(tz) ? 'AUD' : EURO_TZ.test(tz) ? 'EUR'
      : /^America\/(Toronto|Vancouver|Edmonton|Winnipeg|Halifax|St_Johns|Regina|Montreal|Moncton|Whitehorse|Yellowknife|Iqaluit|Glace_Bay|Goose_Bay|Swift_Current|Dawson_Creek|Fort_Nelson)$/.test(tz) ? 'CAD' : 'USD');
    return CURRENCIES.indexOf(code) >= 0 ? code : 'USD';
  }
  /* The shipping region starts where the visitor's clock says they are, so nobody
     gets a US shipping figure just for not touching the list. */
  function timeZoneRegion() {
    var tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    var rules = [
      [/^Africa\/(Cairo|Casablanca|Tunis|Algiers|Tripoli|El_Aaiun|Ceuta)$/, 'mena'], [/^Africa\//, 'africa'],
      [/^Europe\/|^Atlantic\/(Reykjavik|Canary|Madeira|Azores|Faroe)$/, 'eu'],
      [/^Australia\/|^Pacific\/(Auckland|Chatham)$/, 'oceania'], [/^Pacific\/Honolulu$/, 'us'],
      [/^Asia\/(Kolkata|Calcutta|Karachi|Dhaka|Kathmandu|Katmandu|Colombo|Thimphu|Tashkent|Samarkand|Almaty|Bishkek|Dushanbe|Ashgabat|Kabul)$|^Indian\/Maldives$/, 'sca'],
      [/^Asia\/(Dubai|Riyadh|Bahrain|Qatar|Kuwait|Muscat|Jerusalem|Tel_Aviv|Beirut|Amman|Baghdad|Tehran|Damascus|Aden|Gaza|Hebron)$/, 'mena'], [/^Asia\//, 'asia'],
      [/^America\/(New_York|Detroit|Chicago|Denver|Phoenix|Boise|Los_Angeles|Anchorage|Juneau|Sitka|Nome|Adak|Menominee|Indiana\/|Kentucky\/|North_Dakota\/|Toronto|Vancouver|Edmonton|Winnipeg|Halifax|St_Johns|Regina|Montreal|Moncton|Whitehorse|Yellowknife|Iqaluit|Glace_Bay|Goose_Bay|Swift_Current|Dawson_Creek|Fort_Nelson)/, 'us'],
      [/^America\//, 'latam']
    ];
    for (var i = 0; i < rules.length; i++) if (rules[i][0].test(tz)) return rules[i][1];
    return 'us';
  }
  function pickedCurrency() { try { return localStorage.getItem(PICKED_KEY); } catch (e) { return null; } }
  /* Their currency first, then dollars: "≈ BHD 243 – BHD 283 · ≈ $647 – $753". */
  function usdTail(lo, hi) {
    if (curCode() === 'USD') return '';
    var r = chargeRate('USD'); if (!Number.isFinite(r) || !Number.isFinite(chargeRate(curCode()))) return '';
    var f = function (v) { return new Intl.NumberFormat('en-US', isPage ? { style: 'currency', currency: 'USD', minimumFractionDigits: 0, maximumFractionDigits: 0 } : { style: 'currency', currency: 'USD' }).format(v / r); };
    if (isPage) return ' · ≈ ' + (hi != null ? rng(f(lo), f(hi)) : f(lo));
    return ' · ≈ ' + f(lo) + (hi != null ? ' – ' + f(hi) : '');
  }
  function t(key, en) { return window.SS_T ? window.SS_T(key, en) : en; }
  function tf(key, en, vars) { return window.SS_TF ? window.SS_TF(key, en, vars) : en; }
  function fmtVnd(n) { return Math.round(n).toLocaleString('en-US') + '₫'; }
  function fmtCur(n) {
    if(!Number.isFinite(n))return t('estimate.unavailable','Conversion unavailable');
    var c = curCode();
    try { return new Intl.NumberFormat(document.documentElement.lang||'en', { style: 'currency', currency: c, maximumFractionDigits: (c === 'JPY' || c === 'KRW' ? 0 : 2) }).format(n); }
    catch (e) { return '$' + n.toFixed(2); }
  }
  function rateFor(c) { if(c==='USD')return 1;if(c==='VND')return fxRate;var rate=allRates&&Number(allRates[c]);return Number.isFinite(rate)&&rate>0?rate:NaN; }
  /* One rate, used for every figure on the page and printed in the status line
     verbatim. Showing a different number than the totals used is what made the
     old estimate read as confusing — clients compared the two and worried. */
  function chargeRate(c) { if(c==='VND')return 1;if(!Number.isFinite(rateFor(c)))return NaN;return SS_allInRate(fxRate / rateFor(c), rateFor(c)); }
  function toCur(vnd) { return vnd / chargeRate(curCode()); }
  /* Every receipt line in the visitor's own currency (7 Nov 2026: one currency on screen).
     The exact đồng stays on the element as data-vnd for records and tests. */
  function fmtRow(vnd) { var c = curCode(); var v = toCur(vnd); return (c !== 'VND' && Number.isFinite(v)) ? fmtCur(v) : fmtVnd(vnd); }
  /* The answer on /estimate is in whole money; a cents figure on a shipping range only looks precise. */
  function fmtWhole(n) {
    var c = curCode();
    if (c === 'VND') return fmtVnd(n);
    try { return new Intl.NumberFormat(document.documentElement.lang || 'en', { style: 'currency', currency: c, minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(n); }
    catch (e) { return '$' + n; }
  }
  /* The three receipt lines on /estimate in whole money, so they visibly add up to the total. */
  function fmtLine(vnd) { return (isPage && dualCur()) ? fmtWhole(Math.round(toCur(vnd))) : fmtRow(vnd); }
  function approx(vnd) {
    var v = toCur(vnd);
    if (!isPage) return '≈ ' + fmtCur(v);
    return Number.isFinite(v) ? '≈ ' + fmtWhole(Math.round(v)) : fmtVnd(vnd);
  }
  /* /estimate (25 Nov 2026): a range is written in words, so a dash is never read as a
     minus — "$56 to $180". The homepage quiz keeps its own dash. */
  function rng(a, b) { return a === b ? a : a + ' ' + t('est.to', 'to') + ' ' + b; }
  /* Whole-money parts that add up exactly to a whole-money total (largest remainder):
     each part moves by less than one unit from its true value, and the lines on screen
     always sum to the figure under them. */
  function wholeParts(vals, target) {
    var out = vals.map(function (v) { return Math.floor(v); });
    var left = target - out.reduce(function (a, b) { return a + b; }, 0);
    var order = vals.map(function (v, i) { return i; })
      .filter(function (i) { return vals[i] !== 0; })
      .sort(function (a, b) { return (vals[b] - Math.floor(vals[b])) - (vals[a] - Math.floor(vals[a])); });
    for (var k = 0; left > 0 && order.length; k = (k + 1) % order.length) { out[order[k]]++; left--; }
    return out;
  }
  /* The money every view is built from, in exact đồng. */
  function amounts(c) {
    var nonShip = c.subtotal + c.fees + c.base + c.complex + c.stopsFee - c.green + c.styling - c.credit;
    var fxAllow = Math.round(nonShip * (CONFIG.fxFee || 0));
    return { nonShip: nonShip + fxAllow, fxAllow: fxAllow, myFee: c.fees + c.base + c.complex + c.stopsFee - c.green + fxAllow };
  }
  function updateFxStatus() {
    if (!el.fxStatus) return;
    var c = curCode();
    if(!Number.isFinite(chargeRate(c))){el.fxStatus.textContent=t('estimate.unavailable','Conversion unavailable')+' · '+c;return;}
    if (preview) {
      el.fxStatus.textContent = t('est.fx.preview', 'Rate as quoted') + ' · 1 ' + c + ' ≈ ' + SS_fmtRate(chargeRate(c)) + '₫ · ' + (preview.fx.when || String(preview.createdAt || '').slice(0, 10));
      return;
    }
    var line = ' · 1 ' + c + ' ≈ ' + SS_fmtRate(chargeRate(c)) + '₫ · ';
    el.fxStatus.textContent = fxLive
      ? t('est.fx.live2', "Today's rate") + line + t('est.fx.incl', 'refreshed daily')
      : t('est.fx.offline2', 'Offline estimate') + line + t('est.fx.confirm', 'exact rate confirmed in your written quote');
  }

  /* Same forgiving VND parser as the redeem page and directory tray:
     "850k" / "2m" / "1tr" / "1.500.000" / bare "850" (→ 850,000₫) all read correctly. */
  function readVnd(raw) {
    if (raw == null) return { v: 0 };
    var s = String(raw).toLowerCase().replace(/vnd|vnđ|đồng|dong|[₫đ]/g, '').replace(/\s+/g, '');
    if (!s) return { v: 0 };
    s = s.replace(/^(\d+)tr(\d+)$/, '$1.$2tr').replace(/(\d)d$/, '$1');
    var mult = 1;
    if (/tr$/.test(s)) { mult = 1e6; s = s.slice(0, -2); }
    else if (/m$/.test(s)) { mult = 1e6; s = s.slice(0, -1); }
    else if (/k$/.test(s)) { mult = 1e3; s = s.slice(0, -1); }
    var n;
    if (mult > 1) n = parseFloat(s.replace(',', '.'));
    else if (/^\d{1,3}([.,]\d{3})+$/.test(s)) n = parseInt(s.replace(/[.,]/g, ''), 10);
    else if (/^\d+([.,]\d+)?$/.test(s)) n = parseFloat(s.replace(',', '.'));
    else return { v: 0, bad: true };
    if (isNaN(n) || n <= 0) return { v: 0, bad: true };
    var bare = mult === 1 && n <= 9999;               // bare "350" reads as thousands, like the tray
    return { v: Math.round(n * mult * (bare ? 1000 : 1)), bare: bare, typed: n };
  }
  function parseVnd(raw) { return readVnd(raw).v; }

  /* On /estimate a price can be typed exactly as the shop shows it. */
  var MONEY_SIGNS = { '€': 'EUR', '£': 'GBP', '₩': 'KRW', '₹': 'INR', '฿': 'THB' };
  var DOLLAR_PREFIX = { us: 'USD', a: 'AUD', au: 'AUD', c: 'CAD', ca: 'CAD', s: 'SGD', sg: 'SGD', hk: 'HKD', nz: 'NZD' };
  var OWN_DOLLARS = ['USD', 'AUD', 'CAD', 'NZD', 'SGD', 'HKD', 'MXN']; // "$" means the visitor's own dollars
  function moneyCode(s) {
    var d = /([a-z]{0,2})\$/.exec(s);
    if (d) return DOLLAR_PREFIX[d[1]] || (OWN_DOLLARS.indexOf(curCode()) >= 0 ? curCode() : 'USD');
    for (var sign in MONEY_SIGNS) if (s.indexOf(sign) >= 0) return MONEY_SIGNS[sign];
    var word = /[a-z]{3}/.exec(s), code = word && word[0].toUpperCase();
    return code && code !== 'VND' && CURRENCIES.indexOf(code) >= 0 ? code : '';
  }
  /* "1,299.50", "1.299,50", "99,50", "1,299": the last separator is decimal unless it groups thousands. */
  function readAmount(s) {
    if (!/^\d[\d.,]*$/.test(s)) return NaN;
    var at = Math.max(s.lastIndexOf('.'), s.lastIndexOf(','));
    if (at < 0) return parseFloat(s);
    var mixed = s.indexOf('.') >= 0 && s.indexOf(',') >= 0, once = s.split(s[at]).length === 2;
    if (mixed || (once && s.length - at - 1 !== 3)) return parseFloat(s.slice(0, at).replace(/[.,]/g, '') + '.' + s.slice(at + 1));
    return parseFloat(s.replace(/[.,]/g, ''));
  }
  /* { vnd } when the meaning is certain; { ask: n } for a bare small number, which could be
     thousands of đồng or the visitor's own money; { bad: true } when it can't be read. */
  function parsePrice(raw) {
    var s = String(raw == null ? '' : raw).toLowerCase().replace(/\s+/g, '');
    if (!s) return { vnd: 0 };
    var code = moneyCode(s);
    if (code) {
      var amount = readAmount(s.replace(/[^\d.,]/g, '')), rate = chargeRate(code);
      return amount > 0 && Number.isFinite(rate) ? { vnd: Math.round(amount * rate) } : { vnd: 0, bad: true };
    }
    var r = readVnd(s);
    if (r.bare && curCode() !== 'VND') return { vnd: 0, ask: r.typed };
    return { vnd: r.v, bad: !!r.bad };
  }

  function itemFee(p) {
    var f = CONFIG.fee;
    if (p <= 0) return 0;
    var pct = p <= f.midThreshold ? p * f.midRate : p * f.highRate;
    return Math.max(f.minFee, pct);
  }

  /* Total percentage Stripe takes off a card charge, at the international ceiling. */
  function cardRate() {
    var cc = CONFIG.card;
    return cc.rate + (cc.intl || 0) + (cc.fx || 0) + (cc.manualEntry || 0);
  }
  function cardRatePct() { return (cardRate() * 100).toFixed(1).replace(/\.0$/, '') + '%'; }

  /* Exact Stripe pass-through: what must be added so the charged amount nets amountVnd. */
  function cardFee(amountVnd) {
    var cc = CONFIG.card;
    if (!cc || !(amountVnd > 0)) return 0;
    return (amountVnd + cc.fixedUsd * fxRate) / (1 - cardRate()) - amountVnd;
  }

  function readItems() {
    var vals = [];
    el.lineItems.querySelectorAll('.item-price').forEach(function (i) {
      vals.push(isPage ? parsePrice(i.value).vnd : parseVnd(i.value));
    });
    return vals;
  }
  function readItemRows() {
    return Array.prototype.map.call(el.lineItems.querySelectorAll('.line-item'), function (row) {
      var p = row.querySelector('.item-price'), l = row.querySelector('.item-link');
      return { vnd: isPage ? parsePrice(p.value).vnd : parseVnd(p.value), link: (l && l.value || '').trim(), brand: row.dataset.brand || '' };
    });
  }
  function readLinks() {
    var out = [];
    el.lineItems.querySelectorAll('.item-link').forEach(function (i) { out.push((i.value || '').trim()); });
    return out;
  }

  /* Plain digits get thousands commas as they are typed, so a missing or extra zero
     shows at a glance. Anything else ("850k", "$40", "1.200.000") is left as typed,
     and so is a bare "850", which still gets its question. Same reading either way. */
  function groupDigits(inp) {
    var v = inp.value;
    if (!/^\d[\d,]*$/.test(v)) { delete inp.dataset.grouped; return; }
    if (v.indexOf(',') >= 0 && !inp.dataset.grouped) return;   // commas the visitor typed are theirs to keep
    var digits = v.replace(/,/g, '').replace(/^0+(?=\d)/, '');
    var g = digits.length >= 4 ? digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : digits;
    if (g === v) return;
    var focused = document.activeElement === inp;
    var before = focused ? v.slice(0, inp.selectionStart).replace(/,/g, '').length : 0;   // digits before the caret
    inp.value = g; inp.dataset.grouped = '1';
    if (!focused) return;
    var i = 0, seen = 0;
    while (i < g.length && seen < before) { if (g.charAt(i) !== ',') seen++; i++; }
    inp.setSelectionRange(i, i);
  }
  function addItem(value, link) {
    var row = document.createElement('div');
    row.className = 'line-item';
    row.innerHTML =
      '<div class="li-fields">' +
        '<input class="item-price" type="text" inputmode="numeric" placeholder="e.g. 850,000 or 850k" aria-label="Item price in VND" aria-describedby="estItemsNote">' +
        '<p class="item-usd" aria-live="off"></p>' +
        '<input class="item-link" type="url" placeholder="URL / link (optional)" aria-label="Item link (optional)">' +
        (isPage ? '<p class="item-note" aria-live="polite" hidden></p>' : '') +
      '</div>' +
      '<button class="remove-item" type="button" aria-label="Remove item">✕</button>';
    var pIn = row.querySelector('.item-price'); pIn.value = value || '';
    if (isPage) groupDigits(pIn);
    var lIn = row.querySelector('.item-link'); lIn.value = link || '';
    pIn.addEventListener('input', function () {
      if (isPage) groupDigits(pIn);
      var raw = pIn.value.trim();
      if (!isPage) pIn.setAttribute('aria-invalid', (raw !== '' && !(parseVnd(raw) > 0)) ? 'true' : 'false');
      recalc();
    });
    lIn.addEventListener('input', function () {
      var note = row.querySelector('.item-note');
      if (note) { note.hidden = true; delete row.dataset.asked; }
      refreshShare();
      save();
    });
    /* One tap on "850,000₫" or "$850" rewrites the field so there is nothing left to guess. */
    if (isPage) row.querySelector('.item-usd').addEventListener('click', function (e) {
      var pick = e.target.closest('[data-price]');
      if (!pick) return;
      pIn.value = pick.getAttribute('data-price');
      recalc();
      lIn.focus();
    });
    row.querySelector('.remove-item').addEventListener('click', function () {
      row.remove(); if (!el.lineItems.children.length) addItem(''); recalc();
    });
    el.lineItems.appendChild(row);
  }

  function save() {
    if (preview) return;   // a preview is the client's view of my numbers — never overwrite their own basket with it
    try {
      localStorage.setItem('ss-basket', JSON.stringify({
        wc: weightChosen, items: readItems(), links: readLinks(), region: el.region.value, weight: el.weight.value, stops: el.stops ? el.stops.value : '', complex: el.complex.checked, green: !!(el.green && el.green.checked), styling: (el.styling && el.styling.value) || 'none', pay: (el.payMethod && el.payMethod.value) || 'bank', cur: curCode(),
        compare: !!(el.compareDest && el.compareDest.checked), region2: (el.region2 && el.region2.value) || ''
      }));
    } catch (e) {}
  }

  /* --- Destination comparison helpers -------------------------------------
     A client can often receive to more than one country (a dress that could go
     to the UK or to China). Shipping is the biggest variable in the estimate,
     so let them see both routes side by side instead of toggling back and
     forth. Everything except shipping (and the card fee that rides on it) is
     identical between destinations, so only shipping is recomputed. */
  function shipRange(regionVal, weightVal) {
    if (CONFIG.customWeights.indexOf(weightVal) !== -1) return null; // custom quote
    var zone = CONFIG.shipping[regionVal] || CONFIG.shipping.us;
    return zone[weightVal] || zone.light;
  }
  function totalsFor(nonShip, ship, card) {
    if (!ship) return null;
    var lo = nonShip + ship[0] + (card ? cardFee(nonShip + ship[0]) : 0);
    var hi = nonShip + ship[1] + (card ? cardFee(nonShip + ship[1]) : 0);
    return { ship: ship, lo: lo, hi: hi };
  }
  function regionLabel(v) {
    var o = el.region && el.region.querySelector('option[value="' + v + '"]');
    return o ? o.textContent : v;
  }
  /* A sensible second region when the two selects collide — the routes clients
     most often weigh against each other, in order. */
  function firstOtherRegion(v) {
    var pref = ['eu', 'us', 'asia', 'oceania', 'sca', 'mena', 'latam', 'africa'];
    for (var i = 0; i < pref.length; i++) if (pref[i] !== v && CONFIG.shipping[pref[i]]) return pref[i];
    return v;
  }
  function compareOn() {
    return !!(el.compareDest && el.compareDest.checked && el.region2 && el.region2.value &&
              el.region2.value !== el.region.value);
  }

  function compute() {
    var items = readItems();
    var subtotal = items.reduce(function (a, b) { return a + b; }, 0);
    var fees = items.reduce(function (a, b) { return a + itemFee(b); }, 0);
    var base = subtotal > 0 ? CONFIG.baseFee : 0;
    var complex = el.complex.checked ? CONFIG.complexFee : 0;
    var stopsN = el.stops ? (parseInt(el.stops.value, 10) || 0) : 0;
    var stopsFee = subtotal > 0 ? Math.max(0, stopsN - CONFIG.stops.included) * CONFIG.stops.perExtra : 0;
    var green = (el.green && el.green.checked) ? fees * CONFIG.greenDiscount : 0; // modest service-fee discount
    var styleCfg = (el.styling && CONFIG.styling[el.styling.value]) || null;
    var styling = styleCfg ? styleCfg.vnd : 0;
    var credit = styleCfg ? Math.min(styleCfg.credit || 0, subtotal) : 0; // piece credit, capped at items
    var nItems = items.filter(function (v) { return v > 0; }).length;
    var creditLeft = (styleCfg && nItems > 0) ? Math.max(0, (styleCfg.credit || 0) - credit) : 0; // unused credit — carries to a future order
    var custom = CONFIG.customWeights.indexOf(el.weight.value) !== -1;
    var ship = shipRange(el.region.value, el.weight.value);
    var card = !!(el.payMethod && el.payMethod.value === 'card');
    return { items: items, subtotal: subtotal, fees: fees, base: base, complex: complex, stopsFee: stopsFee, green: green, styling: styling, credit: credit, creditLeft: creditLeft, styleCfg: styleCfg, ship: ship, custom: custom, nItems: nItems, card: card };
  }

  /* Split an estimate into the two payments it is actually taken in.
     deposit = everything I can price today (pieces + fees, less credits)
     balance = shipping, which is only exact once the parcel is packed & weighed.
     Each is its own Stripe charge, so each carries its own processing fee. */
  function splitOf(nonShip, ship, card) {
    var depFee = card ? cardFee(nonShip) : 0;
    var balFeeLo = card ? cardFee(ship[0]) : 0;
    var balFeeHi = card ? cardFee(ship[1]) : 0;
    return {
      deposit: nonShip + depFee, depositFee: depFee,
      balLo: ship[0] + balFeeLo, balHi: ship[1] + balFeeHi,
      feeLo: depFee + balFeeLo, feeHi: depFee + balFeeHi,
      lo: nonShip + depFee + ship[0] + balFeeLo,
      hi: nonShip + depFee + ship[1] + balFeeHi
    };
  }
  /* The written maths behind one card charge, for the ⓘ beside the fee line.
     net = what must arrive; gross = what the card is charged; fee = the difference. */
  function cardMath(netVnd, feeVnd) {
    var cc = CONFIG.card, pct = cardRatePct();
    var fixed = cc.fixedUsd * fxRate, gross = netVnd + feeVnd;
    var parts = '<ul><li>' + esc(t('est.card.m1', '2.9% + $0.30 — Stripe\'s standard card rate')) + '</li>' +
      '<li>' + esc(t('est.card.m2', '+1.5% if the card is international')) + '</li>' +
      '<li>' + esc(t('est.card.m3', '+1% when currency conversion is required')) + '</li></ul>';
    var line = '(' + fmtCur(toCur(netVnd)) + ' + ' + fmtCur(toCur(fixed)) + ') ÷ (1 − ' + pct + ') = ' + fmtCur(toCur(gross));
    return '<b>' + esc(t('est.card.mh', 'Assumed at the full rate: ' + pct + ' + $0.30 of the amount charged')) + '</b>' + parts +
      esc(t('est.card.m4', 'The percentage comes off what the card is charged, so the charge is sized to net the amount due:')) +
      '<span class="m">' + line + '</span>' +
      '<span class="m">' + fmtCur(toCur(gross)) + ' − ' + fmtCur(toCur(netVnd)) + ' = ' + fmtCur(toCur(feeVnd)) + '</span>' +
      esc(t('est.card.m5', 'A ceiling, not a surprise — a domestic card costs less than this.'));
  }
  /* Both ways to pay, priced side by side, so the card fee is a choice made
     before the total, not a line that appears after it (24 Nov 2026). */
  function payTotal(c, nonShip, card) {
    if (c.nItems === 0 && c.styling === 0) return null;
    if (c.nItems === 0 || c.custom) {
      var v = nonShip + (card ? cardFee(nonShip) : 0);
      return { lo: v, hi: v, text: approx(v) + (c.custom ? t('est.plusship', ' + shipping') : '') };
    }
    var s = splitOf(nonShip, c.ship, card), text;
    if (isPage && dualCur()) {
      var d = Math.round(toCur(s.deposit)), lo = Math.round(toCur(s.balLo)), hi = Math.round(toCur(s.balHi));
      text = '≈ ' + fmtWhole(d + lo) + ' – ' + fmtWhole(d + hi);   // the same rounding as the headline total
      return { lo: s.lo, hi: s.hi, text: text, wlo: d + lo, whi: d + hi };
    }
    text = dualCur() ? '≈ ' + fmtCur(toCur(s.lo)) + ' – ' + fmtCur(toCur(s.hi)) : fmtVnd(s.lo) + ' – ' + fmtVnd(s.hi);
    return { lo: s.lo, hi: s.hi, text: text };
  }
  function renderPay(c, nonShip) {
    if (!el.payChoice) return;
    var bank = payTotal(c, nonShip, false), card = payTotal(c, nonShip, true);
    if (el.rPayBank) el.rPayBank.textContent = bank ? bank.text : '—';
    if (el.rPayCard) el.rPayCard.textContent = card ? card.text : '—';
    /* Each option says only what it adds; the total above follows the choice. */
    var exLo = (bank && card) ? card.lo - bank.lo : 0, exHi = (bank && card) ? card.hi - bank.hi : 0, exText, exTop;
    if (bank && card && bank.wlo != null) {
      // whole money, taken from the two rounded totals, so the card line plus the three lines = the headline
      exText = fmtWhole(card.wlo - bank.wlo); exTop = fmtWhole(card.whi - bank.whi);
    } else { exText = fmtLine(exLo); exTop = fmtLine(exHi); }
    if (exTop !== exText) exText += ' – ' + exTop;
    el.rPayCardTag.textContent = exLo > 0 ? '+' + exText : '+' + cardRatePct();
    el.rPayCardTag.title = '+' + cardRatePct();
    var on = (el.payMethod && el.payMethod.value) || 'bank';
    if (el.rCardLineRow) {
      el.rCardLineRow.style.display = (on === 'card' && exLo > 0) ? '' : 'none';
      el.rCardLine.textContent = exLo > 0 ? exText : '—';
    }
    el.payChoice.querySelectorAll('input[name="estPay"]').forEach(function (r) {
      r.checked = r.value === on;
      r.closest('.pay-opt').classList.toggle('is-on', r.checked);
    });
  }
  /* Shipping to the US: name the import duty in money, under the total. */
  function renderDuty(c) {
    if (!el.rDutyNote) return;
    var d = CONFIG.usDuty;
    var on = !!d && el.region.value === 'us' && c.subtotal > 0 && Number.isFinite(chargeRate(curCode()));
    el.rDutyNote.hidden = !on;
    if (isPage && el.estAllIn) el.estAllIn.hidden = c.nItems === 0 || on;
    if (!on) return;
    var lo = amt(c.subtotal * d.low), hi = amt(c.subtotal * d.high);
    el.rDutyNote.textContent = t('est.duty.us', 'Not included: US import duty, about {r}. It is paid to US customs, not to me.')
      .replace('{lo}', Math.round(d.low * 100)).replace('{hi}', Math.round(d.high * 100))
      .replace('{r}', isPage ? rng(lo, hi) : lo + ' – ' + hi).replace('{a}', lo).replace('{b}', hi);
    function amt(vnd) { return dualCur() ? (isPage ? fmtWhole(Math.round(toCur(vnd))) : fmtCur(toCur(vnd))) : fmtVnd(vnd); }
  }
  function showSplit(s) {
    if (!el.rDepositRow) return;
    if (el.estSplit) el.estSplit.hidden = false;
    el.rDepositRow.style.display = '';
    el.rBalanceRow.style.display = '';
    var depNet = s.deposit - s.depositFee;
    var balFeeLo = s.feeLo - s.depositFee, balFeeHi = s.feeHi - s.depositFee;
    var balNetLo = s.balLo - balFeeLo, balNetHi = s.balHi - balFeeHi;
    // The visitor's own currency leads; đồng sits underneath for reference.
    var dual = dualCur();
    var depCur = '≈ ' + fmtCur(toCur(depNet)), balCur = '≈ ' + fmtCur(toCur(balNetLo)) + ' – ' + fmtCur(toCur(balNetHi));
    var depVnd = fmtVnd(depNet), balVnd = fmtVnd(balNetLo) + ' – ' + fmtVnd(balNetHi);
    if (isPage) return;   // the page writes its own figures (renderPage), whole and summed
    {
      el.rDeposit.textContent = dual ? depCur : depVnd;
      if (el.rDepositCur) el.rDepositCur.textContent = dual ? depVnd : '';
      el.rBalance.textContent = dual ? balCur : balVnd;
      if (el.rBalanceCur) el.rBalanceCur.textContent = dual ? balVnd : '';
    }
    var card = s.depositFee > 0;
    ['rDepositCard','rDepositTot','rBalanceCard','rBalanceTot'].forEach(function (id) { if (el[id]) el[id].style.display = card ? '' : 'none'; });
    if (!card || !el.rDepositCardV) return;
    el.rDepositCardV.textContent = '≈ ' + fmtCur(toCur(s.depositFee));
    el.rDepositTotV.textContent = '≈ ' + fmtCur(toCur(s.deposit));
    if (el.tipDepCard) el.tipDepCard.innerHTML = cardMath(depNet, s.depositFee);
    el.rBalanceCardV.textContent = '≈ ' + fmtCur(toCur(balFeeLo)) + ' – ' + fmtCur(toCur(balFeeHi));
    el.rBalanceTotV.textContent = '≈ ' + fmtCur(toCur(s.balLo)) + ' – ' + fmtCur(toCur(s.balHi));
    if (el.tipBalCard) el.tipBalCard.innerHTML = cardMath(balNetLo, balFeeLo) +
      '<span class="m">' + esc(t('est.card.m6', 'Upper end of the shipping range:')) + ' ' + fmtCur(toCur(balNetHi)) + ' → ' + esc(t('est.card.m7', 'fee')) + ' ' + fmtCur(toCur(balFeeHi)) + '</span>';
  }
  function hideSplit() {
    if (!el.rDepositRow) return;
    if (el.estSplit) el.estSplit.hidden = true;
    el.rDepositRow.style.display = 'none';
    el.rBalanceRow.style.display = 'none';
    ['rDepositCard','rDepositTot','rBalanceCard','rBalanceTot'].forEach(function (id) { if (el[id]) el[id].style.display = 'none'; });
  }

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch];
    });
  }

  /* Side-by-side destination panel. Hidden unless the visitor has ticked
     "compare" AND picked a second, different region. */
  function renderCompare(c, nonShip) {
    if (!el.destCompare) return;
    var box = el.destCompare;
    if (!compareOn() || (c.nItems === 0 && c.styling === 0)) { box.hidden = true; box.innerHTML = ''; return; }
    box.hidden = false;

    var head = '<p class="dc-h">' + esc(t('est.cmp.h', 'Comparing two destinations')) + '</p>';

    // Nothing shippable to compare yet (styling-only basket, or a custom-quote weight)
    if (c.nItems === 0 && c.styling > 0) {
      box.innerHTML = head + '<p class="dc-note">' +
        esc(t('est.cmp.nopieces', 'Shipping is added once your pieces are sourced — add an item to compare the two routes.')) + '</p>';
      return;
    }
    if (c.custom) {
      // interpolate here rather than via tf(), so the sentence still reads correctly
      // on a page where the i18n engine hasn't loaded
      var msg = t('est.cmp.custom', 'Parcels over 10 kg are custom-quoted, so I price both routes by hand — send the estimate and I will quote {a} and {b} together.')
        .replace('{a}', regionLabel(el.region.value)).replace('{b}', regionLabel(el.region2.value));
      box.innerHTML = head + '<p class="dc-note">' + esc(msg) + '</p>';
      return;
    }

    var opts = [el.region.value, el.region2.value].map(function (v) {
      return { v: v, name: regionLabel(v), t: totalsFor(nonShip, shipRange(v, el.weight.value), c.card) };
    });
    var bestLo = Math.min(opts[0].t.lo, opts[1].t.lo);

    var cards = opts.map(function (o) {
      var best = o.t.lo === bestLo;
      return '<div class="dc-card' + (best ? ' is-best' : '') + '">' +
        (best ? '<span class="dc-badge">' + esc(t('est.cmp.lower', 'Lower estimate')) + '</span>' : '') +
        '<p class="dc-name">' + esc(o.name) + '</p>' +
        '<p class="dc-line"><span>' + esc(t('est.shiplbl', 'Est. shipping')) + '</span><span>' + fmtVnd(o.t.ship[0]) + ' – ' + fmtVnd(o.t.ship[1]) + '</span></p>' +
        '<p class="dc-total">' + fmtVnd(o.t.lo) + ' – ' + fmtVnd(o.t.hi) + '</p>' +
        '<p class="dc-cur">≈ ' + esc(fmtCur(toCur(o.t.lo))) + ' – ' + esc(fmtCur(toCur(o.t.hi))) + '</p>' +
        '<button class="dc-use" type="button" data-use-region="' + esc(o.v) + '">' +
          esc(t('est.cmp.use', 'Ship here')) + '</button>' +
      '</div>';
    }).join('');

    var gapLo = Math.abs(opts[0].t.lo - opts[1].t.lo);
    var cheaper = opts[0].t.lo === bestLo ? opts[0].name : opts[1].name;
    var diff = gapLo > 0
      ? esc(cheaper) + ' ' + esc(t('est.cmp.cheaperby', 'is cheaper by about')) + ' ' + fmtVnd(gapLo) + ' (≈ ' + esc(fmtCur(toCur(gapLo))) + ')'
      : esc(t('est.cmp.even', 'Both routes estimate the same — pick whichever is easier to receive.'));

    box.innerHTML = head +
      '<p class="dc-sub">' + esc(t('est.cmp.sub', 'Same pieces, same fees — only shipping changes. Pick either one, or send both and I will confirm the real courier price for each.')) + '</p>' +
      '<div class="dc-grid">' + cards + '</div>' +
      '<p class="dc-diff">' + diff + '</p>' +
      '<p class="dc-note">' + esc(t('est.cmp.duty', 'Import duty and customs in the destination country are not included and differ by country — a cheaper route can still cost more after duty. I flag this before you pay.')) + '</p>';
  }

  /* Under each price: the dollars, and my fee on that one piece — so the rule
     ($20 a piece, or 8% / 7% when that is more) is visible where it applies. */
  function itemHints() {
    el.lineItems.querySelectorAll('.line-item').forEach(function (row) {
      var h = row.querySelector('.item-usd'), pIn = row.querySelector('.item-price');
      if (!h || !pIn) return;
      if (isPage) { readBack(h, pIn); return; }
      var v = parseVnd(pIn.value);
      h.textContent = v > 0 ? '≈ ' + fmtCur(toCur(v)) + ' · ' + t('est.itemfee', 'my fee') + ' ' + fmtCur(toCur(itemFee(v))) : '';
    });
    if (isPage) {
      var alone = el.lineItems.children.length < 2;
      el.lineItems.querySelectorAll('.remove-item').forEach(function (b) { b.hidden = alone; });
    }
  }
  /* Says back how a price was read, so a missing zero shows at once. When it can't be sure, it asks. */
  function readBack(h, pIn) {
    var p = parsePrice(pIn.value), problem = !!(p.ask || p.bad);
    pIn.setAttribute('aria-invalid', problem ? 'true' : 'false');
    h.setAttribute('aria-live', problem ? 'polite' : 'off');
    h.classList.toggle('is-problem', problem);
    var key = p.ask ? [p.ask, curCode(), document.documentElement.lang].join('|') : '';
    if (key && h.dataset.key === key) return;     // leave the buttons alone while the question stands
    h.dataset.key = key;
    if (p.ask) {
      var thousands = Math.round(p.ask * 1000);
      var chip = function (value, label) { return '<button type="button" data-price="' + esc(value) + '">' + esc(label) + '</button>'; };
      h.innerHTML = '<span>' + esc(t('est.ask', 'Which did the shop show?')) + '</span><span class="item-ask" dir="ltr">' +
        chip(thousands.toLocaleString('en-US'), fmtVnd(thousands)) + chip(p.ask + ' ' + curCode(), fmtCur(p.ask)) + '</span>';
      return;
    }
    if (p.bad) { h.textContent = t('est.bad', "I can't read that as a price. Try something like 850,000."); return; }
    if (!(p.vnd > 0)) { h.textContent = ''; return; }
    var cur = toCur(p.vnd);
    h.textContent = fmtVnd(p.vnd) + (curCode() !== 'VND' && Number.isFinite(cur) ? ' ≈ ' + fmtWhole(Math.round(cur)) : '');
    if (p.vnd < 50000 || p.vnd > 500000000) {
      var warn = document.createElement('span');
      warn.className = 'item-warn'; warn.textContent = t('est.check', 'That looks unusual. Please check the number.');
      h.appendChild(warn);
    }
  }
  /* Seven pieces won't fit a 3 kg parcel, so the estimate shouldn't pretend they do. */
  function fitParcel() {
    if (!isPage || weightChosen) return;
    var want = readItems().filter(function (v) { return v > 0; }).length >= 7 ? 'standard' : 'light';
    if (el.weight.value !== want) el.weight.value = want;
  }

  function recalc() { recalcCore(); if (isPage) renderPage(); refreshShare(); }
  function recalcCore() {
    fitParcel();
    var c = compute();
    itemHints();
    var noItems = c.nItems === 0;
    if (el.estAnswer) el.estAnswer.hidden = noItems && c.styling === 0;
    if (el.estAllIn) el.estAllIn.hidden = noItems || c.custom;
    el.rSubtotal.textContent = noItems ? '—' : fmtLine(c.subtotal); el.rSubtotal.dataset.vnd = noItems ? '' : Math.round(c.subtotal);
    el.rFee.textContent = noItems ? '—' : fmtRow(c.fees); el.rFee.dataset.vnd = noItems ? '' : Math.round(c.fees);
    el.rFeeNote.textContent = c.nItems ? tf('est.itemcount', '(' + c.nItems + (c.nItems === 1 ? ' item' : ' items') + ')', { n: c.nItems }) : '';
    el.rBase.textContent = noItems ? '—' : fmtRow(c.base); el.rBase.dataset.vnd = noItems ? '' : Math.round(c.base);
    if (c.complex > 0) { el.rComplexRow.style.display = ''; el.rComplex.textContent = fmtRow(c.complex); }
    else { el.rComplexRow.style.display = 'none'; }
    if (el.rStopsRow) {
      if (c.stopsFee > 0) { el.rStopsRow.style.display = ''; el.rStops.textContent = '+' + fmtRow(c.stopsFee); }
      else { el.rStopsRow.style.display = 'none'; }
    }
    if (el.rGreenRow) {
      if (c.green > 0) { el.rGreenRow.style.display = ''; el.rGreen.textContent = '−' + fmtRow(c.green); }
      else { el.rGreenRow.style.display = 'none'; }
    }
    if (el.rStyleRow) {
      if (c.styling > 0) {
        el.rStyleRow.style.display = ''; el.rStyle.textContent = fmtLine(c.styling);
        if (el.rStyleNote) el.rStyleNote.textContent = c.styleCfg ? c.styleCfg.label : '';
      } else { el.rStyleRow.style.display = 'none'; if (el.rStyleNote) el.rStyleNote.textContent = ''; }
    }
    if (el.rCreditRow) {
      if (c.credit > 0) { el.rCreditRow.style.display = ''; el.rCredit.textContent = '−' + fmtLine(c.credit); el.rCredit.dataset.vnd = Math.round(c.credit); }
      else { el.rCreditRow.style.display = 'none'; }
    }
    /* Unused tier credit is never lost — it stays on the gift for a future
       order. Informational only: it is not part of this order's total. */
    if (el.rLeftoverRow) {
      if (c.creditLeft > 0) {
        el.rLeftoverRow.style.display = '';
        el.rLeftover.textContent = fmtVnd(c.creditLeft);
        if (el.rLeftoverUsd) el.rLeftoverUsd.textContent = '≈ ' + fmtCur(toCur(c.creditLeft));
      } else { el.rLeftoverRow.style.display = 'none'; }
    }
    var nonShip = c.subtotal + c.fees + c.base + c.complex + c.stopsFee - c.green + c.styling - c.credit;
    /* Currency-transfer allowance rides on the payable amount, so it flows
       into the deposit, the card fee and every total below automatically. */
    var fxAllow = Math.round(nonShip * (CONFIG.fxFee || 0));
    nonShip += fxAllow;
    if (el.rFxRow) {
      if (fxAllow > 0) { el.rFxRow.style.display = ''; el.rFx.textContent = fmtRow(fxAllow); }
      else { el.rFxRow.style.display = 'none'; }
    }
    /* "My fee" is one line (24 Nov 2026): per-piece fee, order handling, extra stops,
       rare sourcing, less the green discount, plus the currency transfer. Same money,
       one line; the parts stay itemised under "See what's included". */
    if (el.rMyFee) {
      var myFee = c.fees + c.base + c.complex + c.stopsFee - c.green + fxAllow;
      el.rMyFee.textContent = myFee > 0 ? fmtLine(myFee) : '—';
      el.rMyFee.dataset.vnd = myFee > 0 ? Math.round(myFee) : '';
    }
    renderPay(c, nonShip);
    renderCompare(c, nonShip);
    renderDuty(c);
    // When two destinations are in play, name the one this card is priced for.
    if (el.rShipNote) el.rShipNote.textContent = compareOn() ? '(' + regionLabel(el.region.value) + ')' : '';
    if (c.nItems === 0 && c.styling === 0) {
      // Nothing entered yet — an honest empty state, not a shipping band pretending to be a total.
      if (el.rCardRow) el.rCardRow.style.display = 'none';
      el.rShip.textContent = '—';
      el.rTotal.textContent = '—';
      el.rUsd.textContent = '—';
      if (el.estEmptyMsg) el.estEmptyMsg.style.display = '';
      hideSplit();
      updateFxStatus(); save(); return;
    }
    if (el.estEmptyMsg) el.estEmptyMsg.style.display = 'none';
    if (c.nItems === 0 && c.styling > 0) {
      // A styling service (consultation / edit) with no pieces sourced yet — nothing to ship.
      var cfS = c.card ? cardFee(nonShip) : 0;
      if (el.rCardRow) {
        if (cfS > 0) { el.rCardRow.style.display = ''; el.rCard.textContent = fmtRow(cfS); }
        else { el.rCardRow.style.display = 'none'; }
      }
      el.rShip.textContent = t('est.ship.later', 'Added with your pieces');
      el.rTotal.textContent = fmtRow(nonShip + cfS);
      el.rUsd.textContent = approx(nonShip + cfS) + usdTail(nonShip + cfS);
      hideSplit();                       // styling only — one payment, nothing to ship
      updateFxStatus(); save(); return;
    }
    if (c.custom) {
      var cf = c.card ? cardFee(nonShip) : 0;
      if (el.rCardRow) {
        if (cf > 0) { el.rCardRow.style.display = ''; el.rCard.textContent = fmtRow(cf) + t('est.card.plusship', ' (+ card fee on shipping at invoice)'); }
        else { el.rCardRow.style.display = 'none'; }
      }
      el.rShip.textContent = t('est.customquote', 'Custom quote');
      el.rTotal.textContent = fmtRow(nonShip + cf) + t('est.plusship', ' + shipping');
      el.rUsd.textContent = approx(nonShip + cf) + usdTail(nonShip + cf) + t('est.customhaul', ' + shipping (custom quote, 10kg+)');
      hideSplit();                       // shipping is hand-quoted, so no balance figure yet
    } else {
      // Two charges, so the card fee is calculated on each part separately.
      var s = splitOf(nonShip, c.ship, c.card);
      if (el.rCardRow) {
        if (s.feeLo > 0) { el.rCardRow.style.display = ''; el.rCard.textContent = fmtRow(s.feeLo) + ' – ' + fmtRow(s.feeHi); }
        else { el.rCardRow.style.display = 'none'; }
      }
      el.rShip.textContent = fmtLine(c.ship[0]) + ' – ' + fmtLine(c.ship[1]);
      el.rTotal.textContent = fmtVnd(s.lo) + ' – ' + fmtVnd(s.hi);
      el.rUsd.textContent = '≈ ' + fmtCur(toCur(s.lo)) + ' – ' + fmtCur(toCur(s.hi)) + usdTail(s.lo, s.hi);
      showSplit(s);
    }
    updateFxStatus();
    save();
  }

  /* ---- /estimate: the figures as the visitor reads them (25 Nov 2026) ----
     Every amount in whole money of their currency; the lines of the bill add up,
     to the unit, to the total under them (and My fee's parts to My fee); a card adds
     its own line; each payment says what it pays for. Exact đồng stays on data-vnd. */
  var lastFig = null;
  function renderPage() {
    var c = compute(), a = amounts(c);
    optionPrices();
    if (el.rCount) el.rCount.textContent = c.nItems > 0 ? '(' + c.nItems + ')' : '';
    lastFig = null;
    if (c.nItems === 0 && c.styling === 0) return;
    var dual = dualCur();
    var U = function (vnd) { return dual ? toCur(vnd) : vnd; };       // display units, unrounded
    var R = function (vnd) { return Math.round(U(vnd)); };
    var F = function (n) { return dual ? fmtWhole(n) : fmtVnd(n); };   // n is already whole
    var minus = function (n) { return '−' + F(Math.abs(n)); };
    var dep = R(a.nonShip);
    var bill = wholeParts([U(c.subtotal), U(a.myFee), U(c.styling), -U(c.credit)], dep);
    var fee = wholeParts([U(c.fees), U(c.base), U(c.stopsFee), U(c.complex), -U(c.green), U(a.fxAllow)], bill[1]);
    if (c.nItems) el.rSubtotal.textContent = F(bill[0]);
    el.rMyFee.textContent = a.myFee > 0 ? F(bill[1]) : '—';
    if (el.rMyFee2) el.rMyFee2.textContent = a.myFee > 0 ? F(bill[1]) : '—';
    if (c.styling > 0 && el.rStyle) el.rStyle.textContent = F(bill[2]);
    if (c.credit > 0 && el.rCredit) el.rCredit.textContent = minus(bill[3]);
    el.rFee.textContent = c.nItems ? F(fee[0]) : '—';
    el.rBase.textContent = c.nItems ? F(fee[1]) : '—';
    if (el.rStops) el.rStops.textContent = F(fee[2]);
    if (el.rComplex) el.rComplex.textContent = F(fee[3]);
    if (el.rGreen) el.rGreen.textContent = minus(fee[4]);
    if (el.rFx) el.rFx.textContent = F(fee[5]);
    // "2 × $20" when every piece pays the same and it multiplies out exactly; otherwise the count.
    var each = c.items.filter(function (v) { return v > 0; }).map(itemFee);
    var same = each.length > 0 && each.every(function (f) { return f === each[0]; });
    el.rFeeNote.textContent = !c.nItems ? '' : (same && R(each[0]) * each.length === fee[0])
      ? '(' + each.length + ' × ' + F(R(each[0])) + ')'
      : tf('est.itemcount', '(' + c.nItems + (c.nItems === 1 ? ' piece' : ' pieces') + ')', { n: c.nItems });
    // What a card adds, whichever option is chosen: the card option's tag, and the bill's card line.
    var shipLo = 0, shipHi = 0, addLo, addHi;
    if (c.nItems === 0 || c.custom) { addLo = addHi = R(a.nonShip + cardFee(a.nonShip)) - dep; }
    else {
      shipLo = R(c.ship[0]); shipHi = R(c.ship[1]);
      var sc = splitOf(a.nonShip, c.ship, true);
      addLo = R(sc.deposit) + R(sc.balLo) - dep - shipLo;
      addHi = R(sc.deposit) + R(sc.balHi) - dep - shipHi;
    }
    if (el.rPayCardTag) el.rPayCardTag.textContent = addHi > 0 ? '+' + rng(F(addLo), F(addHi)) : '+' + cardRatePct();
    var card = c.card && addHi > 0, cardText = rng(F(addLo), F(addHi));
    if (el.rCardLineRow) { el.rCardLineRow.style.display = card ? '' : 'none'; el.rCardLine.textContent = cardText; }
    if (el.rCardRow) { el.rCardRow.style.display = card ? '' : 'none'; el.rCard.textContent = cardText + (card && c.custom ? t('est.card.plusship', ' (+ card fee on shipping at invoice)') : ''); }
    var lo, hi, D = dep + (card && (c.nItems === 0 || c.custom) ? addLo : 0), balLo = shipLo, balHi = shipHi;
    if (c.nItems === 0) {                       // styling only: one payment, nothing to ship yet
      lo = hi = D;
      el.rShip.textContent = t('est.ship.later', 'Added with your pieces');
      el.rUsd.textContent = F(D) + usdTail(a.nonShip + (card ? cardFee(a.nonShip) : 0));
      el.rTotal.textContent = fmtVnd(a.nonShip + (card ? cardFee(a.nonShip) : 0));
    } else if (c.custom) {                      // over 10 kg: shipping is quoted by hand
      lo = hi = D;
      el.rShip.textContent = t('est.customquote', 'Custom quote');
      el.rUsd.textContent = F(D) + usdTail(a.nonShip + (card ? cardFee(a.nonShip) : 0)) + t('est.customhaul', ' + shipping (custom quote, 10kg+)');
    } else {
      var s = splitOf(a.nonShip, c.ship, card);
      if (card) { D = R(s.deposit); balLo = R(s.balLo); balHi = R(s.balHi); }
      lo = D + balLo; hi = D + balHi;
      el.rShip.textContent = rng(F(shipLo), F(shipHi));
      el.rUsd.textContent = rng(F(lo), F(hi)) + usdTail(s.lo, s.hi);
      el.rTotal.textContent = rng(fmtVnd(s.lo), fmtVnd(s.hi));
      el.rDeposit.textContent = F(D);
      el.rBalance.textContent = rng(F(balLo), F(balHi));
      // Each payment says what it pays for.
      var cardWord = t('est.cardline', 'Card fee (Stripe)').replace(/\s*\([^)]*\)\s*$/, '');
      var what = [t('est.items.h', 'Your pieces'), t('est.myfee', 'My fee')];
      if (c.styling > 0) what.push(t('est.styleline', 'Styling service'));
      if (el.rDepositWhat) el.rDepositWhat.textContent = what.join(' + ') + (c.credit > 0 ? ' − ' + t('est.creditline', 'Piece credit applied') : '') + (card ? ' + ' + cardWord : '');
      if (el.rBalanceWhat) el.rBalanceWhat.textContent = t('est.shiplbl', 'Shipping') + (card ? ' + ' + cardWord : '');
    }
    lastFig = { dual: dual, F: F, bill: bill, fee: fee, dep: dep, D: D, shipLo: shipLo, shipHi: shipHi, balLo: balLo, balHi: balHi, lo: lo, hi: hi, card: card, addLo: addLo, addHi: addHi };
  }
  /* More options name their prices in the visitor's own money: "3 shops · +$6". */
  function optionPrices() {
    var F = function (vnd) { return dualCur() ? fmtWhole(Math.round(toCur(vnd))) : fmtVnd(vnd); };
    var en = !window.SS_LANG || window.SS_LANG() === 'en';
    if (el.stops) Array.prototype.forEach.call(el.stops.options, function (o) {
      var n = parseInt(o.value, 10), extra = Math.max(0, n - CONFIG.stops.included) * CONFIG.stops.perExtra;
      if (en) o.textContent = extra === 0 ? '1–' + CONFIG.stops.included + ' shops · included'
        : (n >= 6 ? '6 or more shops' : n + ' shops') + ' · +' + F(extra) + (n >= 6 ? ', confirmed with you first' : '');
      else if (extra > 0) {
        // Rewrite from the translated source ("3 · +150.000₫"), never from our own last output.
        if (o.dataset.done !== o.textContent) o.dataset.src = o.textContent;
        o.textContent = (o.dataset.src || o.textContent).replace(/\+\s*[\d.,\s\u00a0\u202f]+₫/, '+' + F(extra));
      }
      o.dataset.done = o.textContent;
    });
    if (el.complexAmt) el.complexAmt.textContent = '+' + F(CONFIG.complexFee);
  }
  document.addEventListener('ss:lang', function () { if (isPage) recalc(); });

  function summary() {
    if (isPage) {
      /* The message that reaches me (25 Nov 2026): every piece with its link, the
         choices, then each line in exact đồng with the visitor's own money beside it,
         the two payments, and what is not included. Always in English, so it reads the
         same whichever language the page was in. */
      renderPage();
      var c = compute(), a = amounts(c), f = lastFig, links = readLinks();
      var rows = readItemRows();
      var both = function (vnd, shown) { return fmtVnd(vnd) + (f && f.dual ? ' (≈ ' + shown + ')' : ''); };
      var span = function (vLo, vHi, sLo, sHi) { return rng(fmtVnd(vLo), fmtVnd(vHi)) + (f && f.dual ? ' (≈ ' + rng(f.F(sLo), f.F(sHi)) + ')' : ''); };
      var pick = function (sel) { return sel && sel.selectedIndex >= 0 ? sel.options[sel.selectedIndex].textContent.trim() : ''; };
      var out = ['Estimate from seraphicstyler.com/estimate', ''];
      if (lastLink) out.push('Preview link: ' + lastLink, '');
      if (c.nItems) {
        out.push('Pieces (' + c.nItems + ')');
        rows.forEach(function (r, i) {
          if (!(r.vnd > 0)) return;
          out.push((i + 1) + '. ' + fmtVnd(r.vnd) + ' — ' + (r.link || ('no link yet' + (r.brand ? ' (from ' + r.brand + ')' : ''))));
        });
        out.push('');
      }
      out.push('Ships to: ' + pick(el.region), 'Parcel: ' + pick(el.weight), 'Shops: ' + pick(el.stops));
      if (el.complex && el.complex.checked) out.push('Rare or hard-to-find piece: yes');
      if (el.green && el.green.checked) out.push('Green shopping: yes');
      if (c.styling > 0) out.push('Styling: ' + pick(el.styling));
      out.push('Payment: ' + (c.card ? 'Card (Stripe)' : 'Bank transfer, Wise or Zelle'), '');
      if (f) {
        if (c.nItems) out.push('Your pieces: ' + both(c.subtotal, f.F(f.bill[0])));
        out.push('My fee: ' + both(a.myFee, f.F(f.bill[1])));
        if (c.nItems) out.push('  Per-piece fee: ' + fmtVnd(c.fees), '  Order fee: ' + fmtVnd(c.base));
        if (c.stopsFee > 0) out.push('  Extra shops: ' + fmtVnd(c.stopsFee));
        if (c.complex > 0) out.push('  Rare or hard-to-find piece: ' + fmtVnd(c.complex));
        if (c.green > 0) out.push('  Green shopping, 10% off the per-piece fee: −' + fmtVnd(c.green));
        if (a.fxAllow > 0) out.push('  Currency transfer (3%): ' + fmtVnd(a.fxAllow));
        if (c.styling > 0) out.push('Styling service: ' + both(c.styling, f.F(f.bill[2])));
        if (c.credit > 0) out.push('Piece credit applied: −' + fmtVnd(c.credit) + (f.dual ? ' (≈ −' + f.F(Math.abs(f.bill[3])) + ')' : ''));
        if (c.nItems === 0) out.push('Shipping: added with your pieces');
        else if (c.custom) out.push('Shipping: custom quote (over 10 kg)');
        else out.push('Shipping: ' + span(c.ship[0], c.ship[1], f.shipLo, f.shipHi));
        if (f.card) {
          var sp0 = c.nItems === 0 || c.custom ? null : splitOf(a.nonShip, c.ship, true);
          out.push('Card fee (Stripe): ' + (sp0 ? span(sp0.feeLo, sp0.feeHi, f.addLo, f.addHi) : both(cardFee(a.nonShip), f.F(f.addLo))));
        }
        if (c.nItems === 0 || c.custom) {
          var one = a.nonShip + (f.card ? cardFee(a.nonShip) : 0);
          out.push('Estimated total: ' + both(one, f.F(f.D)) + (c.custom ? ' + shipping (custom quote)' : ''));
        } else {
          var sp = splitOf(a.nonShip, c.ship, f.card);
          out.push('Estimated total: ' + span(sp.lo, sp.hi, f.lo, f.hi), '',
            'Paid in two parts',
            'Before I buy: ' + both(sp.deposit, f.F(f.D)),
            'Before it ships: ' + span(sp.balLo, sp.balHi, f.balLo, f.balHi));
        }
      }
      out.push('');
      if (el.rDutyNote && !el.rDutyNote.hidden) out.push(el.rDutyNote.textContent);
      else out.push('Not included: import tax, if your country charges it.');
      if (compareOn() && el.destCompare) out.push(el.destCompare.textContent.replace(/\s+/g, ' ').trim());
      if (el.fxStatus) out.push(el.fxStatus.textContent);
      return out.filter(function (line, i, all) { return line !== '' || (i > 0 && all[i - 1] !== ''); }).join('\n');
    }
    var c = compute();
    var nonShip = c.subtotal + c.fees + c.base + c.complex + c.stopsFee - c.green + c.styling - c.credit;
    var fxAllow = Math.round(nonShip * (CONFIG.fxFee || 0));
    nonShip += fxAllow;
    var region = el.region.options[el.region.selectedIndex].text;
    var links = readLinks();
    var lines = ['Hi! Here is my Seraphic Styler basket estimate:', ''];
    var n = 0;
    c.items.forEach(function (v, idx) {
      if (v > 0) { n++; lines.push('• Item ' + n + ': ' + fmtVnd(v) + (links[idx] ? ' — ' + links[idx] : '')); }
    });
    lines.push('',
      'Items subtotal: ' + fmtVnd(c.subtotal),
      'Service fees (per item): ' + fmtVnd(c.fees),
      'Base fee: ' + fmtVnd(c.base));
    if (c.styling > 0) lines.push('Styling service (' + (c.styleCfg ? c.styleCfg.label : '') + '): ' + fmtVnd(c.styling));
    if (c.credit > 0) lines.push('Piece credit applied (included in the tier): −' + fmtVnd(c.credit));
    if (c.creditLeft > 0) lines.push('Gift credit left over — saved for a future order: ' + fmtVnd(c.creditLeft));
    else if (c.styling > 0 && c.nItems === 0) lines.push('(Tier includes a ' + fmtVnd(c.styleCfg.credit) + ' piece credit — applied once pieces are added)');
    if (c.stopsFee > 0) lines.push('Additional stops (beyond 2 boutiques): +' + fmtVnd(c.stopsFee));
    if (c.complex > 0) lines.push('Complex sourcing: ' + fmtVnd(c.complex));
    if (c.green > 0) lines.push('Green shopping discount: −' + fmtVnd(c.green) + ' (sustainable brand)');
    if (fxAllow > 0) lines.push('Currency transfer allowance (3%, at cost): ' + fmtVnd(fxAllow));
    lines.push('Ship to: ' + region + ' (' + el.weight.value + ')');
    lines.push('Payment: ' + (c.card ? 'Card via Stripe (processing fee below)' : 'Bank transfer / Wise / Zelle (no card fee)'));
    if (c.nItems === 0 && c.styling > 0) {
      var cfS = c.card ? cardFee(nonShip) : 0;
      if (cfS > 0) lines.push('Card processing (Stripe ' + cardRatePct() + ' + $0.30 intl rate, at cost): ' + fmtVnd(cfS));
      lines.push('Shipping: added once your pieces are sourced',
        'ESTIMATED TOTAL (styling only): ' + fmtVnd(nonShip + cfS) + ' (≈ ' + fmtCur(toCur(nonShip + cfS)) + ')');
    } else if (c.custom) {
      var cf = c.card ? cardFee(nonShip) : 0;
      if (cf > 0) lines.push('Card processing (Stripe ' + cardRatePct() + ' + $0.30 intl rate, at cost): ' + fmtVnd(cf) + ' + card fee on shipping at invoice');
      lines.push('Est. before shipping: ' + fmtVnd(nonShip + cf) + ' (≈ ' + fmtCur(toCur(nonShip + cf)) + ')',
        'Shipping: CUSTOM QUOTE — heavy haul (10kg+), to confirm after packing plan');
    } else {
      var sp = splitOf(nonShip, c.ship, c.card);
      if (sp.feeLo > 0) lines.push('Card processing (Stripe ' + cardRatePct() + ' + $0.30 intl rate, at cost, both charges): ' + fmtVnd(sp.feeLo) + ' – ' + fmtVnd(sp.feeHi));
      lines.push('Est. shipping: ' + fmtVnd(c.ship[0]) + ' – ' + fmtVnd(c.ship[1]),
        'ESTIMATED TOTAL: ' + fmtVnd(sp.lo) + ' – ' + fmtVnd(sp.hi),
        '≈ ' + fmtCur(toCur(sp.lo)) + ' – ' + fmtCur(toCur(sp.hi)),
        '',
        'Split into the two payments:',
        '• Deposit to start (pieces + fees): ' + fmtVnd(sp.deposit) + ' (≈ ' + fmtCur(toCur(sp.deposit)) + ')',
        '• Balance before dispatch (shipping): ' + fmtVnd(sp.balLo) + ' – ' + fmtVnd(sp.balHi) + ' (≈ ' + fmtCur(toCur(sp.balLo)) + ' – ' + fmtCur(toCur(sp.balHi)) + ')');
    }
    if (el.rDutyNote && !el.rDutyNote.hidden) lines.push('', el.rDutyNote.textContent);
    if (compareOn()) {
      lines.push('', 'COMPARING TWO DESTINATIONS — please quote both:');
      if (c.custom) {
        lines.push('• ' + regionLabel(el.region.value) + ' — custom quote (10kg+)',
          '• ' + regionLabel(el.region2.value) + ' — custom quote (10kg+)');
      } else if (c.nItems === 0) {
        lines.push('• ' + regionLabel(el.region.value), '• ' + regionLabel(el.region2.value),
          '(shipping added once pieces are sourced)');
      } else {
        [el.region.value, el.region2.value].forEach(function (v) {
          var tt = totalsFor(nonShip, shipRange(v, el.weight.value), c.card);
          lines.push('• ' + regionLabel(v) + ': shipping ' + fmtVnd(tt.ship[0]) + ' – ' + fmtVnd(tt.ship[1]) +
            ' → total ' + fmtVnd(tt.lo) + ' – ' + fmtVnd(tt.hi) + ' (≈ ' + fmtCur(toCur(tt.lo)) + ' – ' + fmtCur(toCur(tt.hi)) + ')');
        });
      }
      lines.push('(I have not decided which destination yet — duty not included.)');
    }
    lines.push('', 'Please confirm my final quote — thank you! 🎀');
    return lines.join('\n');
  }

  function estimateParam(text) {
    if (text.length < 5000) return text; // keep well under browser URL limits for huge baskets
    return '(full estimate copied to clipboard — paste here)\n\n' + text.split('\n').slice(-6).join('\n');
  }

  function tallyUrl(text) {
    return CONFIG.contact.tally + '?about=' + encodeURIComponent("I'm confirming an estimate or paste-in result") +
      '&estimate=' + encodeURIComponent(estimateParam(text)) + '&source=home-estimator';
  }

  /* Before sending: settle any price still in question, then ask once for missing links. */
  function readyToSend() {
    var rows = Array.from(el.lineItems.querySelectorAll('.line-item'));
    var price = function (r) { return parsePrice(r.querySelector('.item-price').value); };
    var stuck = rows.filter(function (r) { var p = price(r); return p.ask || p.bad; })[0];
    if (stuck) { stuck.querySelector('.item-price').focus(); return false; }
    var missing = rows.filter(function (r) { return price(r).vnd > 0 && !r.querySelector('.item-link').value.trim() && !r.dataset.asked; });
    if (!missing.length) return true;
    missing.forEach(function (r) {
      var note = r.querySelector('.item-note');
      note.textContent = t('est.link.need', 'Paste the link so I can find this piece. No link? Press Send again.');
      note.hidden = false; r.dataset.asked = '1';
    });
    missing[0].querySelector('.item-link').focus();
    return false;
  }

  function send() {
    if (isPage && !readyToSend()) return;
    var c0 = compute();
    if (c0.nItems === 0 && c0.styling === 0) {
      if (el.copiedMsg) {
        el.copiedMsg.textContent = t('est.empty.send', 'Nothing to send yet — add an item price, or choose a styling tier.');
        el.copiedMsg.style.display = 'block';
      }
      return;
    }
    var text = summary();
    var enc = encodeURIComponent(text);
    if (navigator.clipboard) navigator.clipboard.writeText(text).catch(function () {});
    var form = tallyUrl(text);
    var parts = ['<a href="' + form + '" target="_blank" rel="noopener">' + (isPage ? esc(t('est.sent.form', 'open the form')) : 'the form') + '</a>'];
    if (CONFIG.contact.whatsapp) parts.push('<a href="https://wa.me/' + CONFIG.contact.whatsapp + '?text=' + enc + '" target="_blank" rel="noopener">WhatsApp</a>');
    parts.push('<a href="' + CONFIG.contact.instagram + '" target="_blank" rel="noopener">Instagram</a>');
    if (el.copiedMsg) {
      el.copiedMsg.innerHTML = (isPage ? esc(t('est.sent', "Your estimate is copied. If the form didn't open:")) + ' ' : esc(t('est.share.copied','Copied')) + ' · ') + parts.join(' · ');
      el.copiedMsg.style.display = 'block';
    }
    // the form is the system of record: it always arrives (mailto/DM often don't)
    if (window.Tally) {
      window.Tally.openPopup('gD10Kl', { layout: 'modal', width: 700, hideTitle: true, autoClose: 4000, hiddenFields: {
        about: "I'm confirming an estimate or paste-in result", estimate: estimateParam(text), source: 'home-estimator'
      } });
    } else {
      window.open(form, '_blank', 'noopener');
    }
  }

  /* Live rate, two independent sources + a 6h sessionStorage cache shared with
     the links page ('ss-fx'), so every page shows the SAME number and a
     one-provider outage never silently drops quotes to the static fallback. */
  function applyFx(d) {
    if (d && d.rates && Number.isFinite(Number(d.rates.VND)) && Number(d.rates.VND)>0) {
      fxRate = Number(d.rates.VND); allRates = d.rates; fxLive = true; fxWhen = d.when || '';
      populateCurrencies();
      return true;
    }
    return false;
  }
  /* ---- 24-hour preview links ----
     snapshot() is exactly what the form holds plus the rate the numbers were
     quoted at; restore() puts it back and pins that rate, so the client sees
     the figures I saw, not tomorrow's. The Worker stores it for 24h and then
     deletes it (api.seraphicstyler.com/v1/estimate-link). */
  /* The link service accepts http(s) URLs of up to 300 characters. Clients paste
     "shopee.vn/…", "www.instagram.com/…" or very long tracking URLs, so tidy each
     one rather than failing the whole link: add https://, drop tracking queries
     when too long, and leave out text that isn't a link at all. */
  function cleanLink(raw) {
    var l = String(raw || '').trim();
    if (!l) return '';
    if (!/^https?:\/\//i.test(l)) {
      if (/\s/.test(l) || !/^[\w-]+(\.[\w-]+)+(\/|$|\?|#|:)/.test(l.replace(/^\/\//, ''))) return '';
      l = 'https://' + l.replace(/^\/\//, '');
    }
    if (l.length > 300) l = l.split(/[?#]/)[0];
    return l.length > 300 ? '' : l;
  }
  function snapshot() {
    var prices = readItems(), links = readLinks(), items = [], lk = [];
    prices.forEach(function (v, i) { if (v > 0) { items.push(Math.round(v)); lk.push(cleanLink(links[i])); } });
    var c = curCode();
    return {
      items: items, links: lk, region: el.region.value, region2: (el.region2 && el.region2.value) || '',
      compare: !!(el.compareDest && el.compareDest.checked), weight: el.weight.value, stops: el.stops ? el.stops.value : '',
      complex: !!el.complex.checked, green: !!(el.green && el.green.checked), styling: el.styling ? el.styling.value : '',
      pay: (el.payMethod && el.payMethod.value) || 'bank', cur: c,
      fx: { vndPerUsd: fxRate, rate: rateFor(c), when: fxWhen, live: fxLive }
    };
  }
  function restoreChoice(select,value) {
    if(select&&Array.from(select.options).some(function(option){return option.value===String(value);}))select.value=String(value);
  }
  function restore(d) {
    weightChosen = true;   // a preview shows exactly what was quoted
    el.lineItems.innerHTML = '';
    (Array.isArray(d.items)?d.items:[]).slice(0,100).forEach(function (v, i) { if((typeof v==='string'||typeof v==='number')&&Number.isFinite(parseVnd(v)))addItem(String(v), (Array.isArray(d.links)&&typeof d.links[i]==='string')?d.links[i]:''); });
    if (!el.lineItems.children.length) addItem('');
    if (d.region) restoreChoice(el.region, d.region);
    if (d.weight) restoreChoice(el.weight, d.weight);
    if (el.stops && d.stops) restoreChoice(el.stops, d.stops);
    el.complex.checked = !!d.complex;
    if (el.green) el.green.checked = !!d.green;
    if (el.styling && d.styling) restoreChoice(el.styling, d.styling);
    if (el.payMethod && d.pay) restoreChoice(el.payMethod, d.pay);
    if (el.estCurrency && d.cur) restoreChoice(el.estCurrency, d.cur);
    if (el.region2 && d.region2) restoreChoice(el.region2, d.region2);
    if (el.compareDest) { el.compareDest.checked = !!d.compare; if (el.compareWrap) el.compareWrap.hidden = !d.compare; }
    if (d.fx && d.fx.vndPerUsd) {
      fxRate = d.fx.vndPerUsd; fxWhen = d.fx.when || ''; fxLive = true;
      allRates = { USD: 1, VND: d.fx.vndPerUsd }; allRates[d.cur || 'USD'] = d.fx.rate || 1;
    }
  }
  function fmtWhen(iso) {
    try { return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }); } catch (e) { return iso; }
  }
  /* A preview freezes the đồng rate it was quoted at, but only stores the one
     currency it was made in — so any other currency read "Conversion
     unavailable". Fill the rest from today's table, keeping the frozen đồng
     rate (so the quoted total never moves). */
  function fillPreviewRates() {
    function merge(rates) {
      if (!rates || !preview || !preview.fx) return;
      var keep = allRates || {};
      allRates = Object.assign({}, rates, keep, { USD: 1, VND: preview.fx.vndPerUsd });
      populateCurrencies(); recalc();
    }
    try { var c = JSON.parse(sessionStorage.getItem('ss-fx') || 'null'); if (c && c.d && c.d.rates && (Date.now() - c.t) < 216e5) return merge(c.d.rates); } catch (e) {}
    fetch('https://open.er-api.com/v6/latest/USD').then(function (r) { return r.json(); })
      .then(function (d) { if (!d || !d.rates) throw new Error('none'); merge(d.rates); })
      .catch(function () {
        fetch('https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.min.json').then(function (r) { return r.json(); })
          .then(function (d) { var src = d && d.usd, rates = {}; if (!src) return; for (var k in src) rates[k.toUpperCase()] = src[k]; merge(rates); })
          .catch(function () {});
      });
  }
  function loadPreview(id) {
    if (el.previewNote) { el.previewNote.style.display = 'block'; el.previewNote.textContent = t('est.preview.loading', 'Loading your preview…'); }
    fetch(API + '/v1/estimate-link/' + encodeURIComponent(id))
      .then(function (r) {
        if (r.status === 404 || r.status === 410) throw new Error('gone');
        if (!r.ok) throw new Error('offline');
        return r.json();
      })
      .then(function (j) {
        if (!j || !j.ok || !j.estimate) throw new Error('offline');
        preview = j.estimate; restore(preview); recalc(); fillPreviewRates();
        if (el.previewNote) el.previewNote.textContent = t('est.preview.note', 'Shared estimate using the original exchange rate. This link expires') + ' ' + fmtWhen(preview.expiresAt) + '.';
      })
      .catch(function (err) {
        preview=null;
        if (err.message !== 'gone') {
          if (el.previewNote) el.previewNote.textContent = 'We couldn’t load this preview. Check your connection and refresh the page.';
          loadFx(); recalc(); return;
        }
        if (el.previewNote) el.previewNote.textContent = t('est.preview.gone', 'This link has expired or is unavailable. Ask for a new link or enter your own prices.');
        loadFx(); recalc();
      });
  }
  var lastLink = '', sharedState = '', shareRequest;
  function renderShareUrl(url) {
    if (!el.shareUrl) return;
    el.shareUrl.href = url;
    el.shareUrl.textContent = '';
    var m = /^(https?:\/\/[^/]+)(\/estimate\?e=)([a-z2-9]+)$/i.exec(url);
    if (m) {
      var path = document.createElement('span');
      path.className = 'share-path';
      var code = document.createElement('span');
      code.className = 'share-code';
      code.textContent = m[3];
      path.append(document.createTextNode(m[2]), code);
      el.shareUrl.append(
        document.createTextNode(m[1]),
        document.createElement('wbr'),
        path
      );
    } else {
      el.shareUrl.textContent = url;
    }
  }
  function refreshShare() {
    if (!sharedState || sharedState === JSON.stringify(snapshot())) return;
    if (shareRequest) shareRequest.abort();
    shareRequest = null;
    sharedState = lastLink = '';
    if (el.previewLink) el.previewLink.disabled = false;
    if (el.shareCard) el.shareCard.classList.remove('is-made');
    if (el.shareRow) el.shareRow.hidden = true;
    if (el.shareUrl) { el.shareUrl.removeAttribute('href'); el.shareUrl.textContent = ''; }
    if (el.previewMsg) el.previewMsg.style.display = 'none';
  }
  async function copyLastLink() {
    if (!lastLink || !el.shareCopy) return;
    var link = lastLink;
    try {
      await navigator.clipboard.writeText(link);
      if (link !== lastLink) return;
      el.shareCopy.textContent = t('est.share.copied', 'Copied');
      el.shareCopy.classList.add('is-done');
    } catch (err) {
      if (link !== lastLink) return;
      window.getSelection().selectAllChildren(el.shareUrl);
      el.previewMsg.textContent = 'The link is selected. Use Copy on your device, or press Ctrl+C or Command+C. ' + el.previewMsg.dataset.expiry;
    }
  }
  function makePreviewLink() {
    if (shareRequest) return;
    var invalid = el.lineItems.querySelector('.item-price[aria-invalid="true"]');
    if (invalid) {
      el.previewMsg.style.display = 'block';
      el.previewMsg.textContent = t('est.check', 'Check the highlighted price before sharing.');
      invalid.focus();
      return;
    }
    if(!Number.isFinite(chargeRate(curCode()))){el.previewMsg.textContent=t('estimate.unavailable','Conversion unavailable');el.previewMsg.style.display='block';return;}
    var snap = snapshot();
    if (!el.previewMsg) return;
    if (!snap.items.length && (!snap.styling || snap.styling === 'none')) {
      el.previewMsg.style.display = 'block';
      el.previewMsg.textContent = t('est.preview.empty', 'Nothing to share yet — add an item price, or choose a styling tier.');
      return;
    }
    el.previewMsg.style.display = 'block';
    el.previewMsg.textContent = t('est.preview.making', 'Creating the link…');
    var request = shareRequest = new AbortController();
    var timer = setTimeout(function () { request.abort(); }, 15000);
    el.previewLink.disabled = true;
    sharedState = JSON.stringify(snap);
    fetch(API + '/v1/estimate-link', { method: 'POST', headers: { 'content-type': 'application/json' }, body: sharedState, signal: request.signal })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (request !== shareRequest) return;
        if (!j || !j.ok || !/^https:\/\/www\.seraphicstyler\.com\/estimate\?e=[a-z2-9]{7}$/.test(j.url) || !Number.isFinite(Date.parse(j.expiresAt))) throw new Error((j && j.error && j.error.message) || '');
        lastLink = j.url;
        if (el.shareRow && el.shareUrl) {
          renderShareUrl(lastLink);
          el.shareRow.hidden = false;
          if (el.shareCard) el.shareCard.classList.add('is-made');
          el.shareCopy.textContent = t('est.share.copy', 'Copy');
          el.shareCopy.classList.remove('is-done');
          el.shareCopy.focus({preventScroll:true});
        }
        el.previewMsg.textContent = el.previewMsg.dataset.expiry = t('est.preview.until', 'Link expires') + ' ' + fmtWhen(j.expiresAt) + '.';
      })
      .catch(function (e) {
        if (request !== shareRequest) return;
        sharedState = '';
        el.previewMsg.textContent = t('est.preview.fail', 'Could not create the link.') + ' ' + t('est.preview.retry', 'Check your connection and try again.');
      })
      .finally(function () {
        clearTimeout(timer);
        if (request === shareRequest) { shareRequest = null; el.previewLink.disabled = false; }
      });
  }

  function storeFx(d) { try { sessionStorage.setItem('ss-fx', JSON.stringify({ t: Date.now(), d: d })); } catch (e) {} }
  function loadFx() {
    el.fxStatus.textContent = t('est.fx.loading', 'Loading live rate…');
    try {
      var c = JSON.parse(sessionStorage.getItem('ss-fx') || 'null');
      if (c && c.t && (Date.now() - c.t) < 216e5 && applyFx(c.d)) { recalc(); return; }
    } catch (e) {}
    fetch('https://open.er-api.com/v6/latest/USD')
      .then(function (r) { return r.json(); })
      .then(function (d) {
        var pack = { rates: d && d.rates, when: d && d.time_last_update_utc ? new Date(d.time_last_update_utc).toISOString().slice(0, 10) : '' };
        if (!applyFx(pack)) throw new Error('no VND');
        storeFx(pack); recalc();
      })
      .catch(function () {
        fetch('https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.min.json')
          .then(function (r) { return r.json(); })
          .then(function (d) {
            var src = d && d.usd; if (!src) throw new Error('no data');
            var rates = {}; for (var k in src) rates[k.toUpperCase()] = src[k];
            var pack = { rates: rates, when: d.date || '' };
            if (!applyFx(pack)) throw new Error('no VND');
            storeFx(pack); recalc();
          })
          .catch(function () {
            fxRate = CONFIG.fx.fallbackVndPerUsd; allRates = null; fxLive = false;
            recalc();
          });
      });
  }

  el.addItem.addEventListener('click', function () {
    addItem(''); recalc();
    if (isPage) el.lineItems.lastElementChild.querySelector('.item-price').focus();
  });
  el.region.addEventListener('change', function () {
    // Never let both selects sit on the same region — the comparison would be a no-op.
    if (el.region2 && el.region2.value === el.region.value) el.region2.value = firstOtherRegion(el.region.value);
    recalc();
  });
  if (el.region2) el.region2.addEventListener('change', recalc);
  if (el.compareDest) el.compareDest.addEventListener('change', function () {
    if (el.compareWrap) el.compareWrap.hidden = !el.compareDest.checked;
    if (el.compareDest.checked && el.region2 && el.region2.value === el.region.value) {
      el.region2.value = firstOtherRegion(el.region.value);
    }
    recalc();
  });
  // "Ship here" inside the comparison promotes that region to the primary one,
  // and demotes the previous primary into the compare slot (so nothing is lost).
  if (el.destCompare) el.destCompare.addEventListener('click', function (e) {
    var b = e.target.closest('[data-use-region]');
    if (!b) return;
    var pick = b.getAttribute('data-use-region');
    if (pick === el.region.value) { el.compareDest.checked = false; if (el.compareWrap) el.compareWrap.hidden = true; }
    else { el.region2.value = el.region.value; el.region.value = pick; }
    recalc();
  });
  el.weight.addEventListener('change', function () { weightChosen = true; recalc(); });
  if (el.stops) el.stops.addEventListener('change', recalc);
  el.complex.addEventListener('change', recalc);
  if (el.green) el.green.addEventListener('change', recalc);
  if (el.styling) el.styling.addEventListener('change', recalc);
  if (el.payMethod) el.payMethod.addEventListener('change', recalc);
  if (el.payChoice) el.payChoice.addEventListener('change', function (e) {
    if (!e.target || e.target.name !== 'estPay' || !el.payMethod) return;
    el.payMethod.value = e.target.value;
    recalc();
  });
  if (el.estCurrency) el.estCurrency.addEventListener('change', function () {
    try { localStorage.setItem(PICKED_KEY, el.estCurrency.value); } catch (e) {}   // a choice the visitor made themselves
    recalc();
  });
  el.sendBasket.addEventListener('click', send);
  if (el.previewLink) el.previewLink.addEventListener('click', makePreviewLink);
  if (el.shareCopy) el.shareCopy.addEventListener('click', copyLastLink);
  document.addEventListener('ss:lang', recalc);  // re-render computed strings (item count, custom-quote) in the new language

  var previewId = null;
  try { previewId = new URLSearchParams(location.search).get('e'); } catch (e) {}
  var saved = null;
  try { saved = JSON.parse(localStorage.getItem('ss-basket')); } catch (e) {}
  if (previewId && /^[a-z2-9]{7}$/.test(previewId)) {
    addItem('');
    loadPreview(previewId);
  } else if (saved && Array.isArray(saved.items) && saved.items.length) {
    saved.items.slice(0,100).forEach(function (v, i) { addItem((typeof v==='string'||typeof v==='number')?v:'', (Array.isArray(saved.links)&&typeof saved.links[i]==='string')?saved.links[i]:''); });
    if (saved.region) restoreChoice(el.region, saved.region);
    if (saved.weight) restoreChoice(el.weight, saved.weight);
    weightChosen = !!saved.wc || (!!saved.weight && saved.weight !== 'light');
    if (saved.stops && el.stops) restoreChoice(el.stops, saved.stops); // absent (old baskets) → default 1–2 included
    if (saved.complex) el.complex.checked = true;
    if (saved.green && el.green) el.green.checked = true;
    if (saved.styling && el.styling) restoreChoice(el.styling, saved.styling); // absent (old baskets) → default 'none'
    if (saved.pay && el.payMethod) restoreChoice(el.payMethod, saved.pay); // absent (old baskets, tray handoff) → default 'bank'
    if (saved.cur && el.estCurrency) restoreChoice(el.estCurrency, saved.cur);
    if (saved.region2 && el.region2) restoreChoice(el.region2, saved.region2);
    if (saved.compare && el.compareDest) {                    // absent (older baskets) → comparison off
      el.compareDest.checked = true;
      if (el.compareWrap) el.compareWrap.hidden = false;
      if (el.region2 && el.region2.value === el.region.value) el.region2.value = firstOtherRegion(el.region.value);
    }
  } else { addItem(''); }
  if (!(previewId && /^[a-z2-9]{7}$/.test(previewId))) {
    restoreChoice(el.estCurrency, pickedCurrency() || timeZoneCurrency());
    if (isPage && !(saved && saved.region)) restoreChoice(el.region, timeZoneRegion());
    loadFx();
  }
  recalc();
})();
