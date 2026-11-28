import { readFile,writeFile,readdir,mkdir,cp } from 'node:fs/promises';
import { parseHTML } from 'linkedom';
import { pages } from '../src/pages.js';
import { heroMarkup } from '../src/hero-markup.js';
import { highlightChainText } from '../src/brand.js';
import { config } from '../src/config.js';
import { createHash } from 'node:crypto';
const version=async path=>createHash('sha256').update(await readFile(path)).digest('hex').slice(0,12);
const assetVersions=Object.fromEntries(await Promise.all(['fork.css','bnb-theme.css','app.js'].map(async file=>[file,await version('src/'+file)])));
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
  for (const button of d.querySelectorAll('button[aria-label="Open Texel Support"]')) button.remove();
  // Remove legacy chain addresses and integrations, including purchase links.
  for (const link of d.querySelectorAll('a[href]')) {
    const href=link.getAttribute('href');
    if (/robinhood|paxos|uniswap|0x[a-fA-F0-9]{40}|cdn-cgi|x\.com/.test(href)) {link.setAttribute('href','/docs#integration');link.removeAttribute('target');}
    if (/^https?:\/\/texel\.run/.test(href)) link.setAttribute('href',href.replace(/^https?:\/\/texel\.run/,'' )||'/');
  }
  const route=file==='index.html'?'/':'/'+file.replace('.html','');
  d.documentElement.setAttribute('data-brand','bnb');
  d.querySelector('meta[name="color-scheme"]')?.setAttribute('content','light');
  d.querySelectorAll('link[rel="icon"],link[rel="apple-touch-icon"]').forEach(el=>el.remove());
  d.head.insertAdjacentHTML('beforeend','<meta name="theme-color" content="#ffffff"><link rel="icon" type="image/png" href="/branding/forge-bnb-avatar.png"><link rel="apple-touch-icon" href="/branding/forge-bnb-avatar.png"><meta property="og:site_name" content="Forge"><meta property="og:title" content="Forge — The onchain GPU cloud"><meta property="og:image" content="/branding/forge-bnb-banner-v2.png"><meta property="og:image:alt" content="Forge on BNB Chain"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="/branding/forge-bnb-banner-v2.png">');
  for(const logo of d.querySelectorAll('svg')) {
    if(logo.querySelector('#header-logo-mark,#footer-logo-mark,#route-texel-mark'))logo.outerHTML='<img class="bnb-avatar" src="/branding/forge-bnb-avatar.png" alt="" width="40" height="40" decoding="async">';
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
      const replacements=text.includes('yield of your stocks')?['Earn','Rewards are coming soon.']:text.includes('Pay with $NVDA')?['Pay with BSC assets','Choose USDT or BNB for Forge credits.']:text.includes('Pay with $TEXEL')?['Pay with $FORGE','Use $FORGE for Forge credits to pay for AI outputs and GPU rentals. Token payments coming soon.']:text.includes('x402 per request')?['x402 per request','Review the payment requirements for each request.']:null;
      if(replacements){heading.textContent=replacements[0];const p=heading.parentElement.querySelector('p');if(p)p.textContent=replacements[1];}
    }
    const answers={
      'What is Earn?':'Earn is an upcoming rewards feature.',
      'Is $TEXEL live?':'Find the $FORGE contract address and BscScan link in the token section below.',
      'When can I start?':'Connect your wallet to browse models, explore GPUs, and choose your preferences.',
      'How do I pay?':'Choose $FORGE, USDT or BNB in Billing to fund Forge credits for AI outputs and GPU rentals. $FORGE pricing requires a quote; token payments are coming soon.',
    };
    for(const detail of d.querySelectorAll('details')){const title=detail.querySelector('summary')?.textContent.trim();if(answers[title])detail.querySelector('div').textContent=answers[title];}
    for(const p of d.querySelectorAll('p'))if(/with USDG, ETH, \$TEXEL/.test(p.textContent))p.textContent=p.textContent.replace(/USDG, ETH, \$TEXEL, \$NVDA, \$SPCX, \$ANT, or \$TTEQ/g,'$FORGE, USDT or BNB');
    const introduction=d.querySelector('#top h1')?.nextElementSibling;
    if(introduction)introduction.textContent='The onchain GPU cloud on BNB Smart Chain. Choose $FORGE, USDT or BNB for Forge credits, shared across AI outputs and GPU rentals. For you or your agent.';
    const hero=d.querySelector('#top .relative.aspect-\\[1\\/0\\.875\\]');
    if(hero)hero.outerHTML=heroMarkup;
  }
  for(const el of d.querySelectorAll('[id="earn"],[id="token"],[id="texel"]')) el.innerHTML=el.id==='earn'?'<div class="bsc-card"><h2>Earn</h2><p>Coming soon.</p></div>':'<div class="bsc-card forge-token-card"><img src="/branding/forge-token.png" width="128" height="128" alt="Forge token" loading="lazy"><div><h2>Pay with $FORGE</h2><p>Use $FORGE for Forge credits to pay for AI model outputs and GPU rentals on BNB Smart Chain. Token payments coming soon.</p><a class="bsc-button secondary" href="/billing">Explore payment options</a></div></div>';
  if (pages[route]) d.querySelector('main').innerHTML=pages[route];
  for (const button of d.querySelectorAll('button[disabled]')) {
    if (/Rent/.test(button.textContent)) {button.removeAttribute('disabled');button.removeAttribute('aria-busy');button.setAttribute('data-rent',button.getAttribute('aria-label')?.replace(/^Rent /,'')||'texel/auto');}
  }
  for(const node of d.querySelectorAll('main .animate-pulse')){node.setAttribute('data-loading-placeholder','');}
  for(const node of d.querySelectorAll('main [role="status"]')) if(node.textContent.includes('Checking which GPUs')) node.textContent='Select a GPU to review rental options.';
  d.head.insertAdjacentHTML('beforeend',`<link rel="stylesheet" href="/app/fork.css?v=${assetVersions['fork.css']}"><link rel="stylesheet" href="/app/bnb-theme.css?v=${assetVersions['bnb-theme.css']}"><script type="module" src="/app/app.js?v=${assetVersions['app.js']}"></script>`);
  html=d.toString().replaceAll('Robinhood Chain','BNB Smart Chain').replaceAll('Robinhood','BNB Smart Chain').replaceAll('USDG','USDT').replace(/\bETH\b/g,'BNB').replace(/\$NVDA, \$SPCX, \$ANT, or \$TTEQ/g,'BSC tokens after integration').replace(/0x[a-fA-F0-9]{40}/g,'Contract not configured');
  // Brand every generated route, including captured headings, ARIA labels and metadata.
  // Keep the source captures and vendor provenance intact for attribution.
  html=html.replace(/texel\.run/gi,'Forge').replace(/texel/g,'forge').replace(/Texel/g,'Forge').replace(/TEXEL/g,'FORGE');
  const {document:branded}=parseHTML(html);
  if(config.forgeToken){
    if(!/^0x[\da-f]{40}$/i.test(config.forgeToken))throw new Error('Invalid Forge token address.');
    const contract=`<div class="forge-contract"><p class="text-xs text-muted">$FORGE contract address</p><code>${config.forgeToken}</code><div class="bsc-actions"><button type="button" class="bsc-button secondary" data-copy-forge aria-label="Copy contract address">Copy CA</button><a class="bsc-button secondary" href="https://bscscan.com/token/${config.forgeToken}" target="_blank" rel="noopener noreferrer">View on BscScan</a></div></div>`;
    const token=branded.querySelector('.forge-token-card > div');
    if(token)token.insertAdjacentHTML('beforeend',contract);
    if(route==='/docs')branded.querySelector('#integration')?.insertAdjacentHTML('beforeend',contract);
  }
  highlightChainText(branded.body);
  html=branded.toString();
  const target=route==='/'?'dist':'dist'+route;
  await mkdir(target,{recursive:true});await writeFile(target+'/index.html',html);
}
console.log('Built 19 routes with local assets and BSC client modules.');
