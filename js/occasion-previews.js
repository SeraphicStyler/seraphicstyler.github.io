(() => {
  const gift=document.querySelector('[data-gift-preview]');
  const group=document.querySelector('[data-group-preview]');
  const P=window.SS_PRICING;
  if(!P || !gift || !group) return;
  const bio=document.body.classList.contains('ss-bio');
  const usd=P.fmt.usd;
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  const still=()=>media.matches || document.documentElement.classList.contains('rm');
  const once=(node,action)=>{
    const observer=new IntersectionObserver(([entry])=>{
      if(!entry.isIntersecting) return;
      observer.disconnect(); action();
    },{threshold:.45});
    observer.observe(node);
  };
  for(const el of [gift,group]) {
    el.classList.add('op');
    el.setAttribute('data-vc-skip','');
  }
  const tiers=P.data.styling.filter(t=>!t.from && t.creditUsd!=null);
  gift.innerHTML=`
    <div class="op-gift-art">
      <div class="op-envelope" aria-hidden="true">
        <div class="op-flap"></div>
        <div class="op-letter"><span>Seraphic Styler</span><strong></strong><em></em></div>
        <div class="op-front"></div><div class="op-seal">S</div>
      </div>
      <button type="button" class="op-replay">Open envelope</button>
    </div>
    <div class="op-gift-copy">
      <h3>What will they receive?</h3>
      <label>Preview a gift
        <select>${tiers.map(t=>'<option value="'+t.id+'">'+t.name+' · '+usd(t.totalUsd)+' USD</option>').join('')}</select>
      </label>
      <label>Try a short note <input type="text" maxlength="48" autocomplete="off" placeholder="A little something, just for you."></label>
      <small>Preview only. Your note isn’t saved or sent.</small>
      <p class="op-includes" aria-live="polite"></p>
      <p>After purchase, their gift code arrives within 24 hours. They start when ready and share their style preferences. Shipping is separate.</p>
      <a class="op-go" href="${bio?'index.html#gift':'#gift-options'}">View gift options ↓</a>
    </div>`;
  const tier=gift.querySelector('select'), note=gift.querySelector('input'), replay=gift.querySelector('button');
  const options=document.querySelector('.gift-currency');
  if(options) options.id='gift-options';
  const letter=gift.querySelector('.op-letter');
  function openLetter() {
    gift.classList.remove('op-open');
    void gift.offsetWidth;
    gift.classList.add('op-open');
    replay.textContent='Replay opening';
  }
  function message() {
    letter.querySelector('em').textContent=note.value.trim()||note.placeholder;
    if(!gift.classList.contains('op-open')) openLetter();
  }
  function displayTier() {
    const t=tiers[tier.selectedIndex];
    const action=gift.querySelector('.op-go');
    const special=t.id==='signature';
    action.href=(bio?'index.html':'')+(special?'#fold-gift-more':'#gift-options');
    action.textContent=special?'See The Signature ↓':'View gift options ↓';
    letter.querySelector('strong').textContent=t.name;
    gift.querySelector('.op-includes').textContent=t.what+'. '+usd(t.feeUsd)+' for styling and '+usd(t.creditUsd)+' toward clothing.';
  }
  tier.value='capsule'; displayTier();
  gift.querySelector('.op-go').addEventListener('click',()=>{
    if (!bio && tier.value==='signature') document.getElementById('fold-gift-more').open=true;
  });
  letter.querySelector('em').textContent=note.placeholder;
  note.oninput=message;
  tier.onchange=()=>{
    displayTier(); openLetter();
    const dots=document.querySelectorAll('.gcar-dot');
    dots[tier.selectedIndex]?.click();
  };
  const gallery=document.querySelector('.gift-grid-4');
  if(gallery) new MutationObserver(()=>{
    const active=gallery.querySelector('.gcar-active .gift-price');
    const current=tiers.find(t=>t.totalUsd===Number(active?.dataset.usd));
    if(current && current.id!==tier.value) {tier.value=current.id;displayTier();}
  }).observe(gallery,{subtree:true,attributes:true,attributeFilter:['class']});
  replay.onclick=openLetter;
  once(gift.querySelector('.op-gift-art'),openLetter);
  const preference=()=>{replay.hidden=still();if(still())gift.classList.add('op-open');};
  preference();media.addEventListener('change',preference);
  new MutationObserver(preference).observe(document.documentElement,{attributes:true,attributeFilter:['class']});

  if(!window.SS_GROUP_QUOTE) return;
  group.innerHTML=`
    <div class="op-config">
      <h3>Try a group order</h3>
      <svg class="op-box" viewBox="0 0 330 132" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true">
        <defs><path id="op-shirt" d="M-10-23q10 13 20 0l17 9-6 14-7-4v30h-28V-4l-7 4-6-14Z" fill="var(--surface-solid)"/></defs>
        <path d="M112 65l52-21 54 21-54 22Z" fill="var(--surface-solid)"/>
        ${[55,165,275].map((x,i)=>'<g class="op-piece" style="--from:'+(x-165)+'px;--delay:'+i*160+'ms"><use href="#op-shirt" x="165" y="36"/></g>').join('')}
        <path d="M112 65v38l52 24 54-24V65l-54 22z" fill="var(--surface-solid)"/>
        <path d="M164 87v40M112 65L97 52l52 22 15 13 15-13 53-22-14 13" fill="var(--surface-solid)"/>
      </svg>
      <label>Number of pieces <strong></strong><input type="range" min="2" max="28" value="20"></label>
      <label>Price per piece <strong></strong><input type="range" min="20" max="400" step="5" value="60"></label>
      <label class="op-check"><input type="checkbox" checked> Same design in different sizes</label>
      <label class="op-check"><input type="checkbox"> Rush or made to measure</label>
      <p class="op-rule"></p>
    </div>
    <div class="op-bill">
      <div class="op-lines" aria-live="polite"></div>
      <div class="op-pay"><span></span><small>After approval: clothes, base fee and half the service fee.</small></div>
      <div class="op-pay"><span></span><small>After you see the photos: the remaining fee plus exact shipping.</small></div>
      <p class="op-rate"></p>
      ${bio?'<a class="op-go" href="index.html#bulk">See the full group guide →</a>':'<button type="button" class="op-go">Estimate shipping for this order ↓</button>'}
    </div>`;
  const [qty,price,repeat,rush]=group.querySelectorAll('input');
  const [first,second]=group.querySelectorAll('.op-pay span');
  const row=(name,amount)=>'<div><span>'+name+'</span><b>'+usd(amount)+'</b></div>';
  const pack=()=>{
    if(still())return;
    group.classList.remove('op-pack'); void group.offsetWidth; group.classList.add('op-pack');
  };
  function update() {
    const n=Number(qty.value), each=Number(price.value), sum=n*each;
    const q=window.SS_GROUP_QUOTE(sum,n,repeat.checked,rush.checked);
    const fee=q.service.amount/q.fx, base=q.base/q.fx;
    qty.parentElement.querySelector('strong').textContent=n;
    price.parentElement.querySelector('strong').textContent=usd(each);
    price.setAttribute('aria-valuetext',usd(each)+' USD');
    const g=P.data.group, rate=rush.checked?g.rushPct:g.pct;
    const minimum=P.data.sourcing.minFeeVnd/q.fx;
    let rule;
    if(sum<g.fromUsd) rule='Below '+usd(g.fromUsd)+', pricing is per piece. Here that’s about '+usd(fee/n)+' each, not the group rate.';
    else if(fee>sum*rate+.001) rule='Different designs below '+usd(g.minDistinctUnderUsd)+' have a minimum fee of about '+usd(minimum)+' each. That exceeds '+P.fmt.pct(rate)+' here.';
    else rule=P.fmt.pct(rate)+' of '+usd(sum)+(rush.checked?' for rush or custom work.':' for standard group orders.');
    group.querySelector('.op-rule').textContent=rule+(sum>=10000?' A written quote is required first.':'');
    const round=v=>Math.round(v*100)/100;
    const total=round(sum+round(fee)+round(base)), balance=round(fee/2);
    group.querySelector('.op-lines').innerHTML=row(n+' × '+usd(each),sum)+row('Service fee',fee)+row('Base fee',base)+row('Before shipping',total)+row('Average per piece',total/n);
    first.textContent='1. To begin: '+usd(total-balance);
    second.textContent='2. Before dispatch: '+usd(balance)+' + shipping';
    group.querySelector('.op-rate').textContent='USD estimate at '+P.fmt.vnd(q.fx)+' per dollar. Shipping and customs are separate.';
  }
  group.querySelectorAll('input').forEach(el=>{el.oninput=update;el.onchange=pack;});
  update();once(group.querySelector('svg'),pack);
  const full=document.getElementById('group-calculator');
  if(full)group.querySelector('button.op-go').onclick=()=>{
    full.open=true;
    document.getElementById('beValue').value=qty.value*price.value;
    document.getElementById('bePieces').value=qty.value;
    document.getElementById('beRepeats').checked=repeat.checked;
    document.getElementById('beMtm').checked=rush.checked;
    document.getElementById('beResale').checked=false;
    const dest=document.getElementById('beRegion');
    dest.dispatchEvent(new Event('change',{bubbles:true}));
    dest.focus({preventScroll:true});
    full.scrollIntoView({block:'start',behavior:still()?'instant':'smooth'});
  };
})();
