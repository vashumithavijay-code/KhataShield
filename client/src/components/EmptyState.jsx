export const EmptyState = ({ icon: Icon, title, description, action }) => (
  <div
    className="card"
    style={{
      textAlign: 'center',
      padding: '3rem 1.5rem',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '0.75rem',
    }}
  >
    {Icon && (
      <div
        style={{
          width: 52,
          height: 52,
          borderRadius: '14px',
          backgroundColor: 'var(--teal-glow)',
          border: '1px solid rgba(20, 184, 166, 0.25)',
          color: 'var(--teal-400)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon size={26} />
      </div>
    )}
    <h3 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--text-primary)' }}>{title}</h3>
    <p
      style={{
        margin: 0,
        maxWidth: '440px',
        color: 'var(--text-muted)',
        fontSize: '0.92rem',
      }}
    >
      {description}
    </p>
    {action && <div style={{ marginTop: '0.5rem' }}>{action}</div>}
  </div>
);
