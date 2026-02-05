// src/services/chainServices.ts
import { cryptoWaitReady } from '@polkadot/util-crypto';
import { assetRegistryFor, transferSourcesFor } from '@snowbridge/registry';
import { getChains as getLifiChains, getConnections as getLifiConnections } from '@lifi/sdk';
import './lifi';
import type { Chain, Token } from '../types/unified';

type SnowbridgeEnv =
  | 'polkadot_mainnet'
  | 'westend_sepolia'
  | 'paseo_sepolia'
  | 'local_e2e'
  | (string & {});

// Environment (override via VITE_SNOWBRIDGE_ENV)
const DEFAULT_SNOWBRIDGE_ENV: SnowbridgeEnv = 'polkadot_mainnet';

const normalizeSnowbridgeEnv = (value?: string): SnowbridgeEnv => {
  if (!value) return DEFAULT_SNOWBRIDGE_ENV;
  const v = value.toLowerCase();
  if (v === 'mainnet') return 'polkadot_mainnet';
  if (v === 'testnet') return 'paseo_sepolia';
  if (v === 'paseo') return 'paseo_sepolia';
  if (v === 'westend') return 'westend_sepolia';
  return value as SnowbridgeEnv;
};

let snowbridgeEnv: SnowbridgeEnv = normalizeSnowbridgeEnv(
  (import.meta as any)?.env?.VITE_SNOWBRIDGE_ENV
);

// Cache
let cachedRegistry: any | null = null;
let cachedSources: any[] | null = null;
let cachedChains: Chain[] | null = null;

// LiFi cache: split by mainnet/testnet AND required L1 chainId
type CachedLifiKey = string;
const cachedLifi: Record<CachedLifiKey, { chains: any[]; connections: any[]; tokensByChainId: Record<number, Token> } | null> =
  {};

export const getSnowbridgeEnv = () => snowbridgeEnv;

export const setSnowbridgeEnv = (env: SnowbridgeEnv) => {
  const next = normalizeSnowbridgeEnv(env);
  if (next === snowbridgeEnv) return;

  snowbridgeEnv = next;

  // reset snowbridge caches
  cachedRegistry = null;
  cachedSources = null;
  cachedChains = null;

  // reset LiFi caches as well (env change flips mainnet/testnet + L1 id)
  for (const k of Object.keys(cachedLifi)) delete cachedLifi[k];
};

const loadSnowbridgeData = async () => {
  if (cachedRegistry && cachedSources) return { registry: cachedRegistry, sources: cachedSources };

  await cryptoWaitReady();
  console.log('Initializing Snowbridge registry...');

  const registry = assetRegistryFor(snowbridgeEnv);
  const sources = transferSourcesFor(snowbridgeEnv);

  cachedRegistry = registry;
  cachedSources = sources;

  return { registry, sources };
};

const isTestnetEnv = (env: string) => env !== 'polkadot_mainnet';

const relayChainForEnv = (env: string): Chain['relayChain'] => {
  if (env.startsWith('paseo')) return 'paseo';
  if (env.startsWith('westend')) return 'westend';
  return 'polkadot';
};

const chainUniqueId = (type: Chain['type'], key: string) => `${type}:${key}`;

const parseChainUniqueId = (uniqueId: string): { type: Chain['type']; key: string } | null => {
  const parts = uniqueId.split(':');
  if (parts.length !== 2) return null;
  const [type, key] = parts;
  if (type !== 'evm' && type !== 'substrate') return null;
  return { type, key };
};

const ethereumNameForChainId = (chainId: number) => {
  if (chainId === 1) return 'Ethereum';
  if (chainId === 11155111) return 'Ethereum Sepolia';
  return `Ethereum ${chainId}`;
};

/**
 * Load LiFi chains + connections for the current Snowbridge env, but guarantee that
 * Snowbridge L1 chain (registry.ethChainId) is present, and connections to that L1 are not filtered out.
 */
