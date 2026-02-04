// src/constants/endpoints.ts
import type { Env } from '../types';

// --- 1. Polkadot / Substrate Configuration ---

// WebSocket endpointy pre Asset Hub (potrebné pre Polkadot API)
export const ASSET_HUB_WS: Record<Env, string> = {
  paseo_sepolia: 'wss://asset-hub-paseo-rpc.n.dwellir.com',
  westend_sepolia: 'wss://westend-asset-hub-rpc.polkadot.io',
  polkadot_mainnet: 'wss://sys.ibp.network/asset-hub-polkadot',
};

// Názvy reťazcov pre ParaSpell SDK (musia presne sedieť s ich typmi)
export const ASSET_HUB_PARASPELL_NAME: Record<Env, string> = {
  paseo_sepolia: 'AssetHubPaseo',
  westend_sepolia: 'AssetHubWestend',
  polkadot_mainnet: 'AssetHubPolkadot',
};

// ID Parachainu pre Asset Hub (vždy 1000)
export const ASSET_HUB_PARA_ID = 1000;

// --- 2. EVM / Ethereum Configuration ---

// RPC endpointy pre Ethereum stranu (potrebné pre ethers.js / Snowbridge)
export const EVM_RPC: Record<Env, string> = {
  paseo_sepolia: 'https://1rpc.io/sepolia',      // Sepolia (spoľahlivé verejné RPC)
  westend_sepolia: 'https://1rpc.io/sepolia',    // Tiež Sepolia
  polkadot_mainnet: 'https://eth.llamarpc.com',  // Ethereum Mainnet
};

// Chain ID pre Ethereum siete
export const EVM_CHAIN_ID: Record<Env, number> = {
  paseo_sepolia: 11155111, // Sepolia ID
  westend_sepolia: 11155111,
  polkadot_mainnet: 1,     // Mainnet ID
};