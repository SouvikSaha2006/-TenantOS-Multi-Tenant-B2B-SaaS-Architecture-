import { useTenant } from '../context/TenantContext';
import { useAuth } from '../context/AuthContext';
import { AVAILABLE_ROLES } from '../utils/permissions';

export default function Dashboard() {
  const { tenant } = useTenant();
  const { user, switchRole } = useAuth();

  return (
    <div>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1rem',
        marginBottom: '1.5rem',
      }}>
        <div>
          <h2 style={{ margin: 0, color: 'var(--brand-primary)' }}>
            {tenant?.name} Dashboard
          </h2>
          <p style={{ margin: '0.25rem 0 0', color: 'var(--brand-muted)', fontSize: '0.9rem' }}>
            Active Workspace: {tenant?.subdomain}
          </p>
        </div>

        {/* Demo ke liye instant role switcher (sidebar links turant hide/show honge) */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ fontSize: '0.85rem', color: 'var(--brand-muted)' }}>Test Role:</span>
          <select
            value={user?.role || 'Viewer'}
            onChange={(e) => switchRole(e.target.value)}
            style={{
              padding: '0.45rem 0.65rem',
              borderRadius: '6px',
              border: '1px solid var(--brand-border)',
              background: '#fff',
            }}
          >
            {AVAILABLE_ROLES.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </div>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: '1rem',
      }}>
        {[
          { label: 'Active Role', value: user?.role },
          { label: 'Granted Permissions', value: user?.permissions?.length || 0 },
          { label: 'Tenant Isolation', value: 'Active' },
        ].map((card) => (
          <div
            key={card.label}
            style={{
              background: 'var(--brand-surface)',
              border: '1px solid var(--brand-border)',
              borderRadius: '10px',
              padding: '1.25rem',
            }}
          >
            <div style={{ fontSize: '0.82rem', color: 'var(--brand-muted)' }}>{card.label}</div>
            <div style={{ fontSize: '1.5rem', fontWeight: '700', marginTop: '0.35rem', color: 'var(--brand-primary)' }}>
              {card.value}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}