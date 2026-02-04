// src/features/transfer/logic/routeGraph.ts
import type { Chain } from '../../../types/unified';
import { isAssetHub, isEthereumL1 } from './chainUtils';

export const getAvailableDestinations = (source: Chain, allChains: Chain[]): Chain[] => {
  if (!source) return [];

  return allChains.filter(dest => {
    // 1. Nemôžem poslať sám sebe (rovnaké ID)
    if (dest.uniqueId === source.uniqueId) return false;

    // --- LOGIKA PRE EVM ZDROJ (napr. Sepolia, Base) ---
    if (source.type === 'evm') {
      
      // A) EVM -> EVM (LI.FI)
      // Vždy povolené
      if (dest.type === 'evm') return true;

      // B) EVM -> Substrate (Snowbridge Bridge)
      // Povolíme AssetHub (priamy bridge) aj Parachains (multihop)
      if (dest.type === 'substrate') return true;
    }

    // --- LOGIKA PRE SUBSTRATE ZDROJ (napr. AssetHub, HydraDX) ---
    if (source.type === 'substrate') {
      
      // A) Substrate -> Substrate (XCM - ParaSpell)
      // Vždy povolené
      if (dest.type === 'substrate') return true;

      // B) Substrate -> EVM (Cesta späť)
      // Vyžaduje cestu: Parachain -> AssetHub -> Snowbridge -> Ethereum
      // Povolíme Ethereum L1 (priamy výstup zo Snowbridge)
      if (isEthereumL1(dest)) return true;
      
      // Povolíme aj iné EVM (napr. Base), lebo teoreticky vieme spraviť
      // Snowbridge -> Ethereum -> LI.FI -> Base
      if (dest.type === 'evm') return true;
    }

    return false;
  });
};