import { useEffect, useState, useRef } from 'react';
import { getAllAssetsSymbols } from '@paraspell/sdk';
import type { ChainOption, TokenInfo } from '../../types';

// Pre EVM si sem vložíme tie defaulty, čo si mal v EtAssetSelect.tsx
const EVM_PRESETS = [
  { symbol: 'ETH', name: 'Native ETH', address: '0x0000000000000000000000000000000000000000' },
  { symbol: 'WETH', name: 'Wrapped Ether', address: '0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14' }, // Sepolia
  { symbol: 'USDC', name: 'USDC', address: '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238' },       // Sepolia
];

type Props = {
  chain: ChainOption | null;
  selectedToken: TokenInfo | null;
  onSelect: (token: TokenInfo) => void;
};

export default function AssetSelector({ chain, selectedToken, onSelect }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [options, setOptions] = useState<Partial<TokenInfo>[]>([]);
  const [query, setQuery] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);

  // 1. Načítanie možností na základe vybranej siete
 // 1. Načítanie možností na základe vybranej siete
  useEffect(() => {
    setQuery('');
    setOptions([]);
    
    if (!chain) return;

    const fetchAssets = async () => {
      setLoading(true);
      try {
        if (chain.kind === 'evm') {
          setOptions(EVM_PRESETS.map(p => ({
            ...p,
            chainId: chain.chainId,
            decimals: 18,
            origin: 'evm'
          })));
        } else {
          // --- OPRAVA LOGIKY PRE SUBSTRATE ---
          
          // Zistíme správny názov pre ParaSpell funkciu
          // Ak je to ParaSpellChainOption, má 'chainName'. Ak Snowbridge, použijeme label (alebo mapovanie)
          const sdkChainName = 'chainName' in chain ? chain.chainName : chain.label;

          // Zistíme ID parachainu bezpečne
          const pId = 'parachainId' in chain ? chain.parachainId : 0;

          // Volanie SDK
          const symbols = await getAllAssetsSymbols(sdkChainName as any);
          
          setOptions(symbols.map(s => ({
            symbol: s,
            name: s,
            origin: 'parachain',
            chainId: pId, // Tu už TypeScript nebude kričať
            decimals: 10 
          })));
        }
      } catch (e) {
        console.error("Failed to fetch assets", e);
      } finally {
        setLoading(false);
      }
    };

    fetchAssets();
  }, [chain]);


  // 2. Update inputu pri zmene selekcie
  useEffect(() => {
    if (selectedToken) setQuery(selectedToken.symbol);
  }, [selectedToken]);

  // 3. Zatváranie
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (partialToken: any) => {
    // Doplníme chýbajúce info aby to sedelo do typu TokenInfo
    const fullToken: TokenInfo = {
      name: partialToken.name || partialToken.symbol,
      symbol: partialToken.symbol,
      decimals: partialToken.decimals || 18,
      address: partialToken.address || '0x0', // Pre Substrate to môže byť ID, doriešime neskôr
      chainId: chain?.kind === 'evm' ? (chain as any).chainId : (chain as any).parachainId,
      origin: chain?.kind === 'evm' ? 'evm' : 'parachain',
      parachainId: chain?.kind !== 'evm' ? (chain as any).parachainId : undefined
    };

    onSelect(fullToken);
    setIsOpen(false);
  };

  return (
    <div className="combo-wrapper" style={{ marginBottom: '1rem' }}>
      <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', opacity: 0.8 }}>Select Asset</label>
      
      <div className="combo" ref={wrapperRef}>
        <input
          className="input"
          value={query}
          placeholder={chain ? (loading ? 'Loading assets...' : 'Select token...') : 'Select chain first'}
          disabled={!chain || loading}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onClick={() => !loading && chain && setIsOpen(true)}
        />

        {isOpen && options.length > 0 && (
          <ul className="combo-list">
             {options
                .filter(o => o.symbol?.toLowerCase().includes(query.toLowerCase()))
                .map((opt, i) => (
                  <li key={i}>
                    <button type="button" onClick={() => handleSelect(opt)}>
                      <strong>{opt.symbol}</strong> 
                      <span style={{ opacity: 0.6, marginLeft: '8px', fontSize: '0.9em' }}>{opt.name}</span>
                    </button>
                  </li>
             ))}
          </ul>
        )}
      </div>
    </div>
  );
}