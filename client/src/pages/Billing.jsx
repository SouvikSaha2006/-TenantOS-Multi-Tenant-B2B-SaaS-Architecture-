import { useTenant } from '../context/TenantContext';

export default function Billing() {
  const { tenant } = useTenant();

  const usageStats = [
    { label: 'API Requests (This Month)', value: '12,480', limit: '50,000' },
    { label: 'Current Plan', value: 'Enterprise Metered', limit: 'Stripe Sync Pending' },
    { label: 'Estimated Usage Cost', value: '$24.96', limit: '$0.002 / request' },
  ];

  return (
    <div>
      <h2 style={{ marginTop: 0, color: 'var(--brand-primary)' }}>
        Metered Billing — {tenant?.name}
      </h2>
      <p style={{ color: 'var(--brand-muted)', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
        Sample UI preview (live Stripe usage sync will connect once backend billing API is merged).
      </p>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: '1rem',
      }}>
        {usageStats.map((item) => (
          <div
            key={item.label}
            style={{
              background: 'var(--brand-surface)',
              border: '1px solid var(--brand-border)',
              borderRadius: '10px',
              padding: '1.25rem',
            }}
          >
            <div style={{ fontSize: '0.82rem', color: 'var(--brand-muted)' }}>{item.label}</div>
            <div style={{ fontSize: '1.5rem', fontWeight: '700', margin: '0.4rem 0', color: 'var(--brand-primary)' }}>
              {item.value}
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--brand-muted)' }}>{item.limit}</div>
          </div>
        ))}
      </div>
    </div>
  );
}