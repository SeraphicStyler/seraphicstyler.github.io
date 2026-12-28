(() => {
  const lab = document.querySelector('.bio-lab');
  if (!lab) return;
  const buttons = [...lab.querySelectorAll('[data-view]')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const still = () => reduced.matches || document.documentElement.classList.contains('rm');
  const panels = buttons.map(b => document.getElementById(b.dataset.view));
  const viewFor = hash => hash.startsWith('#pm-') ? 'prices' : hash.slice(1);
  function select(id,scroll=false) {
    const panel = panels.find(p=>p.id===id);
    if (!panel) return;
    const changed = panel.hidden;
    panels.forEach((p,i)=>{
      p.hidden = p!==panel;
      buttons[i].setAttribute('aria-pressed',String(p===panel));
      buttons[i].setAttribute('aria-controls',p.id);
    });
    if (changed && !still()) panel.animate([{opacity:.3,transform:'translateY(9px)'},{opacity:1,transform:'none'}],
      {duration:420,easing:'cubic-bezier(.2,.75,.25,1)'});
    if (scroll) lab.scrollIntoView({block:'start',behavior:still()?'instant':'smooth'});
  }
  buttons.forEach(b=>b.onclick=()=>{
    select(b.dataset.view);
    history.replaceState(null,'','#'+b.dataset.view);
  });
  lab.hidden=false;
  document.querySelector('.lab-jump').hidden=false;
  const initial=viewFor(location.hash);
  const known=panels.some(p=>p.id===initial);
  select(known?initial:'start');
  if (known) window.addEventListener('load',()=>requestAnimationFrame(()=>lab.scrollIntoView({behavior:'instant'})),{once:true});
  window.addEventListener('hashchange',()=>select(viewFor(location.hash),true));
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href^="#"]');
    if (!a || !panels.some(p=>p.id===a.hash.slice(1))) return;
    select(a.hash.slice(1));
    if (a.closest('dialog')) return;
    e.preventDefault();
    history.replaceState(null,'',a.hash);
    select(a.hash.slice(1),true);
    buttons.find(b=>b.dataset.view===a.hash.slice(1)).focus({preventScroll:true});
  },true);
})();
