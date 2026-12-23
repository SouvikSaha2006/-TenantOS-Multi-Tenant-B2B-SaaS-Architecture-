import { useState } from 'react';
import { useTenant } from '../context/TenantContext';

export default function Login() {
  const { tenant } = useTenant();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    console.log('Login attempt for tenant:', tenant?.subdomain, { email });
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'grid',
      placeItems: 'center',
      padding: '1rem'
    }}>
      <div style={{
        background: 'var(--brand-surface)',
        padding: '2rem',
        borderRadius: '12px',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
        width: '100%',
        maxWidth: '400px',
        borderTop: '4px solid var(--brand-primary)'
      }}>
        {tenant?.branding?.logoUrl && (
          <img
            src={tenant.branding.logoUrl}
            alt={tenant.name}
            style={{ height: '42px', marginBottom: '1rem', objectFit: 'contain' }}
          />
        )}

        <h2 style={{ margin: '0 0 0.25rem', color: 'var(--brand-primary)' }}>
          {tenant?.name || 'TenantOS'} Login
        </h2>
        <p style={{ margin: '0 0 1.5rem', fontSize: '0.9rem', color: 'var(--brand-muted)' }}>
          Workspace: {tenant?.subdomain}
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '1rem' }}>
          <input
            type="email"
            placeholder="Work email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            style={{
              padding: '0.75rem',
              borderRadius: '6px',
              border: '1px solid var(--brand-border)'
            }}
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            style={{
              padding: '0.75rem',
              borderRadius: '6px',
              border: '1px solid var(--brand-border)'
            }}
          />
          <button
            type="submit"
            style={{
              padding: '0.75rem',
              backgroundColor: 'var(--brand-primary)',
              color: '#fff',
              border: 'none',
              borderRadius: '6px',
              fontWeight: '600',
              cursor: 'pointer'
            }}
          >
            Sign In
          </button>
        </form>
      </div>
    </div>
  );
}