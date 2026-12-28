// Two small, local previews. No purchases, form submissions or saved basket changes.
(() => {
  const start = document.querySelector('#start');
  const pricing = window.SS_PRICING;
  if (!start || !pricing) return;
  const {data:d, fmt:f} = pricing;
  const money = value => f.usd0(value);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const motion = () => !reduced.matches && !document.documentElement.classList.contains('rm');
  const original = start.querySelector('.sd-doors');
  const trace = original.querySelectorAll('a')[1].getAttribute('href');
  const stories = [
    ['A priced link','Sourcing','“I want this dress in blue, size M.”',
      'Send the shop link, size and destination. I confirm the total, buy the exact dress you approved and photograph it before shipping.',
      'From about '+money(d.sourcing.minFeeVnd/d.fx.vndPerUsd)+' per piece, plus an order fee, the item and shipping.','Estimate my order','estimate'],
    ['A screenshot','The Trace','“I saved this dress, but where can I buy it?”',
      'Send the image or post. I contact the shop to check the price, colour and size. Choose this for custom measurements, too.',
      money(d.trace.usd)+' per piece upfront. The search fee is separate from the purchase.','Start a Trace',trace],
    ['An occasion','Styling','“I need outfits for a weekend wedding.”',
      'Tell me the dress code, your measurements and budget. I choose pieces that work together and show you the options before buying.',
      'From '+money(d.styling[0].totalUsd)+', including '+money(d.styling[0].creditUsd)+' toward clothing.','Try a styling budget','#styling-example'],
    ['A store to stock','Boutiques','“I need a summer collection for my shop.”',
      'Share your target prices, quantities and size range. I scout suppliers in Sài Gòn and help you plan a wholesale order for resale.',
      money(d.boutique.scoutUsd)+' scouting fee plus '+f.pct(d.boutique.pct)+' of the order.','Plan a boutique order','boutique-calculator']
  ];
  const box = document.createElement('div');
  box.className = 'sx sx-stories';
  box.innerHTML = `
    <div class="sx-options" role="group" aria-label="Choose an example">
      ${stories.map(s=>'<button type="button">'+s[0]+'</button>').join('')}
    </div>
    <div class="sx-spread">
      <div class="sx-art" aria-hidden="true">
        <svg viewBox="0 0 300 202" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">
          <defs>
            <g id="sx-frock" fill="var(--surface-solid)">
              <path d="M-24 0l-12 9 11 31-26 74q51 17 102 0L25 40 36 9 24 0C16 22-16 22-24 0Z"/>
              <path d="M-25 40q25 6 50 0M-34 13l59 27M-25 40l59-27M-12 43l-13 73M11 43l13 73M0 45v74" fill="none"/>
            </g>
            <g id="sx-jacket" fill="var(--surface-solid)">
              <path d="M-14 0l-25 11-13 83 18 4 10-54-4 68H28l-4-68 10 54 18-4-13-83L14 0Z"/>
              <path d="M-14 0L0 56 14 0M-14 0l-8 22 10 2-3 8L0 56l15-24-3-8 10-2L14 0M0 56v56M-21 78h13M8 78h13"/>
            </g>
          </defs>
          <g data-scene>
            <rect x="57" y="10" width="147" height="180" rx="12" fill="var(--surface-solid)"/>
            <path d="M57 35h147M70 23h2m6 0h2m6 0h2m13 0h85"/>
            <use href="#sx-frock" transform="translate(130 47) scale(.8)"/>
            <path d="M89 161h80m-66 12h52"/>
            <g data-detail transform="rotate(9 207 126)"><path fill="var(--surface-solid)" d="M156 125l23-21h91v42h-91z"/><circle cx="173" cy="125" r="3"/><text x="187" y="131">850,000₫</text></g>
          </g>
          <g data-scene>
            <g transform="rotate(-8 132 100)"><rect x="61" y="14" width="138" height="175" rx="5" fill="var(--surface-solid)"/>
              <rect x="71" y="24" width="118" height="135" rx="2"/><use href="#sx-frock" x="130" y="30"/><path d="M82 174h59"/></g>
            <g data-detail><circle cx="185" cy="99" r="43" fill="var(--surface-solid)" fill-opacity=".65" stroke-width="3"/><path d="M216 130l42 42" stroke-width="8"/><path d="M157 96q3-20 24-25"/></g>
          </g>
          <g data-scene>
            <g transform="rotate(-7 95 92)"><rect x="35" y="22" width="115" height="157" rx="5" fill="var(--surface-solid)"/><use href="#sx-frock" transform="translate(92 47) scale(.88)"/></g>
            <g data-detail transform="rotate(6 193 100)"><rect x="132" y="13" width="119" height="156" rx="5" fill="var(--surface-solid)"/><use href="#sx-jacket" transform="translate(192 36) scale(.95)"/></g>
            <g data-detail>${['#d6dff6','#7797ce','#243e79'].map((c,i)=>'<circle cx="'+(153+i*32)+'" cy="169" r="18" fill="'+c+'"/>').join('')}</g>
          </g>
          <g data-scene>
            <path d="M24 189h36m180 0h36M42 189V20h216v169M26 31h248" stroke-width="3"/>
            ${[84,148,212].map((x,i)=>'<g data-detail transform="translate('+x+' 31)"><path d="M-5 1a5 5 0 1 1 5 5v6l-31 16h62L0 12"/><use href="#sx-'+(i===1?'frock':'jacket')+'" transform="translate(0 19) scale(.83)"/></g>').join('')}
          </g>
        </svg>
      </div>
      <div class="sx-copy" aria-live="polite" aria-atomic="true">
        <h3></h3><blockquote></blockquote><p></p><div class="sx-price"></div><a class="sx-go"></a>
      </div>
    </div>`;
  const buttons = [...box.querySelectorAll('button')];
  const scenes = [...box.querySelectorAll('[data-scene]')];
  function choose(i,animate=true) {
    const [,title,quote,body,price,label,href] = stories[i];
    buttons.forEach((b,n)=>b.setAttribute('aria-pressed',n===i));
    scenes.forEach((scene,n)=>scene.style.display = n===i ? '' : 'none');
    const copy = box.querySelector('.sx-copy');
    copy.querySelector('h3').textContent = title;
    copy.querySelector('blockquote').textContent = quote;
    copy.querySelector('p').textContent = body;
    copy.querySelector('.sx-price').textContent = price;
    const a = copy.querySelector('a');
    // A plain local file server does not resolve GitHub Pages' extensionless URLs.
    a.href = ['localhost','127.0.0.1'].includes(location.hostname) && !href.includes(':') && !href.startsWith('#') ? href+'.html' : href;
    a.textContent = label+' →';
    if (!animate || !motion()) return;
    copy.animate([{opacity:.45,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:340,easing:'ease-out'});
    scenes[i].querySelectorAll('[data-detail]').forEach((node,n) => {
      node.animate([{opacity:0,translate:i===1?'-45px 24px':'0 -14px'},{opacity:1,translate:'0 0'}],
        {duration:720,delay:110+n*140,easing:'cubic-bezier(.2,.7,.2,1)',fill:'backwards'});
    });
  }
  buttons.forEach((b,i)=>b.onclick=()=>{ entrance.disconnect(); choose(i); });
  original.replaceWith(box);
  choose(0,false);
  const entrance = new IntersectionObserver(([entry])=>{
    if (!entry.isIntersecting) return;
    entrance.disconnect();
    choose(0);
  },{threshold:.3});
  entrance.observe(box.querySelector('.sx-art'));
  const intro = document.querySelector('.ss-menu-identity p');
  if (intro) {
    const link = document.createElement('a');
    link.href = '#start';
    link.textContent = 'Compare examples';
    const ask = intro.querySelector('a');
    if (ask) intro.replaceChildren(link,' · ',ask);
  }

  const studio = document.querySelector('#styling-example');
  const tiers = d.styling.filter(t=>!t.from && t.creditUsd!=null);
  const example = d.stylingExample;
  studio.classList.add('sx','sx-studio');
  studio.innerHTML = `
    <h3>How far does your styling credit go?</h3>
    <p>Choose a package, then adjust the price of the clothes. The credit is already part of the package price.</p>
    <div class="sx-options" role="group" aria-label="Styling packages">
      ${tiers.map(t=>'<button type="button">'+t.name+'</button>').join('')}
    </div>
    <div class="sx-spread">
      <div class="sx-adjust">
        <div class="sx-row"><strong data-name></strong><b data-package></b></div>
        <p data-what></p>
        <div class="sx-band" aria-hidden="true"><span></span></div>
        <div class="sx-key"><span data-fee></span><span data-credit></span></div>
        <label class="sx-row" for="sx-cost">Clothing cost <b data-cost></b></label>
        <input type="range" id="sx-cost" min="0" max="1000" step="5" value="${example.piecesUsd}">
      </div>
      <div class="sx-receipt" aria-live="polite" aria-atomic="true">
        <div class="sx-row">Package <b data-base></b></div>
        <div class="sx-row">Clothing cost <b data-pieces></b></div>
        <div class="sx-row">Credit applied <b data-applied></b></div>
        <div class="sx-row">Example total <b data-total></b></div>
        <p data-result></p>
      </div>
    </div>
    <small>USD example only. Shipping and import duties are separate.</small>
    <a class="sx-go" href="${document.body.classList.contains('ss-bio')?'index.html':''}#lane-styling">Explore the packages ↓</a>`;
  const range = studio.querySelector('input');
  const picks = [...studio.querySelectorAll('button')];
  const put = (key,value)=>studio.querySelector('[data-'+key+']').textContent=value;
  let tier;
  function update() {
    const cost = Number(range.value), credit = Math.min(cost,tier.creditUsd);
    range.setAttribute('aria-valuetext',money(cost)+' USD');
    put('cost',money(cost)); put('pieces',money(cost));
    put('applied',credit?'−'+money(credit):money(0));
    put('total',money(tier.totalUsd+cost-credit));
    put('result',cost>credit ? money(cost-credit)+' above your credit.' : cost===tier.creditUsd ?
      'Your credit covers the clothes exactly.' : money(tier.creditUsd-cost)+' of credit left to use.');
  }
  function select(t) {
    tier=t;
    picks.forEach((b,n)=>b.setAttribute('aria-pressed',tiers[n]===t));
    put('name',t.name); put('what',t.what); put('package',money(t.totalUsd)); put('base',money(t.totalUsd));
    put('fee',money(t.feeUsd)+' styling'); put('credit',money(t.creditUsd)+' credit');
    studio.querySelector('.sx-band span').style.width=(100*t.feeUsd/t.totalUsd)+'%';
    update();
  }
  picks.forEach((b,i)=>b.onclick=()=>select(tiers[i]));
  range.oninput=update;
  select(tiers.find(t=>t.id===example.tier)||tiers[0]);
})();
