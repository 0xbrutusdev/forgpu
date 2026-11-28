import {config} from './config.js';
import {connect} from './wallet.js';
import {models} from './models.js';
import {highlightChainText} from './brand.js';
import {initHero} from './hero.js?v=realistic-2';
const $=(s,root=document)=>root.querySelector(s);
const $$=(s,root=document)=>[...root.querySelectorAll(s)];
const path=location.pathname.replace(/\/$/,'')||'/';
let disposeHero=initHero();
window.addEventListener('pageshow',event=>{if(event.persisted){disposeHero();disposeHero=initHero();}});
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let account=null,provider=null,connecting=false,previewUrl=null;
const discovered=new Map();
window.addEventListener('eip6963:announceProvider',event=>{const {info,provider}=event.detail||{};if(info?.uuid&&provider?.request)discovered.set(info.uuid,{info,provider});});
window.dispatchEvent(new Event('eip6963:requestProvider'));
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}};
const save=(key,data)=>{try{localStorage.setItem(key,JSON.stringify(data));return true;}catch{toast('Browser storage is unavailable. Changes were not saved.');return false;}};
function toast(message){$('.bsc-toast')?.remove();const el=document.createElement('div');el.className='bsc-toast';el.setAttribute('role','status');el.textContent=message;highlightChainText(el);document.body.append(el);setTimeout(()=>el.remove(),7000);}
const modal=document.createElement('dialog');modal.id='bsc-modal';document.body.append(modal);
function showModal(title,body){modal.innerHTML=`<section class="bsc-card"><button class="bsc-close" aria-label="Close dialog" data-close>×</button><h2 id="bsc-modal-title">${escape(title)}</h2>${body}</section>`;highlightChainText(modal);modal.setAttribute('aria-labelledby','bsc-modal-title');if(!modal.open)modal.showModal();}
function unavailable(){showModal('Currently unavailable','<p>This action is currently unavailable.</p><button class="bsc-button" data-close>Close</button>');}
function setAccount(value){account=/^0x[\da-f]{40}$/i.test(value||'')?value:null;$$('[data-wallet-address]').forEach(x=>x.textContent=account||'No wallet connected');$$('[data-connect]').forEach(x=>x.textContent=account?`${account.slice(0,6)}…${account.slice(-4)}`:'Connect wallet');const action=$('main form [data-output-action]');if(action){action.textContent=account?(path==='/3d'?'Make 3D asset':'Make output'):'Connect wallet';action.toggleAttribute('data-connect',!account);}}
function onAccounts(accounts){setAccount(accounts?.[0]);}
function onChain(chain){if(chain!==config.chain.chainId){setAccount(null);toast('Wallet network changed. Reconnect on BNB Smart Chain.');}}
function onDisconnect(){setAccount(null);}
function detach(){provider?.removeListener?.('accountsChanged',onAccounts);provider?.removeListener?.('chainChanged',onChain);provider?.removeListener?.('disconnect',onDisconnect);}
async function connectWallet(selected){if(connecting)return;connecting=true;try{const next=selected||window.ethereum;const address=await connect(next);detach();provider=next;provider.on?.('accountsChanged',onAccounts);provider.on?.('chainChanged',onChain);provider.on?.('disconnect',onDisconnect);setAccount(address);modal.close();toast('Connected on BNB Smart Chain.');}catch(error){toast(Number(error.code)===4001?'Wallet request cancelled.':error.message);}finally{connecting=false;}}
function walletDialog(){showModal('Connect a wallet','<p>Connect on BNB Smart Chain. This requests your address and switches the network. It does not request a signature or payment.</p><div class="bsc-rental-grid">'+[...discovered].map(([id,{info}])=>`<button class="bsc-button secondary" data-provider="${escape(id)}">${escape(info.name)}</button>`).join('')+'<button class="bsc-button" data-browser-wallet>Browser wallet</button><button class="bsc-button secondary" disabled title="Currently unavailable">WalletConnect</button></div>');}
function selectRadio(button){const group=button.closest('[role="radiogroup"]');$$('[role="radio"]',group).forEach(x=>{x.setAttribute('aria-checked',String(x===button));x.tabIndex=x===button?0:-1;});const value=button.textContent.trim();if(path==='/catalog')filterCatalog(value);if(group.getAttribute('aria-label')==='VRAM')filterGPUs(parseInt(value)||0);if(path==='/playground'){if(['Image','Video','Voice'].includes(value))renderModels(value);if(group.getAttribute('aria-label')==='Size')updateSize(value);}}
function filterCatalog(kind){$$('main li').forEach(li=>{if($('h2',li)){const type=$('h2',li).nextElementSibling?.textContent.trim();li.hidden=kind!=='All'&&type!==kind;}});}
function filterGPUs(min){$$('tbody tr').forEach(row=>row.hidden=parseInt(row.children[1]?.textContent||'0')<min);$$('main ul li').forEach(li=>{const vram=li.textContent.match(/(\d+) GB VRAM/);if(vram)li.hidden=Number(vram[1])<min;});}
function rental(button){const name=button.dataset.rent||button.getAttribute('aria-label')?.replace(/^Rent /,'')||'forge/auto';const row=button.closest('tr,li');const rate=row?.textContent.match(/\$[\d.]+/g)?.slice(0,2).pop()||'Provider quote required';showModal('Rent '+name,`<p>Choose your rental preferences and review the hourly rate.</p><form data-integration-form><div class="bsc-note">${escape(name)} · Reference rate ${escape(rate)} / hour</div><label>Container image<input required name="image" value="pytorch/pytorch:2.5.1-cuda12.4-cudnn9-runtime"></label><label>Disk (GB)<input type="number" name="disk" min="20" max="2000" value="50" required></label><label>SSH public key<select name="ssh"><option value="">Select a saved public key</option>${read('texel-bsc:ssh',[]).map(k=>`<option value="${escape(k.id)}">${escape(k.name)}</option>`).join('')}</select></label><label>Routing preference<select name="routing"><option>Cheapest</option><option>Fastest</option><option>Secure</option></select></label><button class="bsc-button">Review rental</button><a href="/ssh-keys">Manage SSH keys</a></form>`);}
const search=$('dialog[aria-label^="Search"]');
const searchEntries=[...$$('#search-results [role="option"]')].map(x=>({label:$('span',x).textContent,path:'/'+x.id.replace('search-option-','')}));
searchEntries.push(...models.map(m=>({label:m.name,path:(m.kind==='3D'?'/3d':'/playground')+'?model='+m.id})),...$$('tbody tr').map(row=>({label:$('td',row).textContent.replace('Lowest price','').trim(),path:'/marketplace'})));
let searchIndex=0;
function renderSearch(){if(!search)return;const query=$('input',search).value.toLowerCase();const matches=searchEntries.filter(x=>x.label.toLowerCase().includes(query)).slice(0,25);searchIndex=0;$('#search-results',search).innerHTML=matches.length?matches.map((x,i)=>`<li role="option" id="bsc-search-${i}" aria-selected="${i===0}"><a class="flex h-10 items-center rounded-lg px-3 text-sm hover:bg-subtle" href="${escape(x.path)}">${escape(x.label)}</a></li>`).join(''):'<li class="p-4 text-sm text-muted">No results</li>'; $('input',search).setAttribute('aria-activedescendant','bsc-search-0');}
function openSearch(){if(search&&!search.open){search.showModal();renderSearch();$('input',search).focus();}}
document.addEventListener('click',event=>{
  const button=event.target.closest('button');const anchor=event.target.closest('a');
  if(event.target===modal){modal.close();return;}
  if(anchor?.dataset.connect!==undefined){event.preventDefault();walletDialog();return;}
  if(!button){$$('button[aria-expanded="true"][aria-controls]').forEach(b=>{if(!b.parentElement.contains(event.target)){$('#'+CSS.escape(b.getAttribute('aria-controls'))).hidden=true;b.setAttribute('aria-expanded','false');}});return;}
  const label=(button.getAttribute('aria-label')||button.textContent).trim();
  if(button.hasAttribute('data-close'))return modal.close();
  if(button.hasAttribute('data-browser-wallet'))return void connectWallet();
  if(button.hasAttribute('data-provider'))return void connectWallet(discovered.get(button.dataset.provider)?.provider);
  if(button.hasAttribute('data-disconnect')){detach();provider=null;setAccount(null);toast('Disconnected from this app.');return;}
  if(button.hasAttribute('data-output-action')&&account){const form=button.closest('form');if(form.reportValidity())unavailable();return;}
  if(button.hasAttribute('data-connect')||label==='Connect wallet')return walletDialog();
  if(label==='Search')return openSearch();
  if(label==='Open the menu')return $('dialog:not([aria-label])')?.showModal();
  if(button.hasAttribute('data-rent'))return rental(button);
  if(button.hasAttribute('data-amount')){$('#credits-form [name="amount"]').value=button.dataset.amount;updateCreditPreview();return;}
  if(button.hasAttribute('data-remove-key')){const keys=read('texel-bsc:ssh',[]).filter(x=>x.id!==button.dataset.removeKey);if(save('texel-bsc:ssh',keys))renderSSH();return;}
  if(button.getAttribute('role')==='radio')return selectRadio(button);
  if(button.getAttribute('role')==='tab')return activateTab(button);
  if(button.hasAttribute('aria-controls')){const panel=document.getElementById(button.getAttribute('aria-controls'));if(panel){const expanded=button.getAttribute('aria-expanded')!=='true';$$('button[aria-expanded="true"][aria-controls]').filter(x=>x!==button).forEach(x=>{document.getElementById(x.getAttribute('aria-controls')).hidden=true;x.setAttribute('aria-expanded','false');});panel.hidden=!expanded;button.setAttribute('aria-expanded',String(expanded));}return;}
  if(label==='Copy contract address'||button.hasAttribute('data-copy-forge')){
    if(config.forgeToken&&navigator.clipboard?.writeText)navigator.clipboard.writeText(config.forgeToken).then(()=>toast('Contract address copied.')).catch(()=>toast('Select and copy the contract address above.'));
    else toast('Select and copy the contract address above.');
    return;
  }
});
function activateTab(button){const list=button.closest('[role="tablist"]');$$('[role="tab"]',list).forEach(tab=>{const active=tab===button;tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;const panel=document.getElementById(tab.getAttribute('aria-controls'));if(panel)panel.hidden=!active;});}
document.addEventListener('keydown',event=>{
  const editing=event.target.closest('input,textarea,select,[contenteditable="true"]');
  if((event.key==='/'&&!editing)||((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='k')){event.preventDefault();openSearch();}
  if(event.key==='Escape'){$$('button[aria-expanded="true"][aria-controls]').forEach(b=>{document.getElementById(b.getAttribute('aria-controls')).hidden=true;b.setAttribute('aria-expanded','false');});}
  if((event.ctrlKey||event.metaKey)&&event.key==='Enter'&&event.target.closest('main form')){event.preventDefault();event.target.closest('form').requestSubmit();}
  const group=event.target.closest('[role="radiogroup"],[role="tablist"]');
  if(group&&['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){event.preventDefault();const items=$$('button',group);let idx=items.indexOf(event.target);idx=event.key==='Home'?0:event.key==='End'?items.length-1:(idx+(event.key==='ArrowRight'?1:-1)+items.length)%items.length;items[idx].focus();items[idx].click();}
  if(search?.open&&['ArrowDown','ArrowUp','Enter'].includes(event.key)){const options=$$('[role="option"]',search);if(!options.length)return;event.preventDefault();if(event.key==='Enter'){const href=$('a',options[searchIndex])?.getAttribute('href');if(href)location.href=href;return;}searchIndex=(searchIndex+(event.key==='ArrowDown'?1:-1)+options.length)%options.length;options.forEach((x,i)=>x.setAttribute('aria-selected',String(i===searchIndex)));$('input',search).setAttribute('aria-activedescendant',options[searchIndex].id);options[searchIndex].scrollIntoView({block:'nearest'});}
});
search&&$('input',search).addEventListener('input',renderSearch);
$$('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d)d.close();}));
document.addEventListener('submit',event=>{
  if(event.target.getAttribute('method')==='dialog')return;
  event.preventDefault();const form=event.target;const data=new FormData(form);
  if(form.id==='ssh-form'){
    const key=String(data.get('key')||'').trim();const name=String(data.get('name')||'').trim();
    if(!/^(ssh-ed25519|ssh-rsa|ecdsa-sha2-nistp(?:256|384|521)) [A-Za-z0-9+/]+={0,3}(?:\s+[^\r\n]*)?$/.test(key))return toast('Enter a valid OpenSSH public key. Private keys are never accepted.');
    const keys=read('texel-bsc:ssh',[]);if(keys.some(k=>k.key.split(' ')[1]===key.split(' ')[1]))return toast('This public key has already been added.');
    if(save('texel-bsc:ssh',[...keys,{id:crypto.randomUUID(),name,key}])){form.reset();renderSSH();toast('Public key saved in this browser.');}return;
  }
  if(form.id==='settings-form'){if(save('texel-bsc:settings',Object.fromEntries(data)))toast('Preferences saved on this device.');return;}
  unavailable();
});
function renderSSH(){const list=$('#ssh-list');if(!list)return;const keys=read('texel-bsc:ssh',[]);list.innerHTML=keys.length?keys.map(k=>`<div class="bsc-note"><strong>${escape(k.name)}</strong><p style="overflow-wrap:anywhere">${escape(k.key)}</p><button class="bsc-button secondary" data-remove-key="${escape(k.id)}">Remove</button></div>`).join(''):'<p>No SSH keys yet.</p>';}
renderSSH();
if($('#settings-form')){const settings=read('texel-bsc:settings',{});for(const name of ['budget','idle'])if(settings[name])$(`[name="${name}"]`).value=settings[name];}
function updateCreditPreview(){
  const form=$('#credits-form');if(!form)return;
  const input=$('[name="amount"]',form),token=$('[name="token"]',form).value,amount=Number(input.value),quoted=token!=='USDT',label=token==='FORGE'?'$FORGE':token;
  input.min=quoted?'0.000001':'5';input.step=quoted?'any':'0.01';
  if(quoted)input.removeAttribute('max');else input.max='1000';
  $$('[data-amount]',form).forEach(button=>button.textContent=quoted?`${button.dataset.amount} ${label}`:`$${button.dataset.amount}`);
  $('#credits-preview').textContent=quoted?'Quote required':Number.isFinite(amount)&&amount>=5&&amount<=1000?`${(Math.floor(amount/.7*100)/100).toFixed(2)} credits`:'Enter 5–1,000 USDT';
  $('#quote-note').textContent=quoted?`${label} payments fund Forge credits for AI outputs and GPU rentals. A live token quote is required.`:'Reference USDT pricing: 0.70 USDT per credit. A live quote is required before payment.';
}
$('#credits-form')?.addEventListener('input',updateCreditPreview);
$('#credits-form')?.addEventListener('change',updateCreditPreview);
let selectedModel=models[0],width=1024,height=1024;
function renderModels(kind,selected){const group=$('main [role="radiogroup"][aria-label="Kind"]')||$('main fieldset [role="radiogroup"]');if(!group)return;const list=group.nextElementSibling;const choices=models.filter(m=>m.kind===kind);selectedModel=choices.find(m=>m.id===selected)||choices[0];list.innerHTML=choices.map(m=>`<label class="flex cursor-pointer items-center gap-3 rounded-lg p-3 shadow-field has-checked:bg-primary has-checked:text-on-primary"><input type="radio" name="model" value="${m.id}" ${m.id===selectedModel.id?'checked':''}><span><span class="block text-sm font-medium">${escape(m.name)}</span><span class="block text-xs">${m.kind} · ${m.price} credits per ${m.unit}</span></span></label>`).join('');const sizeGroup=$('main [role="radiogroup"][aria-label="Size"]');if(sizeGroup)sizeGroup.parentElement.hidden=kind!=='Image';$('#bsc-duration')?.remove();if(kind==='Video')list.insertAdjacentHTML('afterend','<label class="block mt-4 text-sm" id="bsc-duration">Duration<select name="duration" class="block mt-2 p-2 rounded-md shadow-field"><option value="5">5 seconds</option><option value="10">10 seconds</option></select></label>');updateOutputPrice();}
function updateOutputPrice(){if(path!=='/playground')return;const price=$('main form p.text-lead');if(!price)return;const chars=$('main textarea')?.value.length||0;const credits=selectedModel.kind==='Image'?(selectedModel.unit==='1 megapixel'?selectedModel.price*width*height/1e6:selectedModel.price):selectedModel.kind==='Voice'?selectedModel.price*Math.max(chars,1)/1000:selectedModel.price*Number($('[name="duration"]')?.value||5)/5;price.textContent=credits.toFixed(4)+' credits';}
function updateSize(value){const group=$('main [role="radiogroup"][aria-label="Size"]');const sizes={Square:[1024,1024],Wide:[1344,768],Tall:[768,1344]};$('#bsc-custom-size')?.remove();if(sizes[value])[width,height]=sizes[value];if(value==='Custom'){group.insertAdjacentHTML('afterend','<div id="bsc-custom-size" class="flex gap-2 mt-2"><label class="text-xs">Width<input type="number" name="width" min="256" max="2048" step="64" value="1024" class="block p-2 rounded-md shadow-field w-full"></label><label class="text-xs">Height<input type="number" name="height" min="256" max="2048" step="64" value="1024" class="block p-2 rounded-md shadow-field w-full"></label></div>');[width,height]=[1024,1024];}const label=group?.previousElementSibling?.lastElementChild;if(label)label.textContent=`${width} × ${height}`;updateOutputPrice();}
document.addEventListener('change',event=>{const el=event.target;if(el.name==='model'){selectedModel=models.find(m=>m.id===el.value)||models[0];updateOutputPrice();}if(el.name==='duration')updateOutputPrice();if(path==='/marketplace'&&el.tagName==='SELECT')filterGPUs(Number(el.value));if(el.type==='file'&&el.files[0])previewImage(el.files[0],el);});
document.addEventListener('input',event=>{if(event.target.matches('main textarea')){const count=event.target.previousElementSibling?.querySelector('.tabular-nums');if(count)count.textContent=`${event.target.value.length} / 2000`;updateOutputPrice();}if(['width','height'].includes(event.target.name)){width=Number($('[name="width"]').value);height=Number($('[name="height"]').value);updateOutputPrice();}});
function previewImage(file,input){if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>10*1024*1024){input.value='';toast('Choose PNG, JPEG, or WebP up to 10 MB.');return;}if(previewUrl)URL.revokeObjectURL(previewUrl);previewUrl=URL.createObjectURL(file);let image=$('#bsc-image-preview');if(!image){image=document.createElement('img');image.id='bsc-image-preview';image.alt='Selected source image';input.parentElement.append(image);}image.src=previewUrl;}
const fileInput=$('main input[type="file"]');if(fileInput){const drop=fileInput.parentElement;for(const eventName of ['dragenter','dragover'])drop.addEventListener(eventName,e=>{e.preventDefault();drop.setAttribute('data-dragging','');});drop.addEventListener('dragleave',()=>drop.removeAttribute('data-dragging'));drop.addEventListener('drop',e=>{e.preventDefault();drop.removeAttribute('data-dragging');if(e.dataTransfer.files.length){fileInput.files=e.dataTransfer.files;previewImage(e.dataTransfer.files[0],fileInput);}});}
// Replace loading-only UI with explicit integration states.
$$('main .animate-pulse').forEach(el=>{const replacement=document.createElement('p');replacement.className='bsc-note';replacement.textContent='No outputs to show.';el.replaceWith(replacement);});
$$('[data-rent] .animate-spin').forEach(x=>x.remove());
$$('main button').filter(x=>x.textContent.trim()==='Connect wallet').forEach(x=>x.setAttribute('data-connect',''));
if(path==='/playground'||path==='/3d')$('main form [data-connect]')?.setAttribute('data-output-action','');
$$('header a').filter(x=>x.textContent.trim()==='Connect wallet').forEach(x=>x.setAttribute('data-connect',''));
if(path==='/playground'){const desired=models.find(m=>m.id===new URLSearchParams(location.search).get('model'))||models[0];renderModels(desired.kind,desired.id);const radio=$$('main fieldset [role="radio"]').find(x=>x.textContent.trim()===desired.kind);if(radio){const group=radio.closest('[role="radiogroup"]');$$('[role="radio"]',group).forEach(x=>{x.setAttribute('aria-checked',String(x===radio));x.tabIndex=x===radio?0:-1;});}}

window.addEventListener('pagehide',()=>{if(previewUrl)URL.revokeObjectURL(previewUrl);detach();disposeHero();});
