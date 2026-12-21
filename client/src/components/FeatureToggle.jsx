export default function FeatureToggle({ checked, onChange, label, disabled = false }) {
  return (
    <label style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: '0.5rem',
      cursor: disabled ? 'not-allowed' : 'pointer',
      opacity: disabled ? 0.6 : 1,
      userSelect: 'none',
    }}>
      <span
        onClick={(e) => {
          e.preventDefault();
          if (!disabled) onChange();
        }}
        style={{
          width: '40px',
          height: '22px',
          borderRadius: '999px',
          backgroundColor: checked ? 'var(--brand-primary)' : '#cbd5e1',
          position: 'relative',
          transition: 'background-color 0.2s ease',
          display: 'inline-block',
        }}
      >
        <span style={{
          width: '16px',
          height: '16px',
          borderRadius: '50%',
          backgroundColor: '#fff',
          position: 'absolute',
          top: '3px',
          left: checked ? '21px' : '3px',
          transition: 'left 0.2s ease',
          boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
        }} />
      </span>
      {label && <span style={{ fontSize: '0.85rem', color: 'var(--brand-text)' }}>{label}</span>}
    </label>
  );
}