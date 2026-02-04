import { useState, useEffect, useCallback } from 'react';
import { ethers, Contract } from 'ethers';
import { getBalance, getAssetDecimals } from '@paraspell/sdk'; // <--- Pridané getAssetDecimals
import type { ChainOption, TokenInfo } from '../types';
import { EVM_RPC } from '../constants/endpoints';
import { formatAmount } from '../utils/format'; // <--- Naša nová utilita

const ERC20_ABI = [
  "function balanceOf(address owner) view returns (uint256)",
  "function decimals() view returns (uint8)"
];

export function useTokenBalance(
  chain: ChainOption | null,
  token: TokenInfo | null,
  address: string
) {
  const [balance, setBalance] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchBalance = useCallback(async () => {
    if (!chain || !token || !address) return;

    setLoading(true);
    setError(null);
    setBalance(null);

    try {
      // --- A) EVM LOGIKA ---
      if (chain.kind === 'evm') {
        const rpcUrl = EVM_RPC['paseo_sepolia']; 
        const provider = new ethers.JsonRpcProvider(rpcUrl);

        if (!ethers.isAddress(address)) throw new Error('Invalid EVM address');

        let rawBalance: bigint;
        let decimals = 18; // Default pre ETH

        if (token.address === ethers.ZeroAddress || token.address === '0x0000000000000000000000000000000000000000') {
          rawBalance = await provider.getBalance(address);
        } else {
          const contract = new Contract(token.address, ERC20_ABI, provider);
          // Paralelne stiahneme balance aj decimals (pre istotu)
          const [bal, dec] = await Promise.all([
            contract.balanceOf(address),
            contract.decimals().catch(() => 18) // Fallback ak zlyhá
          ]);
          rawBalance = bal;
          decimals = Number(dec);
        }

        // Použijeme našu formátovaciu funkciu
        setBalance(formatAmount(rawBalance, decimals));
      } 
      
      // --- B) SUBSTRATE / PARASPELL LOGIKA ---
      else {
        // 1. Zistíme skutočné decimals pre tento token na tejto sieti
        // (ParaSpell to vie zistiť dynamicky)
        let decimals = 10; // Fallback
        try {
            // Pozor: getAssetDecimals môže vrátiť číslo alebo null
            const decimalsResult = await getAssetDecimals(
                chain.label as any, 
                token.symbol
            );
            if (decimalsResult) decimals = decimalsResult;
        } catch (e) {
            console.warn("Failed to fetch decimals, using default 10", e);
        }

        // 2. Zistíme balance (vráti BigInt alebo string number)
        const balanceRaw = await getBalance({
          address: address.trim(),
          chain: chain.label as any,
          currency: { symbol: token.symbol }
        });

        // 3. Naformátujeme to pekne ľudsky
        setBalance(formatAmount(BigInt(balanceRaw), decimals));
      }

    } catch (err: any) {
      console.error("Balance check error:", err);
      setError('Failed to fetch balance');
    } finally {
      setLoading(false);
    }
  }, [chain, token, address]);

  useEffect(() => {
    if (address && chain && token) {
      fetchBalance();
    }
  }, [fetchBalance]);

  return { balance, loading, error, refetch: fetchBalance };
}