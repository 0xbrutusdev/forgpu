import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parseHTML} from 'linkedom';
// DOM-level behavior tests; these do not claim browser rendering verification.
test('catalog filter, navigation dropdown and search',async()=>{
  const{document,window}=parseHTML(await readFile('dist/catalog/index.html','utf8'));
  Object.assign(globalThis,{document,window,location:{pathname:'/catalog',search:'',origin:'http://localhost'},CSS:{escape:s=>s.replace(/([^\w-])/g,'\\$1')},localStorage:{getItem:()=>null,setItem:()=>{}}});
  for(const d of document.querySelectorAll('dialog')){d.showModal=function(){this.setAttribute('open','');};d.close=function(){this.removeAttribute('open');};}
  window.Event=window.Event||Event;
  await import('../src/app.js?catalog-test');
  const video=[...document.querySelectorAll('main [role="radio"]')].find(x=>x.textContent==='Video');video.click();
  assert.equal([...document.querySelectorAll('main li')].filter(x=>!x.hidden).length,4);
  const modelMenu=document.querySelector('nav button[aria-controls]');modelMenu.click();
  assert.equal(modelMenu.getAttribute('aria-expanded'),'true');assert.equal(document.getElementById(modelMenu.getAttribute('aria-controls')).hidden,false);
  document.querySelector('button[aria-label="Search"]').click();
  assert.ok(document.querySelector('dialog[aria-label^="Search"]').hasAttribute('open'));
  const search=document.querySelector('dialog[aria-label^="Search"] input');search.value='TRELLIS';search.dispatchEvent(new window.Event('input',{bubbles:true}));
  assert.equal(document.querySelectorAll('#search-results a').length,1);assert.match(document.querySelector('#search-results a').getAttribute('href'),/^\/3d/);
});
