import { config } from './config.js';
export async function ensureChain(provider) {
  if (await provider.request({method:'eth_chainId'}) === config.chain.chainId) return;
  try { await provider.request({method:'wallet_switchEthereumChain',params:[{chainId:config.chain.chainId}]}); }
  catch (error) {
    if (Number(error.code) !== 4902) throw error;
    await provider.request({method:'wallet_addEthereumChain',params:[config.chain]});
    await provider.request({method:'wallet_switchEthereumChain',params:[{chainId:config.chain.chainId}]});
  }
  if (await provider.request({method:'eth_chainId'}) !== config.chain.chainId) throw new Error('Switch your wallet to BNB Smart Chain to continue.');
}
export async function connect(provider) {
  if (!provider?.request) throw new Error('No browser wallet found. Install an EVM wallet, then reload this page.');
  const accounts = await provider.request({method:'eth_requestAccounts'});
  if (!/^0x[0-9a-fA-F]{40}$/.test(accounts?.[0] || '')) throw new Error('The wallet did not return a valid account.');
  await ensureChain(provider);
  return accounts[0];
}
