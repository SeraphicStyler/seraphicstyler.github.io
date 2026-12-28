/* Seraphic Styler — rough bulk-order estimator (#bulkEst on the home page).
   A planning figure, not a checkout: the group rate from the #bulk bar (15%
   of the order from $1,000, 20% with made-to-measure or rush — the 5 Aug 2026
   commission policy, live 1 Oct 2026), the base fee and shipping bands from
   js/estimator.js CONFIG (loaded first on this page; local fallbacks keep it
   alive if that ever changes). Keep the rates here in step with the bar. */
(function () {
  'use strict';

  var out = document.getElementById('beOut');
  var vEl = document.getElementById('beValue');
  var pEl = document.getElementById('bePieces');
  var rEl = document.getElementById('beRegion');
  var repEl = document.getElementById('beRepeats');
  var resEl = document.getElementById('beResale');
  var mtmEl = document.getElementById('beMtm');

  var C = window.CONFIG || {};
  var FX = (C.fx && C.fx.fallbackVndPerUsd) || 25850;
  var BASE = C.baseFee || 250000;
  var MIN = (C.fee && C.fee.minFee) || 500000;
  var MID = (C.fee && C.fee.midThreshold) || 5000000;
  var SHIP = C.shipping || {
    asia:    { standard: [1800000, 5000000] },  oceania: { standard: [2800000, 7500000] },
    us:      { standard: [3800000, 10000000] }, eu:      { standard: [3600000, 9500000] },
    mena:    { standard: [3500000, 9300000] },  sca:     { standard: [3400000, 9200000] },
    latam:   { standard: [4500000, 11500000] }, africa:  { standard: [4600000, 12000000] }
  };
  var KG_PER_PIECE = 0.35;

  function vnd(x) { return Math.round(x).toLocaleString('en-US') + '₫'; }
  function usd(x) { return '$' + Math.round(x).toLocaleString('en-US'); }
  function row(label, value, cls) {
    return '<div class="be-row' + (cls ? ' ' + cls : '') + '"><dt>' + label + '</dt><dd>' + value + '</dd></div>';
  }

  /* Under $1,000 the standard per-item model applies (8%, 7% above 5M₫,
     500k₫ minimum). From $1,000 the fee is one share of the order at every
     size — 15%, or 20% with made-to-measure or rush; the per-piece minimum
     stays only for distinct pieces under $3,000 — repeats of one piece waive
     it, exactly as the footnote says. */
  function fee(totalVnd, totalUsd, pieces, repeats, mtm) {
    if (totalUsd < 1000) {
      var avg = totalVnd / pieces;
      var rate = avg > MID ? 0.07 : 0.08;
      return { amount: pieces * Math.max(avg * rate, MIN),
               label: 'Standard rate — ' + Math.round(rate * 100) + '% per piece, ' + vnd(MIN) + ' minimum' };
    }
    var pct = mtm ? 0.20 : 0.15;
    var amount = totalVnd * pct;
    var label = mtm ? '20% — made to measure or rush' : '15% of the order';
    if (totalUsd < 3000 && !repeats) {
      var floor = pieces * MIN;
      if (floor > amount) { amount = floor; label += ' — per-piece minimum applies to distinct pieces'; }
      else label += ', minimum cleared';
    } else {
      label += ', minimum waived';
    }
    if (totalUsd >= 10000) label += ' · quoted in writing first';
    return { amount: amount, label: label };
  }

  function quote(value, pieces, repeats, rush) {
    var cost = value * FX, service = fee(cost, value, pieces, repeats, rush);
    var total = cost + service.amount + BASE;
    return { cost:cost, service:service, total:total, base:BASE, fx:FX,
      first:total-service.amount/2, second:service.amount/2 };
  }
  window.SS_GROUP_QUOTE = quote;
  if (!out || !vEl || !pEl || !rEl) return;
  function render() {
    /* Resale is a different lane: the group rate here would misquote agent
       work at group rates. Route to boutique buying instead of pricing. */
    if (resEl && resEl.checked) {
      out.innerHTML = '<p class="be-waiting">Stock for a boutique or resale adds scouting: a $250 scouting fee per round, then the same 15% of the pieces. See boutique buying for the full breakdown.</p>' +
        '<div class="be-cta"><a class="btn btn-primary" href="#btqEst">Rough out your buy in the boutique estimator →</a></div>';
      return;
    }
    var totalUsd = parseFloat(vEl.value);
    var pieces = parseInt(pEl.value, 10);
    if (!(totalUsd > 0) || !(pieces > 0)) {
      out.innerHTML = '<p class="be-waiting">Enter a value and a piece count — the breakdown appears here.</p>';
      return;
    }
    var q = quote(totalUsd, pieces, repEl.checked, !!(mtmEl && mtmEl.checked));
    var totalVnd = q.cost, f = q.service;
    var kg = pieces * KG_PER_PIECE;
    var band = (SHIP[rEl.value] || SHIP.us).standard;

    var shipLine, shipLow, shipHigh, custom = kg > 10;
    if (custom) {
      var boxes = Math.ceil(kg / 10);
      shipLow = band[0] * boxes; shipHigh = band[1] * boxes;
      shipLine = 'Quoted after packing — as ' + boxes + ' standard boxes for planning: ' +
        vnd(shipLow) + '–' + vnd(shipHigh) + ' · ≈' + usd(shipLow / FX) + '–' + usd(shipHigh / FX);
    } else {
      shipLow = band[0]; shipHigh = band[1];
      shipLine = vnd(shipLow) + '–' + vnd(shipHigh) + ' · ≈' + usd(shipLow / FX) + '–' + usd(shipHigh / FX);
    }

    var low = totalVnd + f.amount + BASE + shipLow;
    var high = totalVnd + f.amount + BASE + shipHigh;
    /* paid in two: pieces + half the fee + base to begin; the other half of
       the fee + exact shipping before dispatch — the section's own rule */
    var p1 = q.first;
    var p2 = q.second;
    var html = '<dl class="bx-rows">';
    html += row('Pieces at cost', vnd(totalVnd) + ' · ' + usd(totalUsd));
    html += row('Service fee — ' + f.label, vnd(f.amount) + ' · ≈' + usd(f.amount / FX));
    html += row('Base fee', vnd(BASE));
    html += row('One shipment, ≈' + (Math.round(kg * 10) / 10) + 'kg' + (custom ? '' : ', ' + rEl.options[rEl.selectedIndex].text + ' band'), shipLine);
    html += row('Paid in two', '≈' + usd(p1 / FX) + ' to begin · ≈' + usd(p2 / FX) + ' + exact shipping before dispatch');
    html += row('Landed, before customs', '≈' + usd(low / FX) + '–' + usd(high / FX), 'bx-total');
    html += row('Per piece, landed', '≈' + usd(low / FX / pieces) + '–' + usd(high / FX / pieces), 'bx-per');
    html += '</dl>';
    html += '<div class="be-cta"><a class="btn btn-primary" target="_blank" rel="noopener" id="beSend" href="#">Send me this list →</a></div>';
    out.innerHTML = html;

    /* the CTA carries the breakdown into the same inquiry form as everything else */
    var summary = 'Group/bulk order — rough figures\n' +
      'Pieces at cost: ' + usd(totalUsd) + ' (' + pieces + ' pieces' + (repEl.checked ? ', mostly repeats' : '') + ')\n' +
      'Service fee: ' + f.label + ' ≈ ' + usd(f.amount / FX) + '\n' +
      'Destination: ' + rEl.options[rEl.selectedIndex].text + ' · ≈' + (Math.round(kg * 10) / 10) + 'kg\n' +
      'Paid in two: ≈' + usd(p1 / FX) + ' to begin, ≈' + usd(p2 / FX) + ' + shipping before dispatch\n' +
      'Landed before customs: ≈' + usd(low / FX) + '–' + usd(high / FX);
    var TALLY = (C.contact && C.contact.tally) || 'https://tally.so/r/gD10Kl';
    var send = document.getElementById('beSend');
    send.setAttribute('href', TALLY + '?about=' + encodeURIComponent('I need corporate / group / bulk buying support') +
      '&style=' + encodeURIComponent(summary) + '&source=home-bulk-estimator');
    send.addEventListener('click', function (e) {
      if (!window.Tally) return; /* href opens in a new tab as the fallback */
      e.preventDefault();
      window.Tally.openPopup('gD10Kl', { layout: 'modal', width: 700, hideTitle: true, autoClose: 4000,
        hiddenFields: { about: 'I need corporate / group / bulk buying support', style: summary, source: 'home-bulk-estimator' } });
    });
  }

  ['input', 'change'].forEach(function (ev) {
    vEl.addEventListener(ev, render); pEl.addEventListener(ev, render);
    rEl.addEventListener(ev, render); repEl.addEventListener(ev, render);
    if (resEl) resEl.addEventListener(ev, render);
    if (mtmEl) mtmEl.addEventListener(ev, render);
  });
})();
