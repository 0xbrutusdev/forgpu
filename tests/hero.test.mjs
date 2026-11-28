import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parseHTML} from 'linkedom';
import {initHero} from '../src/hero.js';

function harness(){
  const {document}=parseHTML('<div data-gpu-hero><div data-gpu-canvas></div></div>');
  let notify,mediaListener;const media={matches:false,addEventListener:(_,fn)=>mediaListener=fn,removeEventListener:()=>mediaListener=null};
  globalThis.window={matchMedia:()=>media};
  globalThis.IntersectionObserver=class{constructor(fn){notify=fn;}observe(){}disconnect(){}};
  return{root:document.querySelector('[data-gpu-hero]'),media,visible:()=>notify([{isIntersecting:true}]),motion:()=>mediaListener?.()};
}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
test('GPU renderer loads on visibility, applies reduced motion and releases resources',async()=>{
  const h=harness();let loaded=0,disposed=0,options;
  const stop=initHero(h.root,async()=>{loaded++;return{mountGpuArt(host,args){options=args;return()=>disposed++;}};});
  assert.equal(loaded,0);h.media.matches=true;h.visible();await tick();
  assert.equal(h.root.dataset.renderer,'webgl');assert.equal(options.reducedMotion,true);
  h.media.matches=false;h.motion();await tick();assert.equal(disposed,1);assert.equal(options.reducedMotion,false);
  stop();assert.equal(disposed,2);
});
test('unavailable WebGL does not reveal an alternate illustration',async()=>{
  const h=harness(),warnings=[];const old=console.warn;console.warn=(...args)=>warnings.push(args);
  try{const stop=initHero(h.root,async()=>({mountGpuArt(){throw new Error('WebGL unavailable');}}));h.visible();await tick();assert.equal(h.root.dataset.renderer,'unavailable');assert.equal(h.root.querySelector('[data-gpu-canvas]').childElementCount,0);assert.equal(warnings.length,1);stop();}finally{console.warn=old;}
});
test('leaving before the lazy renderer resolves prevents mounting',async()=>{
  const h=harness();let resolve,mounted=false;const stop=initHero(h.root,()=>new Promise(r=>resolve=r));h.visible();stop();resolve({mountGpuArt(){mounted=true;}});await tick();assert.equal(mounted,false);
});
test('generated hero remains visible at mobile breakpoints with all local renderer dependencies',async()=>{
  const{document}=parseHTML(await readFile('dist/index.html','utf8'));
  const hero=document.querySelector('[data-gpu-hero]');assert.ok(hero);assert.ok(hero.querySelector('[data-gpu-canvas]'));assert.equal(hero.dataset.renderer,'loading');assert.equal(hero.querySelector('svg,img'),null,'Initial HTML must not display the old GPU artwork.');
  assert.doesNotMatch(hero.className,/hidden|bsc-hero-mark/);
  const css=await readFile('src/fork.css','utf8');assert.match(css,/@media\(max-width:639px\)/);assert.match(css,/font-size:1rem/);assert.match(css,/max-height:calc\(100dvh - 2rem\)/);assert.match(css,/prefers-reduced-motion:reduce/);
  const{mountGpuArt}=await import('../public/vendor/gpu-art.js');assert.equal(typeof mountGpuArt,'function');
  const source=await readFile('public/vendor/gpu-art.js','utf8');assert.ok(!/globalThis\.TURBOPACK|https:\/\/texel\.run\/_next/.test(source),'Renderer must be isolated from the upstream runtime and hosted chunks.');
});
