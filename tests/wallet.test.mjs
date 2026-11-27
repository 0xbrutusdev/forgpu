import test from 'node:test';
import assert from 'node:assert/strict';
import {connect,ensureChain} from '../src/wallet.js';
const address='0x'+'1'.repeat(40);
test('connects on BSC without requesting a signature or transaction',async()=>{
  const methods=[];const result=await connect({request:async({method})=>{methods.push(method);return method==='eth_requestAccounts'?[address]:'0x38';}});
  assert.equal(result,address);assert.deepEqual(methods,['eth_requestAccounts','eth_chainId']);
});
test('adds unknown BSC network and verifies the final chain',async()=>{
  let chain='0x1',switches=0;const calls=[];
  await ensureChain({request:async args=>{calls.push(args);if(args.method==='eth_chainId')return chain;if(args.method==='wallet_switchEthereumChain'){if(!switches++){const e=new Error('Unknown chain');e.code=4902;throw e;}chain='0x38';}}});
  assert.deepEqual(calls.map(x=>x.method),['eth_chainId','wallet_switchEthereumChain','wallet_addEthereumChain','wallet_switchEthereumChain','eth_chainId']);
  assert.equal(calls[2].params[0].nativeCurrency.symbol,'BNB');
});
test('does not add a chain when the user rejects switching',async()=>{
  const calls=[];await assert.rejects(ensureChain({request:async({method})=>{calls.push(method);if(method==='eth_chainId')return'0x1';const e=new Error('rejected');e.code=4001;throw e;}}),/rejected/);
  assert.ok(!calls.includes('wallet_addEthereumChain'));
});
test('rejects wallets that return no account or fail to switch',async()=>{
  await assert.rejects(connect({request:async()=>[]}),/valid account/);
  await assert.rejects(ensureChain({request:async({method})=>method==='eth_chainId'?'0x1':null}),/Switch your wallet/);
  await assert.rejects(connect(null),/No browser wallet/);
});
