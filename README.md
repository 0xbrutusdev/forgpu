# Forge on BNB Chain

Forge is an onchain GPU cloud frontend for BNB Chain, adapted from [texel.run](https://texel.run/) for BNB Smart Chain. Preserves the public HTML/CSS/font assets and reconstructs wallet-gated account screens. This is a frontend and integration scaffold, not a deployed compute or payment platform.

Requires Node.js 22+. On Windows, use `npm.cmd` if PowerShell blocks `npm.ps1`.

```sh
npm install
npm run dev
```

Open http://127.0.0.1:4173. `npm run build` writes deployable static files to `dist/`. `npm test` verifies wallet transitions, chain migration, local route/asset integrity, and streamed page extraction.

Edit client behavior in `src/app.js`, chain/integration settings in `src/config.js`, account screens in `src/pages.js`, and styles in `src/fork.css`. Public page captures are in `reference/`, assets in `public/`; `scripts/build.mjs` removes the upstream runtime and materializes streamed content. `scripts/capture.mjs` refreshes the public source snapshots over the network; review differences before rebuilding.

Payments, backend authentication, model jobs, GPU provisioning, API key creation, rewards, and x402 remain unavailable until integration. Wallet connection only requests an address and a BSC network switch. SSH keys and preferences are stored locally and do not configure real servers or spending limits.

See [docs/INTEGRATION.md](docs/INTEGRATION.md) for the backend interface, missing services, settlement requirements, verification limits and release plan. Original branding and public content come from Texel; no upstream affiliation is implied. Review source licensing and brand permissions before a public launch.
