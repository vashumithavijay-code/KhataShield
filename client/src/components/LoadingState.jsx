export const LoadingState = ({ message = 'Loading data...' }) => (
  <div
    style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '3rem 1rem',
      gap: '0.85rem',
      color: 'var(--slate-500)',
    }}
  >
    <div className="spinner" aria-hidden="true" />
    <p style={{ margin: 0, fontSize: '0.92rem', fontWeight: 500 }}>{message}</p>
  </div>
);
