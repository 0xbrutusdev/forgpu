# BSC integration contract

This checkout is a frontend fork of the public Texel site, captured on 2026-11-27. It is not a fork of Texel's private source, contracts, or backend. Public SSR layouts, typography, inline artwork, catalog, and GPU pricing are retained. Next.js application scripts, upstream API access, analytics, and original payment addresses are removed. Private account layouts are reconstructed. The original procedural WebGL GPU hero is isolated in `public/vendor/gpu-art.js`, with provenance hashes and the Three.js license. Its line draw-in, foil shader, floating motion and pointer tilt are preserved. Browser visual QA is still required.

The default GPU hero now uses `public/vendor/gpu-realistic.js` and `gpu-model.js`, backed by pinned Three.js 0.187.0. Three opaque cards have beveled metal shrouds, graphite fan blades, instanced heatsink fins, PCIe contacts, display ports and a gold center card. Studio reflections, directional lighting and soft shadows replace the original transparent wireframe treatment. It retains floating motion, rotating fans, pointer tilt, reduced-motion support and viewport-aware rendering capped at 30fps with DPR capped at 1.75. The original captured renderer remains available in `gpu-art.js` for reference.

The GPU hero is responsive down to phone widths, lazy-loads its renderer near the viewport, and disposes its resources on navigation. No alternate illustration is rendered during loading or WebGL failure; the hero reserves its layout until the realistic scene is ready. Responsive adjustments include 44px mobile controls, 16px form inputs, one-column account layouts and bounded scrolling dialogs. Automated geometry, camera-framing and DOM/module tests do not replace device/browser rendering checks. Browser visual verification remains unavailable because the browser tool's sandbox fails to initialize.

## Current behavior

- Wallet: EIP-1193 injected wallets and EIP-6963 discovery; switch/add BSC mainnet, verify final chain, handle rejection and account/network changes. Connection is not authentication. WalletConnect is visibly unavailable without integration.
- Public workflows: navigation, mobile menu, homepage tabs, FAQ disclosure, searchable pages/models, catalog filters, model selection, image dimensions, prompt pricing, image upload preview, VRAM filtering, and rental configuration.
- Account: local SSH public-key CRUD and preferences. No balances, invoices, API keys, output jobs, or instances are fabricated. These pages show explicit unconfigured states.
- Payments: disabled. No signing or transaction RPC is implemented. Prices and discounts copied from the source are reference information, not live BSC offers.

## Backend interface

`src/api.js` defines a fetch boundary. It is intentionally not connected to paid UI flows. Setting `apiBase` or `paymentsEnabled` alone does not enable production behavior. Implement the following, then wire authenticated state, loading/error states, polling, and mutations into the UI:

- `POST /v1/auth/nonce`: input address/chainId; issue expiring, single-use nonce and domain-bound SIWE message.
- `POST /v1/auth/verify`: input message/signature; verify signature (including EIP-1271 if supported), origin, chain, nonce, expiration; issue Secure/HttpOnly/SameSite cookie and CSRF protection.
- `GET /v1/session`, `/v1/balance`: authenticated wallet and integer credit units. Never trust browser balances.
- `POST /v1/credits/quote`: asset, amount, chainId. Return expiring quote, token address/decimals, minimum received, deployed recipient, slippage, and transaction data.
- `POST /v1/outputs`: authenticated model/prompt/parameters, upload IDs and idempotency key. Validate capabilities and reserve credits atomically before queuing.
- `POST /v1/instances`: GPU choice, routing, image, disk, SSH key IDs, budget and idempotency key. Reserve live capacity before debiting; return provisioning status and instance ID.
- `POST /v1/instances/:id/stop`: authenticate ownership; idempotent shutdown and final accounting.
- Add authenticated listing/details for jobs, outputs, instances, deposits, charges, API keys, SSH keys, and agents. The initial client exports cover only the main mutation boundary.

All private reads must be scoped by the server session. Use retry-safe writes and an atomic ledger. Provider credentials belong only on the server. Scope API keys and store hashes, never plaintext. Sign short-lived output download URLs. Validate container images, ports, SSH public keys, uploads, and provider URLs. Enforce spend caps and idle stops in the backend, never localStorage.

## Contracts and settlement

Use BSC mainnet chain ID 56 (`0x38`), gas BNB, explorer `https://bscscan.com`, RPC `https://bsc-dataseed.bnbchain.org`. Verify against official BNB Chain documentation before deployment. Use testnet 97 for integration testing first; no testnet deployment is included here.

Deploy audited contracts for credits/payment routing and any desired token/rewards system. Do not reuse Robinhood deployment addresses or presume corresponding assets exist on BSC. Configure explicit payment token address and verified decimals; do not assume USDT implements EIP-3009 or permit. Use integer units throughout settlement and accounting. The UI's decimal arithmetic is indicative only.

Credit deposits only after independently verifying receipt status, chain ID, contract, sender, recipient, token, amount and event logs. Maintain a unique chain/transaction/log-index ledger and a reorg-aware confirmation policy. Reconcile on-chain transfers and provider bills. Implement refunds and partial provisioning failures. Token swaps require a supported BSC router and server-verified quotes, slippage, allowance limits, deadline, and expected minimum receipt.

x402 requires a BSC-capable facilitator, supported asset and authorization scheme, replay protection and verified settlement. CAIP-2 network: `eip155:56`. Do not retain claims of gasless payment until tested with the selected asset and facilitator. No facilitator or MCP server is deployed in this frontend.

## Release checks and rollback

1. Configure and audit testnet deployments and backend. Cover rejected signatures, chain/account changes, insufficient balance, expired quotes, duplicate callbacks, reorgs, failed provisioning and refunds.
2. Browser-test desktop/mobile navigation, dialogs, keyboard flow, wallet choices and all model capabilities. Compare screenshots to the source; visual parity is not yet verified.
3. Add production token addresses and backend endpoints; implement chain-authenticated reads and paid UI flows. Remove launch discounts and marketing claims that your deployment does not support.
4. Restrict CORS; deploy TLS, CSRF/rate-limit protections, metrics, structured logs and alerts; verify no keys or private data enter static builds.
5. Enable payments only after end-to-end settlement/provider reconciliation passes. Roll back the static version and disable backend mutations for emergencies; keep ledger and deposit indexing available. Never roll back settled accounting records.

Source references: https://texel.run/, https://texel.run/docs, https://docs.bnbchain.org/bnb-smart-chain/developers/wallet-configuration/, https://docs.bnbchain.org/bnb-smart-chain/developers/json_rpc/json-rpc-endpoint/.
