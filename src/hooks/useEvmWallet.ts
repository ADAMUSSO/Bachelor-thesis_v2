// src/hooks/useEvmWallet.ts
import { useState, useEffect } from 'react';
import { BrowserProvider, JsonRpcSigner } from 'ethers';


export function useEvmWallet() {
  const [account, setAccount] = useState<string | null>(null);
  const [signer, setSigner] = useState<JsonRpcSigner | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);


  

  // Funkcia na pripojenie
  const connect = async () => {
    if (!window.ethereum) {
      alert("Nainštaluj si MetaMask!");
      return;
    }
    
    setIsConnecting(true);
    try {
      const provider = new BrowserProvider(window.ethereum);
      const accounts = await provider.send("eth_requestAccounts", []);
      const newSigner = await provider.getSigner();
      const network = await provider.getNetwork();

      setAccount(accounts[0]);
      setSigner(newSigner);
      setChainId(Number(network.chainId));
    } catch (error) {
      console.error("Failed to connect EVM wallet:", error);
    } finally {
      setIsConnecting(false);
    }
  };

  // Sledovanie zmien (ak user prepne sieť v MetaMasku)
  useEffect(() => {
    if (window.ethereum) {
      const handleAccountsChanged = (accounts: string[]) => {
        setAccount(accounts.length > 0 ? accounts[0] : null);
        if (accounts.length === 0) setSigner(null);
      };

      const handleChainChanged = (chainIdHex: string) => {
        setChainId(parseInt(chainIdHex, 16));
        // Po zmene siete treba reloadnut signera, idealne reload stránky
        window.location.reload(); 
      };

      window.ethereum.on('accountsChanged', handleAccountsChanged);
      window.ethereum.on('chainChanged', handleChainChanged);

      return () => {
        window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
        window.ethereum.removeListener('chainChanged', handleChainChanged);
      };
    }
  }, []);


  

  return { account, signer, chainId, isConnecting, connect };
}