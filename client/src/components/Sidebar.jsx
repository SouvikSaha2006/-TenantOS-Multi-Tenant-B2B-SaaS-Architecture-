import { NavLink, useNavigate } from 'react-router-dom';
import { useTenant } from '../context/TenantContext';
import { useAuth } from '../context/AuthContext';
import { PERMISSIONS } from '../utils/permissions';
import ProtectedElement from './ProtectedElement';

const linkStyle = ({ isActive }) => ({
  padding: '0.65rem 0.85rem',
  borderRadius: '8px',
  textDecoration: 'none',
  fontSize: '0.92rem',
  fontWeight: isActive ? '600' : '500',
  color: isActive ? '#fff' : 'var(--brand-text)',
  backgroundColor: isActive ? 'var(--brand-primary)' : 'transparent',
});

export default function Sidebar() {
  const { tenant } = useTenant();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <aside style={{
      width: '240px',
      minHeight: '100vh',
      backgroundColor: 'var(--brand-surface)',
      borderRight: '1px solid var(--brand-border)',
      padding: '1.25rem 1rem',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
    }}>
      <div>
        <div style={{ marginBottom: '1.75rem' }}>
          {tenant?.branding?.logoUrl && (
            <img
              src={tenant.branding.logoUrl}
              alt={tenant.name}
              style={{ height: '32px', marginBottom: '0.5rem', objectFit: 'contain' }}
            />
          )}
          <h3 style={{ margin: 0, color: 'var(--brand-primary)' }}>
            {tenant?.name || 'TenantOS'}
          </h3>
          <span style={{ fontSize: '0.78rem', color: 'var(--brand-muted)' }}>
            {tenant?.subdomain}
          </span>
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
          <NavLink to="/dashboard" style={linkStyle}>Dashboard</NavLink>

          <ProtectedElement permission={PERMISSIONS.MANAGE_ROLES}>
            <NavLink to="/roles" style={linkStyle}>Role Management</NavLink>
          </ProtectedElement>

          <ProtectedElement permission={PERMISSIONS.EDIT_BILLING}>
            <NavLink to="/billing" style={linkStyle}>Metered Billing</NavLink>
          </ProtectedElement>
        </nav>
      </div>

      <div style={{
        borderTop: '1px solid var(--brand-border)',
        paddingTop: '1rem',
        fontSize: '0.85rem',
      }}>
        <div style={{ fontWeight: '600' }}>{user?.email}</div>
        <div style={{ color: 'var(--brand-muted)', marginBottom: '0.75rem' }}>
          Role: {user?.role}
        </div>
        <button
          onClick={handleLogout}
          style={{
            width: '100%',
            padding: '0.55rem',
            borderRadius: '6px',
            border: '1px solid var(--brand-border)',
            background: '#fff',
            cursor: 'pointer',
            fontWeight: '500',
          }}
        >
          Logout
        </button>
      </div>
    </aside>
  );
}