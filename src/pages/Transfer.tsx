// src/pages/Transfer.tsx
import React, { useState, useEffect, useRef } from 'react';
import { useEvmWallet } from '../hooks/useEvmWallet';
import { useSubstrateWallet } from '../hooks/useSubstrateWallet';

// Import services
import { 
  fetchAllChains, 
  fetchTokensForChain, 
  fetchAvailableDestinations, 
  filterTokensForDestination,
  getSnowbridgeEnv,
  setSnowbridgeEnv
} from '../services/chainServices'; 

import { findRoute } from '../features/transfer/logic/pathfinder';
import { useTransferExecutor } from '../features/transfer/hooks/useTransferExecutor';
import type { Chain, Token } from '../types/unified';

// --- COMPONENTS ---

const shortenAddress = (addr: string) => addr ? `${addr.slice(0, 6)}...${addr.slice(-4)}` : '';

const Toast = ({ message, onClose }: { message: string, onClose: () => void }) => {
  useEffect(() => { const t = setTimeout(onClose, 3000); return () => clearTimeout(t); }, [onClose]);
  return (
    <div className="toast">
      <div className="toast-content"><span className="toast-icon">✔</span><div><div className="toast-title">Connected</div><div className="toast-desc">{message}</div></div></div>
    </div>
  );
};

