import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChainOption } from '../../types';

type Props = {
  label?: string;            // Napr. "Source Chain"
  value: ChainOption | null; // Aktuálne vybraná sieť
  options: ChainOption[];    // Zoznam sietí (z transferData.ts)
  onChange: (chain: ChainOption) => void;
  placeholder?: string;
  disabled?: boolean;
};

export default function ChainSelector({ 
  label, 
  value, 
  options, 
  onChange, 
  placeholder,
  disabled 
}: Props) {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Synchronizácia inputu s vybranou hodnotou
  useEffect(() => {
    setQuery(value ? value.label : '');
  }, [value]);

  // Zatvorenie pri kliku mimo
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        // Ak user niečo napísal ale nevybral, vrátime pôvodný label
        setQuery(value ? value.label : '');
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [value]);

  // Filtrovanie možností
  const filteredOptions = useMemo(() => {
    const q = query.toLowerCase().trim();
    if (!q) return options;
    return options.filter(opt => opt.label.toLowerCase().includes(q));
  }, [options, query]);

  const handleSelect = (option: ChainOption) => {
    onChange(option);
    setQuery(option.label);
    setIsOpen(false);
  };

  return (
    <div className="combo-wrapper" style={{ marginBottom: '1rem' }}>
      {label && <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.9rem', opacity: 0.8 }}>{label}</label>}
      
      <div className="combo" ref={wrapperRef}>
        <input
          className="input"
          value={query}
          disabled={disabled}
          placeholder={placeholder || 'Select chain...'}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => !disabled && setIsOpen(true)}
          onClick={() => !disabled && setIsOpen(true)}
        />
        
        {/* Šípka pre vizuálny efekt */}
        <span style={{ position: 'absolute', right: '15px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none', opacity: 0.5 }}>
          ▼
        </span>

        {isOpen && !disabled && (
          <ul className="combo-list">
            {filteredOptions.length === 0 ? (
              <li style={{ padding: '0.72rem 0.9rem', opacity: 0.5 }}>No chains found</li>
            ) : (
              filteredOptions.map((option) => (
                <li key={`${option.kind}-${option.label}`}>
                  <button type="button" onClick={() => handleSelect(option)}>
                    {option.label}
                    {/* Malý indikátor typu siete (EVM vs Parachain) */}
                    <span style={{ float: 'right', fontSize: '0.7em', opacity: 0.4, marginTop: '4px' }}>
                      {option.kind === 'evm' ? 'EVM' : 'DOT'}
                    </span>
                  </button>
                </li>
              ))
            )}
          </ul>
        )}
      </div>
    </div>
  );
}