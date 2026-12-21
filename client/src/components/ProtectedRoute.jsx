import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ permission, children }) {
  const { isAuthenticated, hasPermission } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (permission && !hasPermission(permission)) {
    return (
      <div style={{ padding: '2rem' }}>
        <div style={{
          background: 'var(--brand-surface)',
          border: '1px solid var(--brand-border)',
          borderRadius: '10px',
          padding: '1.5rem',
          maxWidth: '480px',
        }}>
          <h3 style={{ color: '#dc2626', marginTop: 0 }}>Access Denied</h3>
          <p style={{ color: 'var(--brand-muted)', marginBottom: 0 }}>
            Aapke current role ke paas <code>{permission}</code> permission nahi hai.
          </p>
        </div>
      </div>
    );
  }

  return children;
}