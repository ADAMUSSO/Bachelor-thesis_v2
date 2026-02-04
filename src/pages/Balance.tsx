import { useState, useEffect } from 'react';
import { CHAINS } from '@paraspell/sdk'; // <--- ZMENA: Importujeme CHAINS (pole stringov)
import { useTokenBalance } from '../hooks/useTokenBalance';
import ChainSelector from '../components/common/ChainSelector';
import AssetSelector from '../components/common/AssetSelector';
import { EVM_CHAIN_ID } from '../constants/endpoints';
import type { ChainOption, TokenInfo } from '../types';

export default function Balance() {
  // --- 1. State pre zoznam sietí ---
  const [availableChains, setAvailableChains] = useState<ChainOption[]>([]);
  const [loadingChains, setLoadingChains] = useState(true);

  // --- 2. State pre výber ---
  const [selectedChain, setSelectedChain] = useState<ChainOption | null>(null);
  const [selectedToken, setSelectedToken] = useState<TokenInfo | null>(null);
  const [address, setAddress] = useState('');

  // --- 3. Hook na balance ---
  const { balance, loading, error, refetch } = useTokenBalance(
    selectedChain,
    selectedToken,
    address
  );

  // --- 4. Dynamické načítanie sietí ---
  useEffect(() => {
    // A) Definujeme statické EVM siete
    const evmChains: ChainOption[] = [
      { kind: 'evm', label: 'Sepolia Testnet', chainId: EVM_CHAIN_ID.paseo_sepolia },
      { kind: 'evm', label: 'Ethereum Mainnet', chainId: EVM_CHAIN_ID.polkadot_mainnet },
    ];

    // B) Dynamicky vytiahneme Polkadot siete z ParaSpell SDK
    // CHAINS je už pole stringov ['Acala', 'Astar', 'Polkadot', ...], takže netreba Object.keys()
    const polkadotChains: ChainOption[] = CHAINS.map((chainName) => ({
      kind: 'paraspell',     
      label: chainName,      
      chainName: chainName,  
    }));

    // C) Spojíme ich a zoradíme abecedne (okrem EVM, tie necháme hore)
    const sortedPolkadot = polkadotChains.sort((a, b) => a.label.localeCompare(b.label));
    
    setAvailableChains([...evmChains, ...sortedPolkadot]);
    setLoadingChains(false);
  }, []);

  const handleChainChange = (chain: ChainOption) => {
    setSelectedChain(chain);
    setSelectedToken(null);
  };

  return (
    <div className="page-container">
      <h1 className="page-title">Check Balance</h1>

      <div className="panel">
        
        {/* Výber Siete */}
        {loadingChains ? (
          <div className="loading-dots" style={{ marginBottom: '1rem' }}>Loading chains...</div>
        ) : (
          <ChainSelector
            label="Select Network"
            value={selectedChain}
            options={availableChains}
            onChange={handleChainChange}
            placeholder="Search chain (e.g. Polkadot, Acala...)"
          />
        )}

        {/* Výber Tokenu (Assetu) */}
        <AssetSelector
          chain={selectedChain}
          selectedToken={selectedToken}
          onSelect={setSelectedToken}
        />

        {/* Adresa Input */}
        <div className="combo-wrapper" style={{ marginBottom: '1.5rem' }}>
          <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', opacity: 0.8 }}>
            Wallet Address
          </label>
          <input
            className="input"
            style={{ width: '100%' }}
            placeholder={selectedChain?.kind === 'evm' ? "0x..." : "Address (5...)"}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
          />
        </div>

        {/* Výsledok */}
        <div style={{ minHeight: '80px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.3)', borderRadius: '12px', padding: '1rem' }}>
          {loading && <span className="loading-dots">Checking...</span>}
          
          {!loading && error && (
            <div style={{ color: 'var(--danger)', textAlign: 'center', fontSize: '0.9rem' }}>
              {error}
              <button 
                onClick={refetch} 
                style={{ display: 'block', margin: '0.5rem auto', background: 'transparent', border: '1px solid var(--danger)', color: 'var(--danger)', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer' }}
              >
                Retry
              </button>
            </div>
          )}

          {!loading && !error && balance !== null && (
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '0.9rem', opacity: 0.7 }}>Balance</div>
              <div style={{ fontSize: '1.8rem', fontWeight: 'bold', color: 'var(--success)' }}>
                {balance} <span style={{ fontSize: '1rem' }}>{selectedToken?.symbol}</span>
              </div>
            </div>
          )}

          {!loading && !error && balance === null && (
            <span style={{ opacity: 0.4 }}>Select chain, token and enter address</span>
          )}
        </div>

      </div>
    </div>
  );
}