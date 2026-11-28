// Public configuration only. Never place credentials or private keys here.
export const config = Object.freeze({
  chain: { chainId: '0x38', chainName: 'BNB Smart Chain', nativeCurrency: { name: 'BNB', symbol: 'BNB', decimals: 18 }, rpcUrls: ['https://bsc-dataseed.bnbchain.org'], blockExplorerUrls: ['https://bscscan.com'] },
  network: 'eip155:56',
  apiBase: null,
  creditsContract: null,
  paymentToken: null,
  forgeToken: '0xB4f59353302EC4d26F4bE143CdF6546959a37777',
  walletConnectProjectId: null,
  // Payment settlement must be verified by the backend before crediting a balance.
  paymentsEnabled: false,
});
