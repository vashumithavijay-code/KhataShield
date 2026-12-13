import { Link } from 'react-router-dom';
import { PublicLayout } from '../layouts/PublicLayout';

export const NotFoundPage = () => (
  <PublicLayout>
    <div
      className="container"
      style={{
        minHeight: 'calc(100vh - 200px)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        padding: '3rem 1rem',
      }}
    >
      <div style={{ fontSize: '3.25rem', fontWeight: 800, color: 'var(--teal-400)' }}>404</div>
      <h1 style={{ margin: '0.4rem 0', color: 'var(--text-primary)' }}>Page Not Found</h1>
      <p className="text-muted" style={{ maxWidth: '420px', marginBottom: '1.5rem' }}>
        The page you requested does not exist or has been moved.
      </p>
      <Link to="/" className="btn btn-primary">
        Return to KhataShield Home
      </Link>
    </div>
  </PublicLayout>
);