const loadLifiData = async (isTestnet: boolean, requiredChainIds: number[] = []) => {
  const requiredSorted = [...new Set(requiredChainIds.filter(Boolean))].sort((a, b) => a - b);
  const cacheKey = `${isTestnet ? 'testnet' : 'mainnet'}|req:${requiredSorted.join(',') || 'none'}`;

  if (cachedLifi[cacheKey]) return cachedLifi[cacheKey]!;

  const chains = await getLifiChains({ chainTypes: ['EVM'] as any });

  // Default environment filtering (LiFi uses .mainnet boolean)
  const filteredChains = chains.filter((c: any) => c.mainnet === !isTestnet);

  // Pin required chains into filtered list (Snowbridge L1 / Sepolia)
  const byId = new Map<number, any>();
  for (const c of chains) byId.set(Number(c.id), c);

  for (const reqId of requiredSorted) {
    if (!filteredChains.find((c: any) => Number(c.id) === reqId)) {
      const found = byId.get(reqId);
      if (found) filteredChains.push(found);
      else console.warn('[LiFi] Required chain missing in getChains():', reqId);
    }
  }

  const chainIdSet = new Set<number>(filteredChains.map((c: any) => Number(c.id)));
  const requiredSet = new Set<number>(requiredSorted);

  // Fetch connections for all "from" chains we include
  const connectionResults = await Promise.all(
    Array.from(chainIdSet).map(async (fromChainId) => {
      const res = await getLifiConnections({ fromChain: fromChainId } as any);
      return res.connections || [];
    })
  );

  // Keep connections where:
  // - fromChainId must be in our set
  // - toChainId can be in our set OR be a requiredChain (L1)
  const connectionsMap = new Map<string, any>();
  for (const list of connectionResults) {
    for (const conn of list) {
      const fromId = Number(conn.fromChainId);
      const toId = Number(conn.toChainId);

      if (!chainIdSet.has(fromId)) continue;
      if (!chainIdSet.has(toId) && !requiredSet.has(toId)) continue;

      const key = `${fromId}-${toId}`;
      if (!connectionsMap.has(key)) connectionsMap.set(key, conn);
    }
  }
  const connections = Array.from(connectionsMap.values());

  // Minimal tokens set: native token per chain (LiFi metadata)
  const tokensByChainId: Record<number, Token> = {};
  for (const chain of filteredChains) {
    const native = chain.nativeToken;
    if (!native) continue;
    tokensByChainId[Number(chain.id)] = {
      address: native.address || 'native',
      symbol: native.symbol,
      decimals: native.decimals,
      name: native.name || native.symbol,
      chainId: chainUniqueId('evm', String(chain.id)),
      logoURI: native.logoURI || '',
    };
  }

  cachedLifi[cacheKey] = { chains: filteredChains, connections, tokensByChainId };
  return cachedLifi[cacheKey]!;
};

const getSnowbridgeDestinationKeys = (
  sources: any[],
  sourceType: 'ethereum' | 'substrate',
  sourceKey: string
) => {
  const source = sources.find((s: any) => s.type === sourceType && s.key === sourceKey);
  if (!source) return new Set<string>();
  return new Set(Object.keys(source.destinations || {}));
};

const getLifiDestChainIds = (connections: any[], fromChainId: number) => {
  const set = new Set<number>();
  for (const conn of connections) {
    if (Number(conn.fromChainId) === fromChainId) {
      set.add(Number(conn.toChainId));
    }
  }
  return set;
};

/**
 * 1. Load chains
 */
export const fetchAllChains = async (): Promise<Chain[]> => {
  if (cachedChains) return cachedChains;

  const { registry, sources } = await loadSnowbridgeData();
  const isTestnet = isTestnetEnv(registry.environment);
  const relayChain = relayChainForEnv(registry.environment);

  const l1ChainId = Number(registry.ethChainId);
  const lifiData = await loadLifiData(isTestnet, [l1ChainId]);

  const snowbridgeChains: Chain[] = sources.map((source: any) => {
    if (source.type === 'ethereum') {
      const chainId = Number(source.key);
      return {
        uniqueId: chainUniqueId('evm', source.key),
        name: ethereumNameForChainId(chainId),
        type: 'evm',
        isTestnet,
        chainId,
        logoURI: 'https://assets.coingecko.com/coins/images/279/small/ethereum.png',
      };
    }

    const parachain = registry.parachains[source.key];
    const paraId = Number(source.key);
    return {
      uniqueId: chainUniqueId('substrate', source.key),
      name: parachain?.info?.name || `Parachain ${paraId}`,
      type: 'substrate',
      isTestnet,
      paraId,
      relayChain,
      logoURI:
        paraId === 1000
          ? 'https://raw.githubusercontent.com/paritytech/polkadot-staking-dashboard/master/src/img/logos/statemine.svg'
          : undefined,
    };
  });

  const lifiChains: Chain[] = lifiData.chains.map((c: any) => ({
    uniqueId: chainUniqueId('evm', String(c.id)),
    name: c.name,
    type: 'evm',
    isTestnet: !c.mainnet,
    chainId: Number(c.id),
    logoURI: c.logoURI,
  }));

  const combined = new Map<string, Chain>();
  for (const c of [...snowbridgeChains, ...lifiChains]) {
    if (!combined.has(c.uniqueId)) combined.set(c.uniqueId, c);
  }

  const result = Array.from(combined.values());
  console.log('Chains loaded:', result.map((c) => c.name));

  // sanity log: ensure L1 exists in combined
  console.log('[Snowbridge] env:', registry.environment, 'ethChainId:', registry.ethChainId);
  console.log(
    '[LiFi] includes L1:',
    lifiData.chains.some((c: any) => Number(c.id) === l1ChainId)
  );

  cachedChains = result;
  return result;
};

/**
 * 2. Load tokens for a chain from registry
 */
