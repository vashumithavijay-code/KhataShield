import { AlertTriangle, CheckCircle2, Info, ShieldAlert } from 'lucide-react';
import { RiskBadge } from './RiskBadge';

const getBarColor = (category) => {
  switch ((category || '').toLowerCase()) {
    case 'low':
      return '#10b981';
    case 'moderate':
      return '#f59e0b';
    case 'high':
      return '#f97316';
    case 'critical':
      return '#ef4444';
    default:
      return '#14b8a6';
  }
};

export const RiskMeterCard = ({ riskAssessment }) => {
  if (!riskAssessment) return null;

  const {
    riskScore,
    riskCategory,
    reasons = [],
    warnings = [],
    recommendations = [],
    scoreBreakdown = [],
    disclaimer,
  } = riskAssessment;

  const meterColor = getBarColor(riskCategory);

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div className="card-header" style={{ marginBottom: 0 }}>
        <div>
          <h3 className="card-title">Transparent Risk Assessment</h3>
          <p className="text-muted text-sm" style={{ margin: '0.2rem 0 0' }}>
            Rule-based borrowing risk breakdown out of 100
          </p>
        </div>
        <RiskBadge category={riskCategory} score={riskScore} />
      </div>

      {/* Overall Risk Meter */}
      <div className="surface-tile">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            marginBottom: '0.55rem',
          }}
        >
          <span style={{ fontWeight: 800, fontSize: '1.85rem', color: meterColor }}>
            {riskScore}
            <span style={{ fontSize: '0.95rem', color: 'var(--text-muted)', fontWeight: 500 }}>
              {' '}
              / 100
            </span>
          </span>
          <span style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
            {riskCategory} Risk Level
          </span>
        </div>
        <div
          style={{
            height: 10,
            borderRadius: '999px',
            backgroundColor: 'rgba(148, 163, 184, 0.16)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: `${Math.min(100, Math.max(2, riskScore))}%`,
              height: '100%',
              backgroundColor: meterColor,
              transition: 'width 0.3s ease',
            }}
          />
        </div>
      </div>

      {/* Score Factor Breakdown */}
      {scoreBreakdown.length > 0 && (
        <div>
          <h4 style={{ margin: '0 0 0.75rem', fontSize: '0.92rem', color: 'var(--text-primary)' }}>
            Score Breakdown by Factor
          </h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {scoreBreakdown.map((item) => {
              const pct = item.maxPoints > 0 ? (item.points / item.maxPoints) * 100 : 0;
              return (
                <div key={item.factor}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.83rem',
                      marginBottom: '0.28rem',
                    }}
                  >
                    <span className="fw-600 text-secondary">{item.factor}</span>
                    <span className="text-muted">
                      {item.points} / {item.maxPoints} pts
                    </span>
                  </div>
                  <div
                    style={{
                      height: 6,
                      borderRadius: '999px',
                      backgroundColor: 'rgba(148, 163, 184, 0.14)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: `${pct}%`,
                        height: '100%',
                        backgroundColor: pct >= 70 ? '#ef4444' : pct >= 40 ? '#f59e0b' : '#14b8a6',
                      }}
                    />
                  </div>
                  <div className="text-xs text-muted" style={{ marginTop: '0.22rem' }}>
                    {item.detail}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Warnings */}
      {warnings.length > 0 && (
        <div
          style={{
            padding: '0.95rem 1rem',
            borderRadius: '10px',
            backgroundColor: 'var(--red-glow)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              fontWeight: 700,
              color: 'var(--red-400)',
              marginBottom: '0.45rem',
              fontSize: '0.9rem',
            }}
          >
            <ShieldAlert size={17} />
            <span>Unfavorable Term Warnings</span>
          </div>
          <ul style={{ margin: 0, paddingLeft: '1.15rem', color: '#fecaca', fontSize: '0.87rem' }}>
            {warnings.map((warn, idx) => (
              <li key={idx} style={{ marginBottom: '0.25rem' }}>
                {warn}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Reasons & Recommendations */}
      <div className="two-col-grid">
        <div>
          <h4
            style={{
              margin: '0 0 0.5rem',
              fontSize: '0.9rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              color: 'var(--text-primary)',
            }}
          >
            <AlertTriangle size={16} color="#fbbf24" />
            Key Risk Reasons
          </h4>
          <ul style={{ margin: 0, paddingLeft: '1.1rem', fontSize: '0.87rem', color: 'var(--text-secondary)' }}>
            {reasons.map((reason, idx) => (
              <li key={idx} style={{ marginBottom: '0.35rem' }}>
                {reason}
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4
            style={{
              margin: '0 0 0.5rem',
              fontSize: '0.9rem',
              display: 'flex',
              alignItems: 'center',
              gap: '0.4rem',
              color: 'var(--text-primary)',
            }}
          >
            <CheckCircle2 size={16} color="#34d399" />
            Actionable Recommendations
          </h4>
          <ul style={{ margin: 0, paddingLeft: '1.1rem', fontSize: '0.87rem', color: 'var(--text-secondary)' }}>
            {recommendations.map((rec, idx) => (
              <li key={idx} style={{ marginBottom: '0.35rem' }}>
                {rec}
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Educational Disclaimer */}
      {disclaimer && (
        <div className="alert alert-info" style={{ fontSize: '0.8rem' }}>
          <Info size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
          <span>{disclaimer}</span>
        </div>
      )}
    </div>
  );
};
