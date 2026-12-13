import { ShieldCheck } from 'lucide-react';

export const BrandLogo = ({ collapsed = false, size = 'md' }) => {
  const iconSize = size === 'sm' ? 19 : 22;
  const fontSize = size === 'sm' ? '1.05rem' : '1.22rem';

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '0.6rem',
        fontWeight: 800,
        fontSize,
        letterSpacing: '-0.025em',
        color: 'var(--text-primary)',
      }}
    >
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: size === 'sm' ? 32 : 36,
          height: size === 'sm' ? 32 : 36,
          borderRadius: '10px',
          background: 'linear-gradient(135deg, var(--teal-500) 0%, var(--emerald-600) 100%)',
          color: '#031512',
          flexShrink: 0,
          boxShadow: '0 4px 12px rgba(20, 184, 166, 0.35)',
        }}
      >
        <ShieldCheck size={iconSize} strokeWidth={2.4} />
      </span>
      {!collapsed && (
        <span>
          Khata<span style={{ color: 'var(--teal-400)' }}>Shield</span>
        </span>
      )}
    </span>
  );
};
