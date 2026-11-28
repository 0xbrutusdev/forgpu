import { readFile,writeFile,readdir,mkdir,cp } from 'node:fs/promises';
import { parseHTML } from 'linkedom';
import { pages } from '../src/pages.js';
import { heroMarkup } from '../src/hero-markup.js';
await mkdir('dist',{recursive:true});
await cp('public','dist',{recursive:true});
await cp('src','dist/app',{recursive:true});
for (const file of (await readdir('reference')).filter(f=>f.endsWith('.html'))) {
  let html=await readFile('reference/'+file,'utf8');
  const {document:d}=parseHTML(html);
  // Materialize server-streamed content without executing the upstream runtime.
  for (const stream of d.querySelectorAll('[id^="S:"]')) {
    const placeholder=d.getElementById('B:'+stream.id.slice(2));
    if (placeholder) {
      let node=placeholder.nextSibling;
      while(node && !(node.nodeType===8 && node.textContent==='/$')) { const next=node.nextSibling;node.remove();node=next; }
      placeholder.replaceWith(...stream.childNodes);
    }
    stream.remove();
  }
  for (const node of d.querySelectorAll('script,link[as="script"],link[rel="canonical"],link[rel="manifest"],meta[property^="og:"],meta[name^="twitter:"]')) node.remove();
  // Remove legacy chain addresses and integrations, including purchase links.
  for (const link of d.querySelectorAll('a[href]')) {
    const href=link.getAttribute('href');
    if (/robinhood|paxos|uniswap|0x[a-fA-F0-9]{40}|cdn-cgi|x\.com/.test(href)) {link.setAttribute('href','/docs#integration');link.removeAttribute('target');}
    if (/^https?:\/\/texel\.run/.test(href)) link.setAttribute('href',href.replace(/^https?:\/\/texel\.run/,'' )||'/');
  }
  const route=file==='index.html'?'/':'/'+file.replace('.html','');
  d.documentElement.setAttribute('data-brand','bnb');
  d.querySelector('meta[name="color-scheme"]')?.setAttribute('content','dark');
  d.querySelectorAll('link[rel="icon"],link[rel="apple-touch-icon"]').forEach(el=>el.remove());
  d.head.insertAdjacentHTML('beforeend','<meta name="theme-color" content="#0b0e11"><link rel="icon" type="image/png" href="/branding/texel-bnb-avatar.png"><link rel="apple-touch-icon" href="/branding/texel-bnb-avatar.png"><meta property="og:image" content="/branding/texel-bnb-banner.png"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="/branding/texel-bnb-banner.png">');
  for(const logo of d.querySelectorAll('svg')) {
    if(logo.querySelector('#header-logo-mark,#footer-logo-mark'))logo.outerHTML='<img class="bnb-avatar" src="/branding/texel-bnb-avatar.png" alt="" width="40" height="40" decoding="async">';
  }
  // Replace explicit light surfaces while retaining semantic utility behavior.
  for(const element of d.querySelectorAll('[class]')){
    for(const [from,to] of [['bg-white','bg-surface'],['bg-gray-50','bg-subtle'],['text-gray-950','text-ink']])if(element.classList.contains(from))element.classList.replace(from,to);
  }
  const goldStops=['#b77e06','#f0b90b','#fff3bd','#ffd45a','#c58c08'];
  const oldStops=['#7fbfff','#e4f1ff','#ffc08a','#ff9fbf','#c3adf7'];
  for(const stop of d.querySelectorAll('stop')){
    const index=oldStops.indexOf(stop.getAttribute('stop-color'));
    if(index>=0)stop.setAttribute('stop-color',goldStops[index]);
  }
  if(route==='/') {
    // Chain-specific products cannot be ported by changing their names.
    for(const heading of d.querySelectorAll('h4')) {
      const text=heading.textContent;
      const replacements=text.includes('yield of your stocks')?['Optional yield routing','Yield products require a separately deployed BSC integration. No yield product is available in this fork.']:text.includes('Pay with $NVDA')?['Pay with BSC assets','Token swaps require a configured BSC payment router and verified quotes.']:text.includes('Pay with $TEXEL')?['Optional $TEXEL payments','A BSC token and burn contract must be deployed before token payments can be enabled.']:text.includes('x402 per request')?['x402 per request','Per-request payments require a BSC-compatible asset, authorization scheme, and facilitator.']:null;
      if(replacements){heading.textContent=replacements[0];const p=heading.parentElement.querySelector('p');if(p)p.textContent=replacements[1];}
    }
    const answers={
      'What is Earn?':'Rewards require a separate BSC deployment. There is no rewards contract or tokenized-stock integration in this fork.',
      'Is $TEXEL live?':'No BSC $TEXEL deployment is configured. The original chain token address is not used by this fork.',
      'When can I start?':'You can explore the interface and connect a BSC wallet now. Payments and compute require configured backend services and deployed contracts.',
      'How do I pay?':'BSC payment interfaces are prepared for USDT and BNB. Payments stay disabled until the contracts and backend are configured.',
    };
    for(const detail of d.querySelectorAll('details')){const title=detail.querySelector('summary')?.textContent.trim();if(answers[title])detail.querySelector('div').textContent=answers[title];}
    for(const p of d.querySelectorAll('p'))if(/with USDG, ETH, \$TEXEL/.test(p.textContent))p.textContent=p.textContent.replace(/USDG, ETH, \$TEXEL, \$NVDA, \$SPCX, \$ANT, or \$TTEQ/g,'USDT or BNB');
    const hero=d.querySelector('#top .relative.aspect-\\[1\\/0\\.875\\]');
    if(hero)hero.outerHTML=heroMarkup;
  }
  for(const el of d.querySelectorAll('[id="earn"],[id="token"],[id="texel"]')) el.innerHTML='<div class="bsc-card"><h2>BSC integrations</h2><p>Token, rewards, and settlement contracts have not been deployed for this fork.</p><a href="/docs#integration">Integration status</a></div>';
  if (pages[route]) d.querySelector('main').innerHTML=pages[route];
  for (const button of d.querySelectorAll('button[disabled]')) {
    if (/Rent/.test(button.textContent)) {button.removeAttribute('disabled');button.removeAttribute('aria-busy');button.setAttribute('data-rent',button.getAttribute('aria-label')?.replace(/^Rent /,'')||'texel/auto');}
  }
  for(const node of d.querySelectorAll('main .animate-pulse')){node.setAttribute('data-loading-placeholder','');}
  for(const node of d.querySelectorAll('main [role="status"]')) if(node.textContent.includes('Checking which GPUs')) node.textContent='Reference prices. Live availability requires a configured provider.';
  d.head.insertAdjacentHTML('beforeend','<link rel="stylesheet" href="/app/fork.css"><link rel="stylesheet" href="/app/bnb-theme.css"><script type="module" src="/app/app.js"></script>');
  html=d.toString().replaceAll('Robinhood Chain','BNB Smart Chain').replaceAll('Robinhood','BNB Smart Chain').replaceAll('USDG','USDT').replace(/\bETH\b/g,'BNB').replace(/\$NVDA, \$SPCX, \$ANT, or \$TTEQ/g,'BSC tokens after integration').replace(/0x[a-fA-F0-9]{40}/g,'Contract not configured');
  const target=route==='/'?'dist':'dist'+route;
  await mkdir(target,{recursive:true});await writeFile(target+'/index.html',html);
}
console.log('Built 19 routes with local assets and BSC client modules.');
