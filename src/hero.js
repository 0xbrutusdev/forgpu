/** The renderer is lazy-loaded only where the hero is visible. */
export function initHero(root=document.querySelector('[data-gpu-hero]'),loadRenderer=()=>import('/vendor/gpu-realistic.js')) {
  if(!root)return()=>{};
  const host=root.querySelector('[data-gpu-canvas]');
  let disposed=false,cleanup=null,generation=0,started=false;
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  const unavailable=()=>{root.dataset.renderer='unavailable';root.setAttribute('aria-busy','false');host.replaceChildren();};
  async function mount(){
    const current=++generation;
    cleanup?.();cleanup=null;
    if(disposed)return;
    root.dataset.renderer='loading';
    root.setAttribute('aria-busy','true');
    try{
      const {mountGpuArt}=await loadRenderer();
      if(disposed||current!==generation)return;
      cleanup=mountGpuArt(host,{reducedMotion:motion.matches});
      root.dataset.renderer='webgl';
      root.setAttribute('aria-busy','false');
      host.querySelector('canvas')?.setAttribute('aria-hidden','true');
    }catch(error){if(!disposed&&current===generation){unavailable();console.warn('GPU hero: WebGL rendering is unavailable.',error);}}
  }
  const onMotion=()=>{if(started)void mount();};
  motion.addEventListener('change',onMotion);
  // Avoid occupying the GPU until the illustration approaches the viewport.
  const observer=new IntersectionObserver(entries=>{
    if(entries.some(e=>e.isIntersecting)){started=true;observer.disconnect();void mount();}
  },{rootMargin:'100px'});
  observer.observe(root);
  return()=>{disposed=true;observer.disconnect();motion.removeEventListener('change',onMotion);cleanup?.();};
}
