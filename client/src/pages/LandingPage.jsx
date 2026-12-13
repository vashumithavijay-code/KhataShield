import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Calculator,
  CheckCircle2,
  FileText,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { PublicLayout } from '../layouts/PublicLayout';
import { useAuth } from '../hooks/useAuth';

export const LandingPage = () => {
  const { isAuthenticated } = useAuth();

  return (
    <PublicLayout>
      {/* Hero Section */}
      <section
        style={{
          padding: '4.5rem 0 5rem',
          borderBottom: '1px solid var(--border-subtle)',
        }}
      >
        <div
          className="container"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '2.5rem',
            alignItems: 'center',
          }}
        >
          <div>
            <span className="badge badge-active" style={{ marginBottom: '1.1rem', padding: '0.35rem 0.85rem' }}>
              <ShieldCheck size={14} />
              <span>Smart Loan Intelligence &amp; Risk Platform</span>
            </span>

            <h1
              style={{
                margin: '0 0 1rem',
                fontSize: 'clamp(2.1rem, 4.2vw, 3.1rem)',
                lineHeight: 1.12,
                fontWeight: 800,
                letterSpacing: '-0.03em',
                color: 'var(--text-primary)',
              }}
            >
              Know Your Loan Before It Owns You.
            </h1>

            <p
              style={{
                margin: '0 0 1.85rem',
                color: 'var(--text-secondary)',
                fontSize: '1.05rem',
                maxWidth: '540px',
              }}
            >
              KhataShield helps small shopkeepers, daily-wage earners, and borrowers uncover the
              real effective interest rate, daily repayment burden, hidden fees, and risk level
              behind informal and formal loans.
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem' }}>
              <Link
                to={isAuthenticated ? '/dashboard' : '/register'}
                className="btn btn-primary btn-lg"
              >
                <span>{isAuthenticated ? 'Open Dashboard' : 'Analyze Your Loan Free'}</span>
                <ArrowRight size={18} />
              </Link>
              <Link to="/login" className="btn btn-outline btn-lg">
                Log In
              </Link>
            </div>
          </div>

          {/* Illustrative Example Card */}
          <div
            className="card"
            style={{
              padding: '1.5rem',
              boxShadow: 'var(--shadow-lg)',
              borderColor: 'rgba(20, 184, 166, 0.25)',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '1rem',
                paddingBottom: '0.85rem',
                borderBottom: '1px solid var(--border-subtle)',
                gap: '0.75rem',
              }}
            >
              <div>
                <div
                  style={{
                    fontSize: '0.7rem',
                    fontWeight: 700,
                    color: 'var(--teal-400)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                  }}
                >
                  Illustrative Sample Analysis
                </div>
                <div style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--text-primary)' }}>
                  ₹20,000 Shop Working Capital
                </div>
              </div>
              <span className="badge badge-critical">Critical • 81/100</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '1rem' }}>
              <div className="surface-tile">
                <div className="text-xs text-muted">Stated Rate</div>
                <div className="fw-700">5% / month</div>
              </div>
              <div
                className="surface-tile"
                style={{ backgroundColor: 'var(--red-glow)', borderColor: 'rgba(239,68,68,0.3)' }}
              >
                <div className="text-xs" style={{ color: 'var(--red-400)' }}>All-In Effective Rate</div>
                <div className="fw-700" style={{ color: 'var(--red-400)' }}>100%+ / year</div>
              </div>
              <div className="surface-tile">
                <div className="text-xs text-muted">Upfront Deduction</div>
                <div className="fw-700">₹1,000 (5%)</div>
              </div>
              <div className="surface-tile">
                <div className="text-xs text-muted">Schedule Pressure</div>
                <div className="fw-700">Daily Collection</div>
              </div>
            </div>

            <div className="alert alert-warning" style={{ fontSize: '0.82rem' }}>
              <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
              <span>
                Monthly quotes and deducted fees often hide triple-digit annual costs. KhataShield flags this before you sign.
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Problem Statement Section */}
      <section id="problem" style={{ padding: '4.5rem 0', backgroundColor: 'rgba(10, 17, 34, 0.6)' }}>
        <div className="container">
          <div style={{ maxWidth: '700px', marginBottom: '2.5rem' }}>
            <span className="text-xs fw-700" style={{ color: 'var(--teal-400)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              The Problem
            </span>
            <h2 style={{ margin: '0.4rem 0 0.75rem', fontSize: '1.9rem', color: 'var(--text-primary)' }}>
              Why Small Borrowers Fall Into High-Cost Debt Traps
            </h2>
            <p className="text-muted" style={{ margin: 0, fontSize: '1rem' }}>
              Informal loans are often quoted as small daily payments or low-sounding monthly percentages, masking the true annual cost and penalty risks.
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
              gap: '1.25rem',
            }}
          >
            {[
              {
                title: 'Confusing Rate Quotes',
                desc: '“Just 5% a month” or “₹500 per day” sounds manageable until compounded over a year.',
              },
              {
                title: 'Hidden Upfront Charges',
                desc: 'File fees and deducted interest shrink the cash you actually receive while keeping repayments full.',
              },
              {
                title: 'Daily Cash-Flow Stress',
                desc: 'Rigid daily or weekly collections leave shopkeepers vulnerable to late penalties on slow days.',
              },
              {
                title: 'Verbal-Only Agreements',
                desc: 'Without clear written records, borrowers cannot verify balances or dispute sudden demands.',
              },
            ].map((item) => (
              <div key={item.title} className="card card-interactive">
                <h3 style={{ margin: '0 0 0.5rem', fontSize: '1.02rem', color: 'var(--text-primary)' }}>
                  {item.title}
                </h3>
                <p className="text-muted text-sm" style={{ margin: 0 }}>
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" style={{ padding: '4.5rem 0', borderTop: '1px solid var(--border-subtle)' }}>
        <div className="container">
          <div style={{ textAlign: 'center', maxWidth: '640px', margin: '0 auto 2.75rem' }}>
            <span className="text-xs fw-700" style={{ color: 'var(--teal-400)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              How It Works
            </span>
            <h2 style={{ margin: '0.4rem 0 0.65rem', fontSize: '1.9rem', color: 'var(--text-primary)' }}>
              Clarity in Three Simple Steps
            </h2>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: '1.5rem',
            }}
          >
            {[
              {
                step: '01',
                title: 'Record Loan Terms',
                desc: 'Enter the principal, lender name, rate or installment amount, duration, and any extra charges.',
              },
              {
                step: '02',
                title: 'Compute True Cost & EAR',
                desc: 'KhataShield calculates simple or compound interest, daily/weekly/monthly equivalents, and all-in effective annual rate.',
              },
              {
                step: '03',
                title: 'Review Risk & Recommendations',
                desc: 'Get an explainable 0–100 risk score, warning flags for unfair conditions, and practical next steps.',
              },
            ].map((item) => (
              <div key={item.step} className="card card-interactive" style={{ padding: '1.5rem' }}>
                <div
                  style={{
                    fontSize: '0.8rem',
                    fontWeight: 800,
                    color: 'var(--teal-400)',
                    marginBottom: '0.6rem',
                    letterSpacing: '0.06em',
                  }}
                >
                  STEP {item.step}
                </div>
                <h3 style={{ margin: '0 0 0.5rem', fontSize: '1.1rem', color: 'var(--text-primary)' }}>
                  {item.title}
                </h3>
                <p className="text-muted text-sm" style={{ margin: 0 }}>
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Feature Highlights */}
      <section id="features" style={{ padding: '4.5rem 0', backgroundColor: 'rgba(10, 17, 34, 0.6)', borderTop: '1px solid var(--border-subtle)' }}>
        <div className="container">
          <div style={{ maxWidth: '660px', marginBottom: '2.5rem' }}>
            <span className="text-xs fw-700" style={{ color: 'var(--teal-400)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Core Capabilities
            </span>
            <h2 style={{ margin: '0.4rem 0 0.75rem', fontSize: '1.9rem', color: 'var(--text-primary)' }}>
              Built for Financial Transparency
            </h2>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
              gap: '1.25rem',
            }}
          >
            {[
              {
                icon: Calculator,
                title: 'Simple & Compound Calculator',
                desc: 'Separates nominal rate from effective annual rate (EAR) and explains every formula assumption clearly.',
              },
              {
                icon: AlertTriangle,
                title: 'Explainable Risk Scoring',
                desc: '0–100 score across 5 transparent factors—never a black box—with plain-language reasons and warnings.',
              },
              {
                icon: BarChart3,
                title: 'Real-Time Analytics Dashboard',
                desc: 'Track borrowed vs. outstanding balances, repayment trends, financial health, and risk exposure from MongoDB.',
              },
              {
                icon: FileText,
                title: 'Complete Loan Ledger',
                desc: 'Search, filter, sort, update, and inspect every loan record in one organized workspace.',
              },
              {
                icon: CheckCircle2,
                title: 'Daily, Weekly & Monthly Views',
                desc: 'Translate any loan schedule into daily, weekly, and monthly cash-flow equivalents.',
              },
              {
                icon: Lock,
                title: 'Private & User-Isolated',
                desc: 'Secured with bcrypt password hashing and JWT authentication so only you can view your records.',
              },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <div key={feat.title} className="card card-interactive" style={{ display: 'flex', gap: '0.9rem' }}>
                  <div
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: '10px',
                      backgroundColor: 'var(--teal-glow)',
                      border: '1px solid rgba(20, 184, 166, 0.25)',
                      color: 'var(--teal-400)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Icon size={20} />
                  </div>
                  <div>
                    <h3 style={{ margin: '0 0 0.35rem', fontSize: '1rem', color: 'var(--text-primary)' }}>
                      {feat.title}
                    </h3>
                    <p className="text-muted text-sm" style={{ margin: 0 }}>
                      {feat.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Why KhataShield + CTA */}
      <section
        id="why-khatashield"
        style={{
          padding: '4.5rem 0',
          borderTop: '1px solid var(--border-subtle)',
        }}
      >
        <div className="container" style={{ textAlign: 'center', maxWidth: '720px' }}>
          <h2 style={{ margin: '0 0 0.85rem', fontSize: '2rem', fontWeight: 800, color: 'var(--text-primary)' }}>
            Make Informed Borrowing Decisions With Confidence
          </h2>
          <p style={{ margin: '0 0 2rem', color: 'var(--text-secondary)', fontSize: '1.02rem' }}>
            Whether you run a neighborhood shop or manage household finances, KhataShield gives you
            clear numbers before you commit to a loan.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <Link
              to={isAuthenticated ? '/dashboard' : '/register'}
              className="btn btn-primary btn-lg"
            >
              {isAuthenticated ? 'Go to Your Dashboard' : 'Create Your Free Account'}
            </Link>
            <Link to="/login" className="btn btn-outline btn-lg">
              Sign In
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};