interface GlassDropdownProps {
  label: string;
  options: { value: string; label: string; isTestnet?: boolean }[]; 
  value: string | undefined;
  onChange: (val: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

const GlassDropdown: React.FC<GlassDropdownProps> = ({ label, options, value, onChange, placeholder, disabled }) => {
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) setIsOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedOption = options.find(o => o.value === value);

  return (
    <div className="combo-wrapper" ref={wrapperRef}>
      <label style={{ color: 'var(--text-muted)', display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem' }}>{label}</label>
      <div className="combo">
        <button className={`input combo-button ${disabled ? 'disabled' : ''}`} onClick={() => !disabled && setIsOpen(!isOpen)}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            {selectedOption ? selectedOption.label : (placeholder || "Select...")}
            {selectedOption?.isTestnet !== undefined && (
               <span style={{ fontSize: '0.65rem', padding: '2px 6px', borderRadius: '4px', marginLeft: '8px', fontWeight: 'bold', backgroundColor: selectedOption.isTestnet ? 'rgba(245, 158, 11, 0.15)' : 'rgba(16, 185, 129, 0.15)', color: selectedOption.isTestnet ? '#fbbf24' : '#34d399' }}>
                 {selectedOption.isTestnet ? 'TEST' : 'MAIN'}
               </span>
            )}
          </div>
          <span className="combo-arrow">▼</span>
        </button>
        {isOpen && !disabled && (
          <ul className="combo-list" style={{ maxHeight: '300px', overflowY: 'auto' }}>
            {options.map((opt) => (
              <li key={opt.value}>
                <button onClick={() => { onChange(opt.value); setIsOpen(false); }} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                  {opt.label}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

// --- MAIN PAGE ---

const TransferPage: React.FC = () => {
  // State
  const [snowbridgeEnv, setSnowbridgeEnvState] = useState(getSnowbridgeEnv());
  const [allChains, setAllChains] = useState<Chain[]>([]);
  const [availableDestChains, setAvailableDestChains] = useState<Chain[]>([]);
  const [sourceTokens, setSourceTokens] = useState<Token[]>([]);
  const [visibleTokens, setVisibleTokens] = useState<Token[]>([]);
  const [destTokens, setDestTokens] = useState<Token[]>([]);
  
  const [isLoadingChains, setIsLoadingChains] = useState(true);
  const [isLoadingTokens, setIsLoadingTokens] = useState(false);

  const [sourceChain, setSourceChain] = useState<Chain | null>(null);
  const [destChain, setDestChain] = useState<Chain | null>(null);
  const [sourceToken, setSourceToken] = useState<Token | null>(null);
  const [destToken, setDestToken] = useState<Token | null>(null);
  const [amount, setAmount] = useState<string>('');

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [route, setRoute] = useState<any | null>(null);
  const { executeRoute, status, currentStepIndex, error, reset } = useTransferExecutor();
   
 const { connect: connectEvm, account: evmAccount, signer: evmSigner } = useEvmWallet();
 const { connect: connectSub, selectedAccount: subAccount } = useSubstrateWallet();
 
  // 1. Init Chains with Error Handling
  useEffect(() => {
    setAllChains([]);
    setAvailableDestChains([]);
    setSourceTokens([]);
    setVisibleTokens([]);
    setDestTokens([]);
    setSourceChain(null);
    setDestChain(null);
    setSourceToken(null);
    setDestToken(null);
    const init = async () => {
      try {
        setIsLoadingChains(true);
        const chains = await fetchAllChains();
        setAllChains(chains);
        if (chains.length > 0) setSourceChain(chains[0]);
      } catch (e) {
        console.error("Critical Error Loading Chains:", e);
        alert("Failed to load chain data. Check console.");
      } finally {
        setIsLoadingChains(false);
      }
    };
    init();
  }, [snowbridgeEnv]);

  // 2. Load Destinations (FIX for .map error)
  useEffect(() => {
    const loadDests = async () => {
        const dests = await fetchAvailableDestinations(sourceChain);
        setAvailableDestChains(dests);
    };
    loadDests();
  }, [sourceChain]);

  // 3. Wallets Info
  useEffect(() => { if (evmAccount) setToastMessage(`EVM: ${shortenAddress(evmAccount)}`); }, [evmAccount]);
  useEffect(() => { if (subAccount) setToastMessage(`Polkadot: ${shortenAddress(subAccount.address)}`); }, [subAccount]);

  // 4. Load Tokens
  useEffect(() => {
    if (!sourceChain) return;
    const load = async () => {
      setIsLoadingTokens(true);
      const tokens = await fetchTokensForChain(sourceChain);
      setSourceTokens(tokens);
      
      const filtered = filterTokensForDestination(tokens, destChain);
      setVisibleTokens(filtered);
      setSourceToken(filtered[0] || null);
      setIsLoadingTokens(false);
    };
    load();
  }, [sourceChain]); 

  // 5. Refilter on Dest Change
  useEffect(() => {
    if (sourceTokens.length === 0) return;
    const filtered = filterTokensForDestination(sourceTokens, destChain);
    setVisibleTokens(filtered);
    if (sourceToken && !filtered.find(t => t.symbol === sourceToken.symbol)) {
        setSourceToken(filtered[0] || null);
    }
  }, [destChain, sourceTokens]); // Added sourceTokens dependency

  // 6. Load Dest Tokens Info
  useEffect(() => {
    if (!destChain) { setDestTokens([]); setDestToken(null); return; }
    const load = async () => {
      const tokens = await fetchTokensForChain(destChain);
      setDestTokens(tokens);
      setDestToken(tokens[0] || null);
    };
    load();
  }, [destChain]);

  // 7. Route Finder
  useEffect(() => {
    const calculateRoute = async () => {
      if (sourceChain && destChain && sourceToken && destToken && amount) {
        const sender = sourceChain.type === 'evm' ? evmAccount : subAccount?.address;
        // @ts-ignore
        const r = await findRoute(sourceChain, destChain, sourceToken, destToken, amount, sender);
        setRoute(r);
        if (status === 'completed' || status === 'failed') reset();
      } else {
        setRoute(null);
      }
    };
    calculateRoute();
  }, [sourceChain, destChain, sourceToken, destToken, amount, evmAccount, subAccount]);

  const handleSwap = async () => {
  if (!route || !sourceChain || !destChain) return;

  const recipient = destChain.type === 'evm' ? evmAccount : subAccount?.address;
  if (!recipient) { alert("Connect destination wallet first!"); return; }

  await executeRoute(route, recipient, {
    evmSigner,
    substrateAccount: subAccount,
  });
};


  const sourceOptions = allChains.map(c => ({ value: c.uniqueId, label: c.name, isTestnet: c.isTestnet }));
  const destOptions = availableDestChains.map(c => ({ value: c.uniqueId, label: c.name, isTestnet: c.isTestnet }));
  const tokenOptions = visibleTokens.map(t => ({ value: t.symbol, label: t.symbol }));

  return (
    <div className="page-container">
      <h1 className="page-title">Unified Bridge</h1>
      <div className="panel">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Snowbridge Environment</div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              className="submit-btn"
              style={{ background: snowbridgeEnv === 'paseo_sepolia' ? '#f59e0b' : '#1f2937', padding: '0.4rem 0.8rem' }}
              onClick={() => { setSnowbridgeEnv('paseo_sepolia'); setSnowbridgeEnvState('paseo_sepolia'); }}
            >
              Testnet
            </button>
            <button
              className="submit-btn"
              style={{ background: snowbridgeEnv === 'polkadot_mainnet' ? '#10b981' : '#1f2937', padding: '0.4rem 0.8rem' }}
              onClick={() => { setSnowbridgeEnv('polkadot_mainnet'); setSnowbridgeEnvState('polkadot_mainnet'); }}
            >
              Mainnet
            </button>
          </div>
        </div>
        {isLoadingChains ? (
          <div className="loading-wrapper"><span className="loading-dots">Loading chains...</span></div>
        ) : (
          <>
            <GlassDropdown label="From Chain" options={sourceOptions} value={sourceChain?.uniqueId} onChange={(val) => { const c = allChains.find(x => x.uniqueId === val); setSourceChain(c || null); setDestChain(null); }} />
            
            <div className="input-grid">
              <GlassDropdown label="Token" options={tokenOptions} value={sourceToken?.symbol} onChange={(val) => setSourceToken(visibleTokens.find(t => t.symbol === val) || null)} placeholder={isLoadingTokens ? "Loading..." : "Select"} />
              <div className="combo-wrapper">
                <label style={{ color: 'var(--text-muted)', display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem' }}>Amount</label>
                <input type="number" className="input" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} />
              </div>
            </div>

            <div className="transfer-arrow">↓</div>

            <GlassDropdown label="To Destination" options={destOptions} value={destChain?.uniqueId} placeholder="Select Target" onChange={(val) => { const c = allChains.find(x => x.uniqueId === val); setDestChain(c || null); }} disabled={!sourceChain} />

            {destToken && <div className="dest-token-info">Receive: <span className="dest-token-highlight">{destToken.symbol}</span> on {destChain?.name}</div>}

            {route && status === 'idle' && (
              <div className="route-card">
                <h3 className="route-header">Route Plan ({route.steps.length} Hops)</h3>
                <div className="step-list">
                  {route.steps.map((step: any, idx: number) => (
                    <div key={step.id} className="step-row">
                      <div className="step-number">{idx + 1}</div>
                      <div className="step-details"><div className="step-label">{step.label}</div><div className="step-provider">Via {step.provider}</div></div>
                    </div>
                  ))}
                </div>
              </div>
            )}

             {(status === 'running' || status === 'completed') && route && (
               <div className="execution-card">
                 {route.steps.map((step: any, idx: number) => (
                   <div key={step.id} className={`execution-row ${idx === currentStepIndex && status === 'running' ? 'active' : (idx < currentStepIndex || status === 'completed' ? 'done' : 'pending')}`}>
                     <div className={`status-indicator`}>{idx < currentStepIndex || status === 'completed' ? '✓' : idx + 1}</div>
                     <span>{step.label}</span>
                   </div>
                 ))}
               </div>
            )}

            {status === 'failed' && <div className="error-box">⚠ {error || "Transaction failed"} <button onClick={reset} className="retry-btn">Try Again</button></div>}

            <div style={{ marginTop: '2rem' }}>
              {(!evmAccount && sourceChain?.type === 'evm') ? (
                <button onClick={connectEvm} className="submit-btn" style={{ background: '#3b82f6' }}>Connect MetaMask</button>
              ) : (!subAccount && (sourceChain?.type === 'substrate' || destChain?.type === 'substrate')) ? (
                <button onClick={connectSub} className="submit-btn" style={{ background: '#e11d48' }}>Connect Polkadot Wallet</button>
              ) : (
                <button onClick={handleSwap} disabled={status === 'running' || !route || !amount} className="submit-btn">
                  {status === 'running' ? 'Processing...' : `Swap & Bridge`}
                </button>
              )}
            </div>
          </>
        )}
      </div>
      {toastMessage && <Toast message={toastMessage} onClose={() => setToastMessage(null)} />}
    </div>
  );
};

export default TransferPage;
