import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,stat} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {parseHTML} from 'linkedom';
import {config} from '../src/config.js';
const routes=['','catalog','playground','3d','outputs','marketplace','instances','serverless','ssh-keys','overview','billing','api','settings','blog','docs','roadmap','changelog','analytics','receipts'];
test('all generated routes use local modules and contain no upstream runtime or legacy chain',async()=>{
  for(const route of routes){const text=await readFile(`dist/${route?route+'/':''}index.html`,'utf8');const{document:d}=parseHTML(text);
    assert.ok(d.querySelector('main'),route);assert.ok(d.querySelector('script[src^="/app/app.js?v="]'),route);
    assert.doesNotMatch(text,/texel/i,`${route}: legacy brand in generated content`);
    assert.doesNotMatch(text,/Robinhood|4663|0x1237|self\.__next|<script[^>]+src="\/_next/i,route);
    for(const address of text.match(/0x[a-f\d]{40}/gi)||[])assert.equal(address,config.forgeToken,`${route}: unexpected contract address`);
    assert.equal(d.querySelectorAll('[id^="S:"],template[id^="B:"]').length,0,route);
    for(const node of d.querySelectorAll('[src],link[rel="stylesheet"],a[href]')){
      const url=node.getAttribute('src')||node.getAttribute('href');if(!url?.startsWith('/')||url.startsWith('//'))continue;
      const path=new URL(url,'https://fork.test').pathname;const target=resolve('dist','.'+path);
      await assert.doesNotReject(stat(target),`${route}: missing local resource ${path}`);
    }
  }
});
test('fonts referenced by the original CSS are available locally',async()=>{
  const path='dist/_next/static/chunks/1pw-ym8bfqsyr.css';const css=await readFile(path,'utf8');
  for(const match of css.matchAll(/url\(["']?([^\)"']+)["']?\)/g))if(!match[1].startsWith('data:'))await assert.doesNotReject(stat(resolve(dirname(path),match[1])));
});
test('catalog and playground are fully materialized instead of loading placeholders',async()=>{
  const{document:catalog}=parseHTML(await readFile('dist/catalog/index.html','utf8'));
  assert.equal(catalog.querySelectorAll('main li h2').length,14);
  const{document:play}=parseHTML(await readFile('dist/playground/index.html','utf8'));
  assert.ok(play.querySelector('main textarea'));assert.equal(play.querySelectorAll('input[name="model"]').length,7);
});
test('payment configuration is disabled without contracts',async()=>{
  const{config}=await import('../src/config.js');assert.equal(config.paymentsEnabled,false);assert.equal(config.creditsContract,null);assert.equal(config.apiBase,null);assert.equal(config.network,'eip155:56');
});
