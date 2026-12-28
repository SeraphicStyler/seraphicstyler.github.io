(() => {
  const tour = document.querySelector('.et-tour');
  if (!tour) return;
  const steps = [...tour.querySelectorAll('li button')];
  const scenes = [...tour.querySelectorAll('.et-paper > div')];
  const toggle = tour.querySelector('.et-top button');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = () => motion.matches || document.documentElement.classList.contains('rm');
  let index = 0, timer, inView = false, playing = !reduced(), finished = false;
  let animations = [];
  function show(i) {
    index = i;
    animations.forEach(a => a.cancel());
    animations = [];
    steps.forEach((step,n) => {
      if (i === n) step.setAttribute('aria-current','step');
      else step.removeAttribute('aria-current');
      scenes[n].classList.toggle('et-focus',i === n);
    });
    if (!playing || reduced()) return;
    const targets = i === 2 ? scenes[i].children : [scenes[i].querySelector('strong')];
    [...targets].forEach((node,n) => {
      const frames = i === 0 ? [{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0)'}] :
        [{opacity:0,transform:'translateY(-7px)'},{opacity:1,transform:'none'}];
      animations.push(node.animate(frames,{duration:i === 0 ? 1200 : 580,delay:n*240,
        easing:i === 0 ? 'steps(8,end)' : 'ease-out',fill:'backwards'}));
    });
  }
  function run() {
    clearTimeout(timer);
    toggle.hidden = reduced();
    toggle.textContent = finished ? 'Replay' : playing ? 'Pause' : 'Play';
    if (!inView || !playing || reduced()) return;
    show(index);
    timer = setTimeout(() => {
      if (index < 2) index++;
      else { finished = true; playing = false; }
      run();
    },4200);
  }
  steps.forEach((step,i) => step.addEventListener('click',() => {
    playing = finished = false; show(i); run();
  }));
  toggle.addEventListener('click',() => {
    if (finished) index = 0;
    finished = false;
    playing = !playing;
    if (!playing) animations.forEach(a => a.finish());
    run();
  });
  function preferences() {
    if (reduced()) { playing = false; animations.forEach(a => a.cancel()); }
    run();
  }
  motion.addEventListener('change',preferences);
  new MutationObserver(() => {
    if (reduced() !== toggle.hidden) preferences();
  }).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting; run();
  },{threshold:0.3}).observe(tour.querySelector('.et-scene'));
})();
