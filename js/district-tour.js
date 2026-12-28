// Preview uses the directory's district projection and #zone filter keys.
(() => {
  const root=document.querySelector('#directory');
  const houses=window.SS_DIRECTORY;
  if (!root || !houses?.length) return;
  const ZONES=[
   {k:"gv",x:120,y:58,n:"Gò Vấp"},
   {k:"tb",x:214,y:86,n:"Tân Bình"},
   {k:"tp",x:118,y:150,n:"Tân Phú"},
   {k:"pn",x:262,y:172,n:"Phú Nhuận"},
   {k:"bt",x:430,y:112,n:"Bình Thạnh"},
   {k:"d3",x:332,y:258,n:"District 3"},
   {k:"d1",x:452,y:262,n:"District 1"},
   {k:"td",x:634,y:168,n:"Thảo Điền"},
   {k:"q5",x:256,y:384,n:"Q5 · Chợ Lớn"}
  ];
  function zoneOf(b){
   if(b.city!=="SGN")return null;
   const a=b.area||"";
   if(/Thảo Điền|Thủ Đức/.test(a))return "td";
   if(/Phú Nhuận/.test(a))return "pn";
   if(/Tân Phú/.test(a))return "tp";
   if(/Tân Bình/.test(a))return "tb";
   if(/Gò Vấp/.test(a))return "gv";
   if(/Bình Thạnh/.test(a))return "bt";
   if(/Q5|Chợ Lớn|Chợ Quán/.test(a))return "q5";
   if(/D1|Đồng Khởi|Bến Thành|Bến Nghé|Tân Định|Đa Kao|Sài Gòn ward|Ký Con/.test(a))return "d1";
   if(/D3|Bàn Cờ|Nhiêu Lộc|Võ Thị Sáu/.test(a))return "d3";
   return "other";
  }
  const map=root.querySelector('.dir-map'), copy=root.querySelector('.dir-copy');
  const zones=ZONES.map(z=>({...z,items:houses.filter(h=>zoneOf(h)===z.k)}))
    .sort((a,b)=>b.items.length-a.items.length);
  const city=houses.filter(h=>h.city==='SGN').length;
  const mapped=zones.reduce((n,z)=>n+z.items.length,0);
  root.querySelectorAll('.dir-stats b').forEach((n,i)=>n.textContent=[houses.length,city,zones.length][i]);
  const lead=root.querySelector('.lead');
  if(lead) lead.textContent=lead.textContent.replace(/^\d+/,houses.length);
  copy.querySelector('.btn').textContent='Explore all '+houses.length+' houses';
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const still=()=>motion.matches || document.documentElement.classList.contains('rm');
  const river='M556,8 C534,120 496,196 520,272 C542,344 582,404 604,466';
  map.innerHTML=`
    <div class="dt-head"><span>Explore by district</span><button type="button">Play tour</button></div>
    <svg viewBox="30 0 686 465" role="group" aria-label="Sài Gòn fashion districts">
      <path d="${river}" class="dt-river" fill="none" stroke-width="27" stroke-linecap="round"/>
      <text class="dt-river-name" x="610" y="322" transform="rotate(72 610 322)">Sài Gòn River</text>
      ${zones.map(({n,items,x,y,k})=>{
        const count=items.length, r=46*Math.sqrt(count/zones[0].items.length);
        return `<g class="dt-pin" role="button" tabindex="0" data-zone="${k}" aria-label="${n}, ${count} houses" transform="translate(${x} ${y})">
          <circle r="${Math.max(r+12,38)}" fill="transparent"/>
          <circle class="dt-halo" r="${r+8}"/>
          <circle class="dt-dot" r="${r}"/>
          ${r>=17?'<text class="dt-count" y="6">'+count+'</text>':''}
          <text class="dt-name" y="${r+26}">${n}</text>
        </g>`;
      }).join('')}
    </svg>
    <div class="dt-picker"><button type="button" aria-label="Previous district">←</button>
      <select aria-label="Choose a district">${zones.map(z=>'<option value="'+z.k+'">'+z.n+' ('+z.items.length+')</option>').join('')}</select>
      <button type="button" aria-label="Next district">→</button></div>
    <p class="dt-caption">Larger circles mean more houses. ${mapped} listings are mapped here. Another ${city-mapped} in Sài Gòn have no district on this map.</p>`;
  const info=document.createElement('div');
  info.className='dt-info';
  info.innerHTML='<div class="dt-position"></div><h3></h3><p></p><a></a>';
  copy.prepend(info);
  const pins=[...map.querySelectorAll('.dt-pin')], pick=map.querySelector('select');
  const [play,back,next]=map.querySelectorAll('button');
  let index=0,timer,playing=false,started=false,visible=false,finished=false;
  function show(i,animate=true) {
    index=(i+zones.length)%zones.length;
    const z=zones[index];
    pick.value=z.k;
    pins.forEach((p,j)=>p.setAttribute('aria-pressed',String(j===index)));
    info.querySelector('.dt-position').textContent='District '+(index+1)+' of '+zones.length+' · '+z.items.length+' houses';
    info.querySelector('h3').textContent=z.n;
    info.querySelector('p').textContent=z.items.filter(h=>h.st!=='online').slice(0,3).map(h=>h.n).join(' · ');
    const link=info.querySelector('a');
    link.href='fashion-directory#zone='+z.k;
    link.textContent='Browse '+z.n+' →';
    if (!animate || still()) return;
    info.animate([{opacity:.5,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:420,easing:'ease-out'});
    pins[index].querySelector('.dt-halo').animate([{transform:'scale(.6)'},{transform:'scale(1.22)',offset:.62},{transform:'scale(1)'}],{duration:680,easing:'ease-out'});
  }
  function schedule() {
    clearTimeout(timer);
    play.hidden=still();
    play.textContent=playing?'Pause':finished?'Replay':'Play tour';
    if (!playing || !visible || document.hidden || still()) return;
    timer=setTimeout(()=>{
      if (index===zones.length-1) { playing=false; finished=true; }
      else show(index+1);
      schedule();
    },3800);
  }
  function choose(i) {
    started=true; playing=finished=false; schedule(); show(i);
  }
  pins.forEach((pin,i)=>{
    pin.addEventListener('click',()=>choose(i));
    pin.addEventListener('keydown',e=>{
      if (e.key==='Enter'||e.key===' ') { e.preventDefault(); choose(i); }
    });
  });
  pick.onchange=()=>choose(pick.selectedIndex);
  back.onclick=()=>choose(index-1);
  next.onclick=()=>choose(index+1);
  play.onclick=()=>{
    if(finished) { finished=false; show(0); }
    started=true; playing=!playing; schedule();
  };
  // Keep a district still while someone reads, focuses or follows its link.
  function hold() { if (playing) { playing=false; schedule(); } }
  info.addEventListener('pointerenter',hold);
  info.addEventListener('focusin',hold);
  info.addEventListener('pointerdown',hold);
  pick.addEventListener('focus',hold);
  function preference(){ if(still()) playing=false; schedule(); }
  motion.addEventListener('change',preference);
  new MutationObserver(preference).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  document.addEventListener('visibilitychange',schedule);
  show(0,false); schedule();
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    if (visible && !started && !still()) {
      started=playing=true;
      const path=map.querySelector('.dt-river'),length=path.getTotalLength();
      path.animate([{strokeDasharray:length+' '+length,strokeDashoffset:length},{strokeDasharray:length+' '+length,strokeDashoffset:0}],{duration:1450,easing:'ease-in-out'});
      pins.forEach((pin,i)=>pin.querySelector('.dt-dot').animate([{transform:'scale(.15)',opacity:0},{transform:'scale(1)',opacity:1}],{duration:560,delay:65*i,fill:'backwards',easing:'ease-out'}));
      show(0);
    }
    schedule();
  },{threshold:.35}).observe(map);
})();
