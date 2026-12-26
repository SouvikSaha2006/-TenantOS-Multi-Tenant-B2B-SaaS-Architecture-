import React from 'react';

const TenantNotFound = () => {
  const handleGoHome = () => {
    window.location.href = '/';
  };

  const handleGoBack = () => {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      window.location.href = '/';
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.badge}>404</div>
        <h1 style={styles.title}>Workspace Not Found</h1>
        <p style={styles.message}>
          The organization or subdomain you are trying to access does not exist
          or may have been moved. Please check the URL and try again.
        </p>
        <div style={styles.actions}>
          <button onClick={handleGoBack} style={styles.secondaryButton}>
            Go Back
          </button>
          <button onClick={handleGoHome} style={styles.primaryButton}>
            Back to Home
          </button>
        </div>
      </div>
    </div>
  );
};

const styles = {
  container: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f4f6f9',
    padding: '24px',
    fontFamily: 'system-ui, -apple-system, sans-serif',
  },
  card: {
    maxWidth: '460px',
    width: '100%',
    backgroundColor: '#ffffff',
    borderRadius: '12px',
    padding: '40px 32px',
    textAlign: 'center',
    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.08)',
  },
  badge: {
    display: 'inline-block',
    padding: '6px 14px',
    borderRadius: '999px',
    backgroundColor: '#fee2e2',
    color: '#b91c1c',
    fontSize: '14px',
    fontWeight: '600',
    marginBottom: '16px',
  },
  title: {
    margin: '0 0 12px',
    fontSize: '26px',
    fontWeight: '700',
    color: '#111827',
  },
  message: {
    margin: '0 0 28px',
    fontSize: '15px',
    lineHeight: '1.6',
    color: '#4b5563',
  },
  actions: {
    display: 'flex',
    gap: '12px',
    justifyContent: 'center',
    flexWrap: 'wrap',
  },
  primaryButton: {
    padding: '10px 20px',
    borderRadius: '8px',
    border: 'none',
    backgroundColor: '#2563eb',
    color: '#ffffff',
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer',
  },
  secondaryButton: {
    padding: '10px 20px',
    borderRadius: '8px',
    border: '1px solid #d1d5db',
    backgroundColor: '#ffffff',
    color: '#374151',
    fontSize: '14px',
    fontWeight: '600',
    cursor: 'pointer',
  },
};

export default TenantNotFound;
