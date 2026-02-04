// src/hooks/useSubstrateWallet.ts
import { useState } from 'react';
import { web3Enable, web3Accounts } from '@polkadot/extension-dapp';
import type { InjectedAccountWithMeta } from '@polkadot/extension-inject/types';

export function useSubstrateWallet() {
  const [accounts, setAccounts] = useState<InjectedAccountWithMeta[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<InjectedAccountWithMeta | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);

  const connect = async () => {
    setIsConnecting(true);
    try {
      // 1. Povolenie aplikácie v rozšírení
      const extensions = await web3Enable('My Bachelor Thesis App');
      
      if (extensions.length === 0) {
        alert("Nainštaluj si Polkadot.js alebo Talisman!");
        return;
      }

      // 2. Načítanie účtov
      const allAccounts = await web3Accounts();
      setAccounts(allAccounts);
      
      if (allAccounts.length > 0) {
        setSelectedAccount(allAccounts[0]); // Defaultne vyberieme prvý
      }
    } catch (error) {
      console.error("Polkadot connection failed:", error);
    } finally {
      setIsConnecting(false);
    }
  };

  return { accounts, selectedAccount, setSelectedAccount, connect, isConnecting };
}