import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, UserPlus } from 'lucide-react';
import { PublicLayout } from '../layouts/PublicLayout';
import { ErrorBanner } from '../components/ErrorBanner';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { getApiErrorMessage } from '../services/api';

const PASSWORD_VALID = /^(?=.*[A-Za-z])(?=.*[0-9]).{8,}$/;

export const RegisterPage = () => {
  const { isAuthenticated, register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    businessOrOccupation: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (formData.name.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!PASSWORD_VALID.test(formData.password)) {
      setError('Password must be at least 8 characters and include at least one letter and one number.');
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: formData.name.trim(),
        email: formData.email.trim(),
        businessOrOccupation: formData.businessOrOccupation.trim(),
        password: formData.password,
      });
      showToast('Account created! Welcome to KhataShield.', 'success');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Registration failed. Please check your details.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <div
        style={{
          minHeight: 'calc(100vh - 180px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '2.5rem 1rem',
        }}
      >
        <div className="card" style={{ maxWidth: '480px', width: '100%', padding: '2rem' }}>
          <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
            <div
              style={{
                width: 46,
                height: 46,
                borderRadius: '12px',
                backgroundColor: 'var(--teal-glow)',
                border: '1px solid rgba(20, 184, 166, 0.25)',
                color: 'var(--teal-400)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '0.75rem',
              }}
            >
              <UserPlus size={22} />
            </div>
            <h1 style={{ margin: '0 0 0.35rem', fontSize: '1.45rem', color: 'var(--text-primary)' }}>
              Create Your KhataShield Account
            </h1>
            <p className="text-muted text-sm" style={{ margin: 0 }}>
              Start tracking loans, true borrowing costs, and hidden risks
            </p>
          </div>

          {error && (
            <div style={{ marginBottom: '1rem' }}>
              <ErrorBanner message={error} />
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.95rem' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="reg-name">
                Full Name *
              </label>
              <input
                id="reg-name"
                name="name"
                type="text"
                className="form-input"
                placeholder="e.g., Asha Devi"
                value={formData.name}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-email">
                Email Address *
              </label>
              <input
                id="reg-email"
                name="email"
                type="email"
                className="form-input"
                placeholder="asha@example.com"
                value={formData.email}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-occupation">
                Business or Occupation (optional)
              </label>
              <input
                id="reg-occupation"
                name="businessOrOccupation"
                type="text"
                className="form-input"
                placeholder="e.g., Kirana Shop, Tailoring, Daily Wage"
                value={formData.businessOrOccupation}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-password">
                Password *
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  id="reg-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  className="form-input"
                  style={{ paddingRight: '2.5rem' }}
                  placeholder="Min 8 chars with letters & numbers"
                  value={formData.password}
                  onChange={handleChange}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  style={{
                    position: 'absolute',
                    right: '0.65rem',
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'transparent',
                    border: 'none',
                    cursor: 'pointer',
                    color: 'var(--text-muted)',
                  }}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              <span className="form-hint">At least 8 characters with 1 letter and 1 number.</span>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-confirm">
                Confirm Password *
              </label>
              <input
                id="reg-confirm"
                name="confirmPassword"
                type={showPassword ? 'text' : 'password'}
                className="form-input"
                placeholder="Re-enter your password"
                value={formData.confirmPassword}
                onChange={handleChange}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary" disabled={submitting} style={{ marginTop: '0.25rem' }}>
              {submitting ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>

          <p className="text-sm text-muted" style={{ textAlign: 'center', margin: '1.25rem 0 0' }}>
            Already have an account?{' '}
            <Link to="/login" className="fw-600" style={{ color: 'var(--teal-400)' }}>
              Log in
            </Link>
          </p>
        </div>
      </div>
    </PublicLayout>
  );
};
