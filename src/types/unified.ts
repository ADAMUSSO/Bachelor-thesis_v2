
export type ChainType = 'evm' | 'substrate';

export interface Chain {
  uniqueId: string;      // Unikátne ID pre náš frontend (napr. "11155111", "paseo-assethub")
  name: string;          // Zobrazovaný názov (napr. "Sepolia", "AssetHub Paseo")
  type: ChainType;
  logoURI?: string;
  isTestnet: boolean;
  
  // EVM špecifiká (ak je to EVM)
  chainId?: number;      // e.g. 11155111
  
  // Substrate špecifiká (ak je to Substrate)
  paraId?: number;       // e.g. 1000
  relayChain?: 'polkadot' | 'kusama' | 'paseo' | 'westend';
}

export interface Token {
  address: string;       // Pre EVM 0x..., pre Substrate "native" alebo Asset ID
  symbol: string;
  decimals: number;
  name: string;
  chainId: number | string; // ID chainu, ku ktorému patrí (prepojenie na Chain.uniqueId alebo Chain.chainId)
  logoURI?: string;
  priceUSD?: string;
}

// Výsledok hľadania trasy (Quote)
// Toto nahradí tvoju starú logiku v executeTransfer
export interface RouteQuote {
  id: string;
  provider: 'lifi' | 'snowbridge' | 'paraspell'; // Kto túto trasu zabezpečuje
  fromChain: Chain;
  toChain: Chain;
  fromToken: Token;
  toToken: Token;
  amountIn: string;      // Koľko posiela užívateľ (human readable string)
  amountOut: string;     // Koľko dostane (odhad)
  gasCostUSD?: string;
  steps: number;         // 1 = priamy bridge, 2+ = multihop
}