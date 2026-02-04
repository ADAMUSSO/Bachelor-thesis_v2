import { useState, useCallback } from 'react';
// ZMENA: Importujeme priamo funkciu getRoutes (nie lifi objekt)
import { getRoutes } from '@lifi/sdk'; 
import type { Route } from '@lifi/sdk';
import type { ChainOption, TokenInfo } from '../types';
import { parseAmount } from '../utils/format';

export function useQuote() {
  const [quote, setQuote] = useState<Route | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getQuote = useCallback(async (
    fromChain: ChainOption | null,
    toChain: ChainOption | null,
    fromToken: TokenInfo | null,
    toToken: TokenInfo | null,
    amount: string,
    userAddress: string
  ) => {
    if (!fromChain || !toChain || !fromToken || !amount || parseFloat(amount) <= 0) {
      return;
    }

    setLoading(true);
    setError(null);
    setQuote(null);

    try {
      if (fromChain.kind === 'evm' && toChain.kind === 'evm') {
        const fromAmount = parseAmount(amount, fromToken.decimals).toString();

        // ZMENA: Voláme priamo getRoutes()
        const result = await getRoutes({
          fromChainId: fromChain.chainId,
          toChainId: toChain.chainId,
          fromTokenAddress: fromToken.address,
          toTokenAddress: toToken?.address || fromToken.address,
          fromAmount: fromAmount,
          fromAddress: userAddress || undefined,
          options: {
            slippage: 0.03,
            order: 'RECOMMENDED',
          }
        });

        if (result.routes.length > 0) {
          setQuote(result.routes[0]);
        } else {
          setError('LI.FI did not find any route.');
        }
      } else {
        setError('Cross-ecosystem routing coming soon.');
      }
    } catch (err: any) {
      console.error("Quote error:", err);
      setError(err.message || 'Failed to fetch quote.');
    } finally {
      setLoading(false);
    }
  }, []);

  const clearQuote = () => {
    setQuote(null);
    setError(null);
  };

  return { quote, loading, error, getQuote, clearQuote };
}