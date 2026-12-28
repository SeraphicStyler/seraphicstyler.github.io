// Enhance generated homepage pricing only. The generated tables remain the no-JS fallback.
(() => {
  const root = document.querySelector('#prices[data-price-modules]');
  const pricing = window.SS_PRICING;
  if (!root || !pricing) return;
  const {data:d,fmt:{usd,pct},itemFeeVnd} = pricing;
  const s = d.sourcing, fx = d.fx.vndPerUsd, g = d.group, ex = g.example;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const still = () => reduced.matches || document.documentElement.classList.contains('rm');
  const range = (title,min,max,step,value) =>
    `<label><span>${title} <strong></strong></span><input type="range" min="${min}" max="${max}" step="${step}" value="${value}"></label>`;
  const check = label => `<label class="pw-check"><input type="checkbox"> ${label}</label>`;
  const plans = {
    buy: {
      title:'One dress, step by step',
      controls:range('Shop price',10,600,5,s.example.itemVnd/fx),
      note:'One ready-made piece, one shop, paid by bank transfer. Shipping is quoted separately.',
      calc(price) {
        const fee = itemFeeVnd(price*fx)/fx, order = s.orderFeeVnd/fx;
        const base = price+fee+order;
        const rule = fee===s.minFeeVnd/fx ? 'Minimum fee for one piece' :
          pct(price*fx>s.highFromVnd?s.highRate:s.rate)+' of the shop price';
        return [['Dress',price,'The shop’s price, without markup'],
          ['Sourcing',fee,rule],['Order fee',order,'Packing and coordination, once per order'],
          ['Transfer',Math.round(base*fx*s.transferPct)/fx,pct(s.transferPct)+' of '+usd(base)+' (dress + sourcing + order fee)']];
      }
    },
    trace: {
      title:'From screenshot to purchase',
      controls:check('Buy the dress after the search'),
      note:'The search fee is paid upfront, even if you decide not to buy. This example uses a standard size.',
      calc(buy) {
        const rows = [['The Trace',d.trace.usd,'Find the item and check details with the shop']];
        if (buy) {
          const list = plans.buy.calc(s.example.itemVnd/fx);
          rows.push(list[0],['Purchase fees',list.slice(1).reduce((sum,r)=>sum+r[1],0),'Sourcing, packing and transfer']);
        }
        return rows;
      }
    },
    styling: {
      title:d.styling.find(t=>t.id===d.stylingExample.tier).name+' in practice',
      controls:range('Clothing cost',0,800,5,d.stylingExample.piecesUsd),
      note:'The package already includes clothing credit. You approve any extra spending first.',
      calc(cost) {
        const tier=pricing.tier(d.stylingExample.tier);
        return [['Styling',tier.feeUsd,'Personal selection and a lookbook'],
          ['Clothing credit',tier.creditUsd,'Included in the '+usd(tier.totalUsd)+' package'],
          ['Above credit',Math.max(0,cost-tier.creditUsd),cost>tier.creditUsd ?
            usd(cost)+' of clothes less '+usd(tier.creditUsd)+' credit' : 'The clothing credit covers this amount']];
      }
    },
    group: {
      title:'Matching bridesmaid dresses',
      controls:range('Number of dresses',Math.ceil(g.fromUsd/ex.eachUsd),24,1,ex.pieces)+check('Rush or made to measure'),
      note:'One design, shipped together. Orders below '+usd(g.fromUsd)+' use individual sourcing fees.',
      calc(count,rush) {
        const subtotal=count*ex.eachUsd, rate=rush?g.rushPct:g.pct;
        const q=window.SS_GROUP_QUOTE(subtotal,count,true,rush);
        return [['Dresses',subtotal,count+' × '+usd(ex.eachUsd)+' each'],
          ['Group fee',q.service.amount/q.fx,pct(rate)+' of '+usd(subtotal)],
          ['Base fee',q.base/q.fx,'Packing and coordination, once per order']];
      }
    }
  };
  root.setAttribute('data-rh-skip','');
  root.querySelector('.section-head .lead').textContent='Choose a service, then try the example. Each line shows what you pay for.';
  for (const [key,plan] of Object.entries(plans)) {
    const panel = document.getElementById('pm-'+key);
    const heading=panel.querySelector('.pm-panel-h'), cta=panel.querySelector('.pr-cta');
    const details=document.createElement('details');
    details.className='pw-rules';
    details.innerHTML='<summary>Full pricing details: '+heading.textContent+'</summary>';
    const box=document.createElement('div');
    box.className='pw';
    box.setAttribute('data-vc-skip','');
    box.innerHTML=`<div class="pw-demo">
        <div class="pw-top"><span>Example · USD</span><button type="button">Play</button></div>
        <h4>${plan.title}</h4>
        <div class="pw-inputs">${plan.controls}</div>
        <p>${plan.note}</p>
      </div>
      <div class="pw-slip">
        <div class="pw-lines"></div>
        <div class="pw-end"><span></span><strong></strong></div>
        <div class="pw-converted"></div>
        <div class="pw-progress" aria-hidden="true"></div>
        <span class="sr-only" role="status"></span>
      </div>`;
    const inputs=[...box.querySelectorAll('input')];
    const play=box.querySelector('button'), lines=box.querySelector('.pw-lines');
    const end=box.querySelector('.pw-end'), bar=box.querySelector('.pw-progress');
    let rows, total, timer, step=-1, seen=false, running=false;
    function converted() {
      const vc=window.SS_VC;
      box.querySelector('.pw-converted').textContent = vc && vc.currency()!=='USD' ?
        'About '+vc.money(total)+' in '+vc.currency() : '';
    }
    function display() {
      const done=step<0 || step>=rows.length-1;
      let subtotal=0;
      [...lines.children].forEach((row,i)=>{
        row.classList.toggle('pw-active',i===step);
        if (done || i<=step) subtotal+=rows[i][1];
      });
      end.firstElementChild.textContent=key==='trace' && rows.length===1?'Search only':'Before shipping';
      end.lastElementChild.textContent=usd(total);
      bar.style.width=(done?100:(step+1)*100/rows.length)+'%';
      box.querySelector('.pw-top span').textContent=step<0?'Example · USD':'Step '+(step+1)+' of '+rows.length+' · '+usd(subtotal)+' so far';
      play.textContent=running?'Pause':step>=0?'Resume':'Replay';
      play.hidden=still() || rows.length<2;
    }
    function pause() {
      clearTimeout(timer); running=false; display();
    }
    function advance() {
      running=true;
      display();
      timer=setTimeout(()=>{
        if (++step>=rows.length) { step=-1; pause(); }
        else advance();
      },1650);
    }
    function update() {
      clearTimeout(timer); running=false; step=-1;
      const values=inputs.map(input=>{
        if (input.type==='checkbox') return input.checked;
        const value=Number(input.value), label=key==='group'?String(value):usd(value);
        input.closest('label').querySelector('strong').textContent=label;
        input.setAttribute('aria-valuetext',label);
        return value;
      });
      rows=plan.calc(...values);
      total=rows.reduce((sum,row)=>sum+row[1],0);
      lines.innerHTML=rows.map(([label,amount,why],i)=>
        `<div class="pw-line"><span>${label}</span><b>${i?'+ ':''}${usd(amount)}</b><small>${why}</small></div>`).join('');
      converted(); display();
      box.querySelector('[role=status]').textContent=end.firstElementChild.textContent+': '+usd(total);
    }
    if (key==='trace') inputs[0].checked=true;
    update();
    for (const child of [...panel.children]) {
      if(child===heading || child===cta) continue;
      if(child.matches('.pr-ex')) child.remove();
      else details.append(child);
    }
    panel.insertBefore(box,cta);
    panel.append(details);
    if (key==='buy') {
      const a=cta.querySelector('a');
      if (['127.0.0.1','localhost'].includes(location.hostname)) a.href='estimate.html';
    }
    play.onclick=()=>{
      seen=true;
      if (running) return pause();
      if (step<0) step=0;
      advance();
    };
    inputs.forEach(input=>input.oninput=()=>{seen=true;update();});
    new IntersectionObserver(([entry])=>{
      if (!entry.isIntersecting) { step=-1; pause(); return; }
      if (seen || still() || rows.length<2) return;
      seen=true; step=0; advance();
    },{threshold:.45}).observe(lines);
    function preference() { if (still()) { step=-1; pause(); } else display(); }
    reduced.addEventListener('change',preference);
    new MutationObserver(preference).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
    new MutationObserver(converted).observe(document.documentElement,{attributes:true,attributeFilter:['data-vc-cur']});
  }
})();