export const fetchTokensForChain = async (chain: Chain): Promise<Token[]> => {
  const { registry } = await loadSnowbridgeData();
  const isTestnet = isTestnetEnv(registry.environment);

  const l1ChainId = Number(registry.ethChainId);
  const lifiData = await loadLifiData(isTestnet, [l1ChainId]);

  if (chain.type === 'evm') {
    const chainId = chain.chainId ? chain.chainId.toString() : parseChainUniqueId(chain.uniqueId)?.key;
    const ethChain = chainId ? registry.ethereumChains[chainId] : undefined;
    const assets = ethChain?.assets ? Object.values(ethChain.assets) : [];

    if (assets.length > 0) {
      return assets.map((asset: any) => ({
        address: asset.token || 'native',
        symbol: asset.symbol,
        decimals: asset.decimals,
        name: asset.name,
        chainId: chain.uniqueId,
        logoURI: '',
      }));
    }

    const native = chain.chainId ? lifiData.tokensByChainId[chain.chainId] : undefined;
    return native ? [native] : [];
  }

  const paraId = chain.paraId?.toString() || parseChainUniqueId(chain.uniqueId)?.key;
  const parachain = paraId ? registry.parachains[paraId] : undefined;
  const assets = parachain?.assets ? Object.values(parachain.assets) : [];

  return assets.map((asset: any) => ({
    address: asset.token || 'native',
    symbol: asset.symbol,
    decimals: asset.decimals,
    name: asset.name,
    chainId: chain.uniqueId,
    logoURI: '',
  }));
};

/**
 * 3. Filter destinations
 */
export const fetchAvailableDestinations = async (sourceChain: Chain | null): Promise<Chain[]> => {
  if (!sourceChain) return [];

  const all = await fetchAllChains();
  const { registry, sources } = await loadSnowbridgeData();
  const isTestnet = isTestnetEnv(registry.environment);

  const l1ChainId = Number(registry.ethChainId);
  const lifiData = await loadLifiData(isTestnet, [l1ChainId]);

  const sourceId = parseChainUniqueId(sourceChain.uniqueId);
  if (!sourceId) return all.filter((c) => c.uniqueId !== sourceChain.uniqueId);

  const lifiConnections = lifiData.connections || [];
  const l1LifiDestinations = getLifiDestChainIds(lifiConnections, l1ChainId);

  if (sourceId.type === 'evm') {
    const sourceChainId = sourceChain.chainId ?? Number(sourceId.key);
    const lifiDestinations = getLifiDestChainIds(lifiConnections, sourceChainId);

    const canReachL1 = sourceChainId === l1ChainId || lifiDestinations.has(l1ChainId);
    const snowbridgeFromL1 = getSnowbridgeDestinationKeys(sources, 'ethereum', String(l1ChainId));

    return all.filter((c) => {
      if (c.uniqueId === sourceChain.uniqueId) return false;

      if (c.type === 'evm') {
        return lifiDestinations.size > 0 ? lifiDestinations.has(c.chainId || 0) : true;
      }

      if (c.type === 'substrate') {
        const key = c.paraId ? String(c.paraId) : parseChainUniqueId(c.uniqueId)?.key;
        return !!key && canReachL1 && snowbridgeFromL1.has(key);
      }

      return false;
    });
  }

  const snowbridgeDestinations = getSnowbridgeDestinationKeys(sources, 'substrate', sourceId.key);

  return all.filter((c) => {
    if (c.uniqueId === sourceChain.uniqueId) return false;

    if (c.type === 'substrate') {
      const key = c.paraId ? String(c.paraId) : parseChainUniqueId(c.uniqueId)?.key;
      return !!key && snowbridgeDestinations.has(key);
    }

    if (c.type === 'evm') {
      const chainId = c.chainId || Number(parseChainUniqueId(c.uniqueId)?.key);
      if (!chainId) return false;
      return chainId === l1ChainId || (l1LifiDestinations.size > 0 ? l1LifiDestinations.has(chainId) : true);
    }

    return false;
  });
};

/**
 * 4. Filter tokens
 */
export const filterTokensForDestination = (sourceTokens: Token[], destChain: Chain | null): Token[] => {
  if (!destChain) return sourceTokens;

  const destId = parseChainUniqueId(destChain.uniqueId);
  if (!destId) return sourceTokens;

  const sourceId = sourceTokens[0]?.chainId ? parseChainUniqueId(String(sourceTokens[0].chainId)) : null;
  if (!sourceId) return sourceTokens;

  if (!cachedSources) return sourceTokens;

  const source = cachedSources.find(
    (s: any) => s.type === (sourceId.type === 'evm' ? 'ethereum' : 'substrate') && s.key === sourceId.key
  );
  if (!source) return sourceTokens;

  const destination = source.destinations?.[destId.key];
  if (!destination?.assets) return sourceTokens;

  const allowed = new Set(destination.assets);
  return sourceTokens.filter((t) => allowed.has(t.address));
};
