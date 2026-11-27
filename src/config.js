// Public configuration only. Never place credentials or private keys here.
export const config = Object.freeze({
  chain: { chainId: '0x38', chainName: 'BNB Smart Chain', nativeCurrency: { name: 'BNB', symbol: 'BNB', decimals: 18 }, rpcUrls: ['https://bsc-dataseed.bnbchain.org'], blockExplorerUrls: ['https://bscscan.com'] },
  network: 'eip155:56',
  apiBase: null,
  creditsContract: null,
  paymentToken: null,
  texelToken: null,
  walletConnectProjectId: null,
  // Payment settlement must be verified by the backend before crediting a balance.
  paymentsEnabled: false,
});
