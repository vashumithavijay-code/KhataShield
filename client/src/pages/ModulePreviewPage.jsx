import { Link } from 'react-router-dom';
import { ArrowRight, Clock, PlusCircle } from 'lucide-react';
import { DashboardLayout } from '../layouts/DashboardLayout';

export const ModulePreviewPage = ({
  title,
  description,
  plannedCapabilities = [],
  primaryAction = { to: '/loans', label: 'Go to My Loans' },
}) => (
  <DashboardLayout
    title={title}
    subtitle="Upcoming KhataShield module — navigation prepared for future release"
  >
    <div className="card" style={{ maxWidth: '760px', padding: '2rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '1rem' }}>
        <span className="badge badge-active">
          <Clock size={13} />
          <span>Planned Module (Pending Implementation)</span>
        </span>
      </div>

      <h2 style={{ margin: '0 0 0.65rem', fontSize: '1.45rem', color: 'var(--text-primary)' }}>
        {title}
      </h2>
      <p className="text-muted" style={{ margin: '0 0 1.5rem', fontSize: '0.96rem' }}>
        {description}
      </p>

      {plannedCapabilities.length > 0 && (
        <div className="surface-tile" style={{ marginBottom: '1.5rem' }}>
          <div className="fw-600" style={{ marginBottom: '0.6rem', fontSize: '0.9rem' }}>
            Planned Capabilities
          </div>
          <ul style={{ margin: 0, paddingLeft: '1.15rem', color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
            {plannedCapabilities.map((item) => (
              <li key={item} style={{ marginBottom: '0.35rem' }}>
                {item}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
        <Link to={primaryAction.to} className="btn btn-primary">
          <span>{primaryAction.label}</span>
          <ArrowRight size={16} />
        </Link>
        <Link to="/loans/new" className="btn btn-outline">
          <PlusCircle size={16} />
          <span>Add New Loan</span>
        </Link>
      </div>
    </div>
  </DashboardLayout>
);
