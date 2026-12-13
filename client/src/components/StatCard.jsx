export const StatCard = ({ label, value, subtext, icon: Icon, tone = 'teal' }) => {
  const toneColors = {
    teal: { bg: 'var(--teal-glow)', fg: 'var(--teal-400)', border: 'rgba(20, 184, 166, 0.25)' },
    navy: { bg: 'rgba(56, 189, 248, 0.12)', fg: '#38bdf8', border: 'rgba(56, 189, 248, 0.24)' },
    emerald: { bg: 'var(--emerald-glow)', fg: 'var(--emerald-400)', border: 'rgba(16, 185, 129, 0.25)' },
    amber: { bg: 'var(--amber-glow)', fg: 'var(--amber-400)', border: 'rgba(245, 158, 11, 0.25)' },
    red: { bg: 'var(--red-glow)', fg: 'var(--red-400)', border: 'rgba(239, 68, 68, 0.28)' },
  };

  const palette = toneColors[tone] || toneColors.teal;

  return (
    <div
      role="region"
      aria-label={label}
      className="card card-interactive"
      style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '0.65rem',
        }}
      >
        <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--text-muted)' }}>
          {label}
        </span>
        {Icon && (
          <span
            style={{
              width: 36,
              height: 36,
              borderRadius: '10px',
              backgroundColor: palette.bg,
              color: palette.fg,
              border: `1px solid ${palette.border}`,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Icon size={18} />
          </span>
        )}
      </div>
      <div>
        <div
          style={{
            fontSize: '1.48rem',
            fontWeight: 800,
            letterSpacing: '-0.02em',
            color: 'var(--text-primary)',
          }}
        >
          {value}
        </div>
        {subtext && (
          <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '0.28rem' }}>
            {subtext}
          </div>
        )}
      </div>
    </div>
  );
};
