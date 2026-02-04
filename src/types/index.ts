// src/types/index.ts

// --- 1. Environment & Wallets ---

export type Env = 'paseo_sepolia' | 'westend_sepolia' | 'polkadot_mainnet';

export type WalletType = 'evm' | 'substrate';

export type WalletProvider = 'metamask' | 'talisman' | 'subwallet';

// --- 2. Chains & Routing ---

// Rozlišujeme, či ide o EVM sieť, Snowbridge cieľ alebo ParaSpell cieľ
export type ChainLayer = 'evm' | 'snowbridge_para' | 'paraspell';

export type EvmChainOption = {
  kind: 'evm';
  label: string;
  chainId: number; // Napr. 11155111 pre Sepolia
};

export type SnowbridgeChainOption = {
  kind: 'snowbridge_para';
  label: string;
  parachainId: number; // Napr. 1000 pre AssetHub
};

export type ParaSpellChainOption = {
  kind: 'paraspell';
  label: string;
  chainName: string; // Názov pre ParaSpell SDK (napr. "Acala")
  viaHubLabel?: string; // Optional, ak to ide cez hub
};

export type ChainOption = EvmChainOption | SnowbridgeChainOption | ParaSpellChainOption;

export type ChainOptionMap = Record<string, ChainOption>;

export type ChainsForEnv = {
  sourceChains: ChainOption[];
  destChains: ChainOption[];
  tokens: TokenInfo[];
};

// --- 3. Assets & Tokens ---

export type TokenOrigin = 'evm' | 'parachain';

export type TokenInfo = {
  // Identifikácia
  name: string;
  symbol: string;
  decimals: number;
  
  // Adresy a ID
  address: string; // Contract address (EVM) alebo Asset ID (Substrate)
  chainId: number; // ID siete, kde token žije (EVM ChainID alebo ParachainID)
  
  // Pôvod tokenu
  origin: TokenOrigin;
  parachainId?: number; // Ak je to token na parachaine
};

// --- 4. Transfer Execution ---

export type PreparedTransfer = {
  env: Env;
  
  // Odkiaľ a kam
  source: ChainOption;
  dest: ChainOption;
  
  // Adresy peňaženiek
  sourceAddress: string; // 0x... pre EVM, SS58 pre Substrate
  destAddress: string;   // SS58 pre Substrate, 0x... pre EVM
  
  // Čo posielame
  token: TokenInfo;
  amountHuman: string;   // Napr. "1.5"
  amountBase: bigint;    // Napr. 1500000000000000000n
};

// Status transakcie pre UI feedback
export type TransferStatus = 
  | 'idle' 
  | 'preparing' 
  | 'signing' 
  | 'broadcasting' 
  | 'success' 
  | 'error';