import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Video, LogOut, Activity } from 'lucide-react';
import { authService } from '../services/api';

interface NavbarProps {
  userName?: string;
}

const Navbar: React.FC<NavbarProps> = ({ userName = 'User' }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    authService.logout();
    navigate('/login');
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <nav className="glass-card" style={{
      margin: '1rem 1.5rem',
      borderRadius: 'var(--border-radius-md)',
      padding: '0.75rem 1.5rem',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      position: 'sticky',
      top: '1rem',
      zIndex: 100,
    }}>
      <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', textDecoration: 'none' }}>
        <div style={{
          background: 'linear-gradient(135deg, var(--color-primary), var(--color-secondary))',
          padding: '0.5rem',
          borderRadius: 'var(--border-radius-sm)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <Video size={20} color="#fff" />
        </div>
        <span className="gradient-text glow-text" style={{ fontSize: '1.25rem', fontWeight: 800 }}>
          VoxDub AI
        </span>
      </Link>

      <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem' }}>
        <Link 
          to="/" 
          style={{ 
            color: isActive('/') ? 'var(--text-primary)' : 'var(--text-secondary)',
            textDecoration: 'none',
            fontSize: '0.9rem',
            fontWeight: 500,
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem',
            transition: 'color var(--transition-fast)'
          }}
        >
          Dashboard
        </Link>
        
        <Link 
          to="/logs" 
          style={{ 
            color: isActive('/logs') ? 'var(--text-primary)' : 'var(--text-secondary)',
            textDecoration: 'none',
            fontSize: '0.9rem',
            fontWeight: 500,
            display: 'flex',
            alignItems: 'center',
            gap: '0.4rem',
            transition: 'color var(--transition-fast)'
          }}
        >
          <Activity size={15} />
          AI Logs & Metrics
        </Link>

        <div style={{ 
          width: '1px', 
          height: '20px', 
          background: 'rgba(255,255,255,0.1)' 
        }} />

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{
            width: '32px',
            height: '32px',
            borderRadius: '50%',
            background: 'rgba(255, 255, 255, 0.05)',
            border: '1px solid var(--border-color)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '0.85rem',
            fontWeight: 600,
            color: 'var(--color-primary)'
          }}>
            {userName.charAt(0).toUpperCase()}
          </div>
          <span style={{ fontSize: '0.9rem', color: 'var(--text-primary)', fontWeight: 500 }}>
            {userName}
          </span>
          <button 
            onClick={handleLogout} 
            className="btn btn-secondary" 
            style={{ 
              padding: '0.4rem 0.8rem', 
              fontSize: '0.85rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.3rem'
            }}
          >
            <LogOut size={14} />
            Logout
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
