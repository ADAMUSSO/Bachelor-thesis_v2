import { cryptoWaitReady } from '@polkadot/util-crypto';
import { assetRegistryFor, transferSourcesFor } from '@snowbridge/registry';
import { getChains as getLifiChains } from '@lifi/sdk';

const ENV = process.env.SNOWBRIDGE_ENV || 'paseo_sepolia';

await cryptoWaitReady();

const registry = assetRegistryFor(ENV);
const sources = transferSourcesFor(ENV);

const lifiChains = await getLifiChains({ chainTypes: ['EVM'] });

const lifiIds = new Set(lifiChains.map((c) => Number(c.id)));
const snowEthIds = new Set(
  sources.filter((s) => s.type === 'ethereum').map((s) => Number(s.key))
);

const intersection = [...snowEthIds].filter((id) => lifiIds.has(id)).sort((a, b) => a - b);
const snowOnly = [...snowEthIds].filter((id) => !lifiIds.has(id)).sort((a, b) => a - b);
const lifiOnly = [...lifiIds].filter((id) => !snowEthIds.has(id)).sort((a, b) => a - b);

console.log('[ENV]', registry.environment);
console.log('[Snowbridge] ethChainId:', registry.ethChainId);

console.log('[LiFi] chain count:', lifiChains.length);
console.log('[Snowbridge] ethereum source chainIds:', [...snowEthIds].sort((a,b)=>a-b));

console.log('[Overlap] LiFi ∩ Snowbridge(Ethereum sources):', intersection);
console.log('[Snowbridge-only Ethereum source ids]:', snowOnly);
console.log('[LiFi-only ids sample]:', lifiOnly.slice(0, 30));

// Helpful: print the overlapping chains names from LiFi
const byId = new Map(lifiChains.map((c) => [Number(c.id), c]));
console.log(
  '[Overlap names]:',
  intersection.map((id) => ({ id, name: byId.get(id)?.name, mainnet: byId.get(id)?.mainnet }))
);
