/* Presentation only; all fee and currency arithmetic remains in estimator.js. */
(() => {
 const root=document.documentElement;
 if(!document.querySelector('#lineItems .item-price'))return;
 root.classList.add('est-ready');
 let itemId=0;
 const labelItems=()=>document.querySelectorAll('#lineItems input:not([id])').forEach(input=>{
   input.id='estimate-field-'+(++itemId);
   const label=document.createElement('label');label.htmlFor=input.id;
   label.textContent=input.classList.contains('item-price')?'Store price':'Product link';
   input.before(label);
 });
 labelItems();new MutationObserver(labelItems).observe(document.getElementById('lineItems'),{childList:true});
 const wrapAmounts=()=>{document.querySelectorAll('.result-row .v').forEach(v=>{
   const T=window.SS_T||((k,e)=>e),id=v.id,text=v.textContent;
   if(id==='rShip'){const note=text===T('est.ship.later','Added with your pieces')||text===T('est.customquote','Custom quote');v.classList.toggle('est-note',note);if(note)return;}
   if(v.querySelector('.est-amount,.est-amount-note'))return;
   const suffix={rCard:T('est.card.plusship',' (+ card fee on shipping at invoice)'),rTotal:T('est.plusship',' + shipping'),rUsd:T('est.customhaul',' + shipping (custom quote, 10kg+)')}[id];
   let body=text,note=null;
   if(suffix&&text.endsWith(suffix)){body=text.slice(0,-suffix.length);note=suffix;}
   const bounds=[];let m;const to=T('est.to','to').replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),re=new RegExp(' (?:[–·+]|'+to+') ','g');
   while((m=re.exec(body)))bounds.push(m.index);
   if(!bounds.length&&!note)return;
   const chunks=[];let prev=0;
   for(const i of bounds){chunks.push(body.slice(prev,i));prev=i+1;}
   chunks.push(body.slice(prev));
   v.textContent='';
   let usd=false;
   chunks.forEach((chunk,idx)=>{
     if(idx)v.appendChild(document.createTextNode(' '));
     const span=document.createElement('span');span.className='est-amount';span.textContent=chunk;
     if(id==='rUsd'&&(usd=usd||chunk.startsWith('·')))span.classList.add('est-amount-usd'); // dollars follow, quietly
     v.appendChild(span);
   });
   if(note){v.appendChild(document.createElement('wbr'));const span=document.createElement('span');span.className='est-amount-note';span.textContent=note;v.appendChild(span);}
 });};
 const receipt=document.querySelector('.est-receipt');
 wrapAmounts();if(receipt)new MutationObserver(wrapAmounts).observe(receipt,{childList:true,subtree:true,characterData:true});
 const localize=()=>{
   const c=window.SS_ESTIMATE_COPY?.[document.documentElement.lang]||window.SS_ESTIMATE_COPY?.en;
   if(!c)return;
   document.title=window.SS_T('est.h2','Get your price')+' — Seraphic Styler';
   document.querySelector('#estLangSelect').setAttribute('aria-label',window.SS_T('a11y.language','Language'));
   document.querySelector('#estQuiz').setAttribute('aria-label',window.SS_T('est.h2','Get your price'));
   document.querySelectorAll('#lineItems input').forEach(input=>{
     const isPrice=input.classList.contains('item-price');
     const text=isPrice?c.price:c.link+' ('+c.optional.toLocaleLowerCase()+')';
     const fieldLabel=document.querySelector('label[for="'+input.id+'"]');if(fieldLabel)fieldLabel.textContent=text;
     input.setAttribute('aria-label',text);input.placeholder=isPrice?'850,000':(input.closest('.line-item')?.dataset.brand?'https:// · '+input.closest('.line-item').dataset.brand:'https://');
   });
   document.querySelectorAll('.remove-item').forEach(button=>button.setAttribute('aria-label',c.remove));
   document.querySelector('#estCurrency').setAttribute('aria-label',window.SS_T('est.usd','Currency'));
 };
 document.addEventListener('ss:lang',localize);
 new MutationObserver(localize).observe(document.getElementById('lineItems'),{childList:true});localize();
 /* Sticky on wide screens, but never taller than the screen: a long estimate scrolls
    with the page until its end (the Send button) is in view, then holds there. */
 const sticky=document.querySelector('.est-page .est-receipt');
 if(sticky&&'ResizeObserver' in window){const fit=()=>sticky.style.setProperty('--est-top',Math.min(16,innerHeight-sticky.offsetHeight-16)+'px');new ResizeObserver(fit).observe(sticky);addEventListener('resize',fit,{passive:true});fit();}
 if(root.classList.contains('est-embedded')&&parent!==window){
   const content=document.querySelector('.est-page');
   let lastHeight=0;
   // Measure intrinsic content, never the iframe viewport (body min-height:100vh).
   const resize=()=>{const height=Math.ceil(content.getBoundingClientRect().height);if(height>0&&height!==lastHeight){lastHeight=height;parent.postMessage({type:'ss-estimate-height',height},location.origin);}};
   new ResizeObserver(resize).observe(content);
   const sync=()=>{
     if(parent.SS_THEME&&window.SS_THEME&&parent.SS_THEME.mode!==window.SS_THEME.mode)window.SS_THEME.set(parent.SS_THEME.mode,{persist:false,animate:false});
     for(const name of ['hc','rm','ts-lg','ts-xl'])root.classList.toggle(name,parent.document.documentElement.classList.contains(name));
   };
   new MutationObserver(sync).observe(parent.document.documentElement,{attributes:true,attributeFilter:['class']});sync();
   const lang=()=>{const code=parent.document.documentElement.lang;if(window.SS_setLang&&code)window.SS_setLang(code,false);};
   parent.document.addEventListener('ss:lang',lang);lang();resize();
 }
})();
