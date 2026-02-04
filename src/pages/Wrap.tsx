import { useState } from 'react';
import { useEvmWallet } from '../hooks/useEvmWallet';
import { wrapETH } from '../eth/wrap_eth';
import { unwrapETH } from '../eth/unwrap_eth';

export default function Wrap() {
  const [amount, setAmount] = useState('');
  const [mode, setMode] = useState<'wrap' | 'unwrap'>('wrap');
  const [txHash, setTxHash] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 1. Použijeme náš globálny hook
  const { account, signer, connect, isConnecting } = useEvmWallet();

  const handleAction = async () => {
    setError(null);
    setTxHash(null);

    if (!amount || parseFloat(amount) <= 0) {
      setError('Please enter a valid amount');
      return;
    }

    if (!signer) {
      setError('Wallet not connected');
      return;
    }

    setLoading(true);
    try {
      let hash;
      if (mode === 'wrap') {
        hash = await wrapETH(amount, signer);
      } else {
        hash = await unwrapETH(amount, signer);
      }
      setTxHash(hash);
      setAmount(''); // Reset input po úspechu
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Transaction failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container">
      <h1 className="page-title">Wrap / Unwrap</h1>

      <div className="panel">
        
        {/* Toggle Mode */}
        <div className="toggle-wrapper">
          <div className="toggle">
            <button 
              className={mode === 'wrap' ? 'active' : ''} 
              onClick={() => setMode('wrap')}
            >
              ETH → WETH
            </button>
            <button 
              className={mode === 'unwrap' ? 'active' : ''} 
              onClick={() => setMode('unwrap')}
            >
              WETH → ETH
            </button>
          </div>
        </div>

        {/* Input */}
        <div style={{ marginBottom: '1.5rem' }}>
          <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', opacity: 0.8 }}>
            Amount ({mode === 'wrap' ? 'ETH' : 'WETH'})
          </label>
          <input
            type="number"
            className="input"
            placeholder="0.0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>

        {/* Action Button */}
        {!account ? (
          <button className="submit-btn" onClick={connect} disabled={isConnecting}>
            {isConnecting ? 'Connecting...' : 'Connect MetaMask'}
          </button>
        ) : (
          <button className="submit-btn" onClick={handleAction} disabled={loading}>
            {loading ? 'Processing...' : (mode === 'wrap' ? 'Wrap ETH' : 'Unwrap WETH')}
          </button>
        )}

        {/* Feedback Messages */}
        {error && (
          <div style={{ marginTop: '1.5rem', color: 'var(--danger)', textAlign: 'center' }}>
            ❌ {error}
          </div>
        )}

        {txHash && (
          <div style={{ marginTop: '1.5rem', background: 'rgba(74, 222, 128, 0.1)', padding: '1rem', borderRadius: '12px', wordBreak: 'break-all' }}>
            <div style={{ color: 'var(--success)', fontWeight: 'bold', marginBottom: '0.5rem' }}>Success!</div>
            <a 
              href={`https://sepolia.etherscan.io/tx/${txHash}`} 
              target="_blank" 
              rel="noreferrer"
              style={{ color: 'var(--brand)', textDecoration: 'none', fontSize: '0.9rem' }}
            >
              View on Etherscan ↗
            </a>
          </div>
        )}
      </div>
    </div>
  );
}