// src/features/transfer/logic/chainUtils.ts
import type { Chain } from '../../../types/unified';

// Konštanty pre Chain IDs (Mainnet / Sepolia)
const ETH_L1_CHAIN_IDS = [1, 11155111]; // Ethereum Mainnet, Sepolia
const ASSET_HUB_PARA_IDS = [1000];      // AssetHub má vždy ID 1000

export const isEVM = (c: Chain) => c.type === 'evm';
export const isSubstrate = (c: Chain) => c.type === 'substrate';

// Je to Ethereum L1? (Potrebné pre Snowbridge, ktorý funguje len z L1)
export const isEthereumL1 = (c: Chain): boolean => {
  return isEVM(c) && !!c.chainId && ETH_L1_CHAIN_IDS.includes(c.chainId);
};

// Je to AssetHub? (Vstupná brána do Polkadotu)
export const isAssetHub = (c: Chain): boolean => {
  return isSubstrate(c) && c.paraId === 1000;
};

// Je to iný Parachain? (napr. Hydradx, Acala)
export const isParachain = (c: Chain): boolean => {
  return isSubstrate(c) && c.paraId !== 1000 && c.paraId !== undefined;
};