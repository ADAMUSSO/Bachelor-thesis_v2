import { NavLink } from 'react-router-dom';
// CSS sa načíta globálne z index.css, ale pre špecifické header veci môžeme nechať inline alebo pridať do index.css
// Tu použijeme triedy definované v index.css (ak sme ich pridali) alebo jednoduchý štýl.

export default function Header() {
  return (
    <header style={{ padding: '1.5rem 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
      <div className="container" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        
        {/* Brand */}
        <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--brand)' }}>
          Turbo Exchange
        </div>

        {/* Navigation */}
        <nav style={{ display: 'flex', gap: '2rem' }}>
          <NavLink 
            to="/" 
            style={({ isActive }) => ({
              textDecoration: 'none',
              color: isActive ? 'var(--brand)' : 'var(--text)',
              fontWeight: 600,
              borderBottom: isActive ? '2px solid var(--brand)' : '2px solid transparent',
              paddingBottom: '4px',
              transition: 'all 0.2s'
            })}
          >
            Transfer
          </NavLink>

          <NavLink 
            to="/balance" 
            style={({ isActive }) => ({
              textDecoration: 'none',
              color: isActive ? 'var(--brand)' : 'var(--text)',
              fontWeight: 600,
              borderBottom: isActive ? '2px solid var(--brand)' : '2px solid transparent',
              paddingBottom: '4px',
              transition: 'all 0.2s'
            })}
          >
            Check Balance
          </NavLink>

          <NavLink 
            to="/wrap" 
            style={({ isActive }) => ({
              textDecoration: 'none',
              color: isActive ? 'var(--brand)' : 'var(--text)',
              fontWeight: 600,
              borderBottom: isActive ? '2px solid var(--brand)' : '2px solid transparent',
              paddingBottom: '4px',
              transition: 'all 0.2s'
            })}
          >
            Wrap
          </NavLink>
        </nav>
      </div>
    </header>
  );
}