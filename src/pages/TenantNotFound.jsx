export default function TenantNotFound({ message }) {
  return (
    <div style={{
      minHeight: '100vh',
      display: 'grid',
      placeItems: 'center',
      padding: '1rem',
      textAlign: 'center'
    }}>
      <div style={{
        background: 'var(--brand-surface)',
        padding: '2rem',
        borderRadius: '12px',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
        maxWidth: '460px'
      }}>
        <h2 style={{ color: '#dc2626', marginTop: 0 }}>Workspace Not Found</h2>
        <p style={{ color: 'var(--brand-muted)', marginBottom: '1rem' }}>
          {message || 'Yeh tenant subdomain valid nahi hai ya abhi inactive hai.'}
        </p>
        <p style={{ fontSize: '0.85rem', color: 'var(--brand-muted)', margin: 0 }}>
          Example: <code>http://company-a.localhost:5173</code>
        </p>
      </div>
    </div>
  );
}