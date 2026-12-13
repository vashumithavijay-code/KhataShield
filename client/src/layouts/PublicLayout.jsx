import { Link } from 'react-router-dom';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../hooks/useAuth';

export const PublicLayout = ({ children }) => {
  const { isAuthenticated } = useAuth();

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header className="public-nav">
        <div className="container public-nav-inner">
          <Link to="/" aria-label="KhataShield Home">
            <BrandLogo />
          </Link>

          <nav className="public-nav-links" aria-label="Landing Navigation">
            <a href="/#problem">The Problem</a>
            <a href="/#how-it-works">How It Works</a>
            <a href="/#features">Features</a>
            <a href="/#why-khatashield">Why KhataShield</a>
          </nav>

          <div className="public-nav-actions">
            {isAuthenticated ? (
              <Link to="/dashboard" className="btn btn-primary btn-sm">
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-outline btn-sm">
                  Log In
                </Link>
                <Link to="/register" className="btn btn-primary btn-sm">
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main style={{ flex: 1 }}>{children}</main>

      <footer
        style={{
          backgroundColor: '#040812',
          color: 'var(--text-muted)',
          padding: '2.5rem 0',
          borderTop: '1px solid var(--border-subtle)',
        }}
      >
        <div
          className="container"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem',
          }}
        >
          <div>
            <BrandLogo size="sm" />
            <p style={{ margin: '0.45rem 0 0', fontSize: '0.84rem' }}>
              Smart Loan Intelligence &amp; Financial Risk Assessment Platform.
            </p>
          </div>
          <div style={{ fontSize: '0.82rem', textAlign: 'right' }}>
            <div>Educational loan analysis &amp; financial awareness platform.</div>
            <div>Not a legally certified credit or lending assessment.</div>
          </div>
        </div>
      </footer>
    </div>
  );
};
