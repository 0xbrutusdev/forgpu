/** The renderer is lazy-loaded only where the hero is visible. */
export function initHero(root=document.querySelector('[data-gpu-hero]'),loadRenderer=()=>import('/vendor/gpu-realistic.js')) {
  if(!root)return()=>{};
  const host=root.querySelector('[data-gpu-canvas]');
  let disposed=false,cleanup=null,generation=0,started=false;
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  const fallback=()=>{root.dataset.renderer='fallback';host.replaceChildren();};
  async function mount(){
    const current=++generation;
    cleanup?.();cleanup=null;
    if(disposed)return;
    root.dataset.renderer='loading';
    try{
      const {mountGpuArt}=await loadRenderer();
      if(disposed||current!==generation)return;
      cleanup=mountGpuArt(host,{reducedMotion:motion.matches});
      root.dataset.renderer='webgl';
      host.querySelector('canvas')?.setAttribute('aria-hidden','true');
    }catch(error){if(!disposed&&current===generation){fallback();console.warn('GPU hero: using the static illustration.',error);}}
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
