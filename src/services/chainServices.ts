// src/services/chainServices.ts
import { cryptoWaitReady } from '@polkadot/util-crypto';
// Zmazali sme import contextConfigFor, ktorý robil problémy
import { assetRegistryFor, AssetRegistry } from '@snowbridge/registry';
import type { Chain, Token } from '../types/unified';

// Nastavenie prostredia
const SNOWBRIDGE_ENV = 'polkadot_mainnet'; 

// Cache
let cachedRegistry: AssetRegistry | null = null;

/**
 * Inicializácia dát zo Snowbridge SDK
 * FIX: Odstránili sme načítavanie configu, ktorý padal.
 */
const loadSnowbridgeData = async () => {
  if (cachedRegistry) return { registry: cachedRegistry };

  await cryptoWaitReady();
  
  console.log("❄️ Inicializujem Snowbridge registry...");
  // Načítame len zoznam assetov, to je to jediné, čo potrebujeme z SDK pre tento krok
  const registry = assetRegistryFor(SNOWBRIDGE_ENV);

  cachedRegistry = registry;

  return { registry };
};

/**
 * 1. Načítanie Chainov
 */
export const fetchAllChains = async (): Promise<Chain[]> => {
  // Inicializujeme knižnice
  await loadSnowbridgeData();
  
  const isTestnet = SNOWBRIDGE_ENV === 'polkadot_testnet';

  // Definícia pre Ethereum (Source/Dest)
  // ID definujeme ručne, aby sme sa vyhli chybám v SDK
  const ethereumChain: Chain = {
    uniqueId: 'ethereum',
    name: isTestnet ? 'Ethereum Sepolia' : 'Ethereum',
    type: 'evm',
    isTestnet: isTestnet,
    chainId: isTestnet ? 11155111 : 1, 
    logoURI: 'https://assets.coingecko.com/coins/images/279/small/ethereum.png',
  };

  // Definícia pre AssetHub (Source/Dest)
  const assetHubChain: Chain = {
    uniqueId: 'assethub',
    name: isTestnet ? 'AssetHub Paseo' : 'AssetHub Polkadot',
    type: 'substrate',
    isTestnet: isTestnet,
    chainId: isTestnet ? 1000 : 1000, 
    logoURI: 'https://raw.githubusercontent.com/paritytech/polkadot-staking-dashboard/master/src/img/logos/statemine.svg',
  };

  const chains = [ethereumChain, assetHubChain];
  console.log(`✅ Chains loaded:`, chains.map(c => c.name));
  
  return chains;
};

/**
 * 2. Načítanie Tokenov z Registry
 */
export const fetchTokensForChain = async (chain: Chain): Promise<Token[]> => {
  const { registry } = await loadSnowbridgeData();
  
  const assets = Object.values(registry);

  // Mapujeme Snowbridge assety do nášho Token formátu
  const tokens: Token[] = assets.map((asset: any) => {
    let address = 'native';

    if (chain.type === 'evm') {
      // Bezpečné čítanie adresy pre EVM
      if (asset.metadata?.type === 'Native' && asset.metadata?.symbol === 'ETH') {
          address = 'native';
      } else {
          // Skúsime rôzne cesty, kde môže byť adresa v registry
          address = asset.ethereumAddress 
                 || asset.metadata?.address 
                 || asset.locations?.[0]?.AccountKey20?.key 
                 || '0x0000000000000000000000000000000000000000';
      }
    } else {
      // Pre Substrate (Asset Hub)
      address = asset.assetHubId?.toString() || asset.metadata?.assetId?.toString() || 'native';
    }
    
    return {
      address: address,
      symbol: asset.metadata.symbol,
      decimals: asset.metadata.decimals,
      name: asset.metadata.name,
      chainId: chain.uniqueId,
      logoURI: '', 
    };
  });

  return tokens;
};

/**
 * 3. Filter destinácií
 */
export const fetchAvailableDestinations = async (sourceChain: Chain | null): Promise<Chain[]> => {
  if (!sourceChain) return [];
  const all = await fetchAllChains();
  return all.filter(c => c.uniqueId !== sourceChain.uniqueId);
};

/**
 * 4. Filter tokenov
 */
export const filterTokensForDestination = (sourceTokens: Token[], destChain: Chain | null): Token[] => {
  if (!destChain) return sourceTokens;
  return sourceTokens;
};