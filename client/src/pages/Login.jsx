import React, { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import styled from 'styled-components';
import { useTenant } from '../context/TenantContext';
import { useAuth } from '../context/AuthContext';
import { buildTenantUrl } from '../utils/subdomain';
import { DEMO_ACCOUNTS, DEMO_PASSWORD, getRoleBadgeTone, getRoleLabel } from '../utils/permissions';
import { TenantLogo } from '../components/TenantLogo';
import { Badge } from '../components/Badge';import { getApiErrorMessage } from '../services/api';
import {
  IconArrowRight,
  IconDatabase,
  IconEye,
  IconEyeOff,
  IconGlobe,
  IconPalette,
  IconShieldCheck,
} from '../components/Icons';

const Shell = styled.div`
  min-height: 100vh;
  display: grid;
  grid-template-columns: minmax(360px, 46%) 1fr;
  background: var(--brand-bg);

  @media (max-width: 960px) {
    grid-template-columns: 1fr;
  }
`;

const LeftPanel = styled.div`
  background: var(--brand-secondary);
  color: #f8fafc;
  padding: 40px 44px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  position: relative;
  overflow: hidden;

  &::before {
    content: '';
    position: absolute;
    inset: 0;
    background:
      radial-gradient(circle at 18% 20%, rgba(var(--brand-primary-rgb), 0.36) 0%, transparent 55%),
      radial-gradient(circle at 85% 85%, rgba(var(--brand-primary-rgb), 0.22) 0%, transparent 50%);
    pointer-events: none;
  }

  @media (max-width: 960px) {
    padding: 28px 24px;
  }
`;

const LeftInner = styled.div`
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 28px;
`;

const LeftHeading = styled.h1`
  margin: 0 0 12px;
  font-size: clamp(1.75rem, 2.8vw, 2.35rem);
  font-weight: 800;
  letter-spacing: -0.025em;
  line-height: 1.18;
  color: #ffffff;
`;

const LeftText = styled.p`
  margin: 0;
  font-size: 0.96rem;
  color: rgba(226, 232, 240, 0.82);
  line-height: 1.6;
  max-width: 440px;
`;

const TelemetryCard = styled.div`
  position: relative;
  z-index: 1;
  margin-top: 28px;
  padding: 20px;
  border-radius: 16px;
  background: rgba(2, 6, 23, 0.42);
  border: 1px solid rgba(255, 255, 255, 0.14);
  backdrop-filter: blur(8px);
`;

const TelemetryHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: rgba(226, 232, 240, 0.7);
  margin-bottom: 14px;
`;

const TelemetryGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
`;

const TelemetryItem = styled.div`
  padding: 10px 12px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.08);

  .k {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 0.68rem;
    color: rgba(203, 213, 225, 0.75);
    margin-bottom: 4px;
  }

  .v {
    font-family: var(--font-mono);
    font-size: 0.78rem;
    font-weight: 600;
    color: #ffffff;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
`;

const RightPanel = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 36px 28px;

  @media (max-width: 600px) {
    padding: 24px 16px;
  }
`;

const FormCard = styled.div`
  width: 100%;
  max-width: 440px;
  background: #ffffff;
  border: 1px solid var(--brand-border);
  border-radius: 18px;
  padding: 32px;
  box-shadow: var(--shadow-md);
`;

const TabRow = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px;
  padding: 4px;
  border-radius: 10px;
  background: #f1f5f9;
  margin-bottom: 24px;
`;

const TabBtn = styled.button`
  border: none;
  padding: 9px 12px;
  border-radius: 7px;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s ease;
  background: ${({ $active }) => ($active ? '#ffffff' : 'transparent')};
  color: ${({ $active }) => ($active ? 'var(--brand-text)' : 'var(--brand-muted)')};
  box-shadow: ${({ $active }) => ($active ? 'var(--shadow-xs)' : 'none')};
`;

const FormTitle = styled.h2`
  margin: 0 0 6px;
  font-size: 1.35rem;
  font-weight: 800;
  color: var(--brand-text);
  letter-spacing: -0.02em;
`;

const FormSub = styled.p`
  margin: 0 0 22px;
  font-size: 0.86rem;
  color: var(--brand-muted);
`;

const Form = styled.form`
  display: flex;
  flex-direction: column;
  gap: 15px;
`;

const PasswordWrap = styled.div`
  position: relative;

  input {
    padding-right: 42px;
  }
`;

const EyeBtn = styled.button`
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  border: none;
  background: transparent;
  color: var(--brand-muted);
  cursor: pointer;
  padding: 6px;
  display: inline-flex;
  border-radius: 6px;

  &:hover {
    color: var(--brand-text);
    background: #f1f5f9;
  }
`;

const ErrorBox = styled.div`
  padding: 10px 12px;
  border-radius: 10px;
  background: var(--status-danger-bg);
  color: var(--status-danger-text);
  border: 1px solid var(--status-danger-border);
  font-size: 0.82rem;
  line-height: 1.45;
`;

const DemoBox = styled.div`
  margin-top: 22px;
  padding-top: 18px;
  border-top: 1px solid var(--brand-border);
`;

const DemoHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--brand-muted);
  margin-bottom: 10px;
`;

const ChipGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;

  @media (max-width: 440px) {
    grid-template-columns: 1fr;
  }
`;

const DemoChip = styled.button`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  padding: 9px 11px;
  border-radius: 10px;
  background: #f8fafc;
  border: 1px solid var(--brand-border);
  cursor: pointer;
  text-align: left;
  transition: all 0.15s ease;

  &:hover {
    border-color: var(--brand-primary);
    background: var(--brand-primary-soft);
  }

  .email {
    font-family: var(--font-mono);
    font-size: 0.69rem;
    color: var(--brand-text);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    width: 100%;
  }
`;

const BackHub = styled.a`
  margin-top: 18px;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--brand-muted);
  text-decoration: none;

  &:hover {
    color: var(--brand-primary-dark);
  }
`;

export function Login() {
  const { tenant, subdomain } = useTenant();
  const { isAuthenticated, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('member');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (isAuthenticated) {
    const dest = location.state?.from || '/dashboard';
    return <Navigate to={dest} replace />;
  }

  const seededAccounts = DEMO_ACCOUNTS[subdomain] || [];
  const targetDb = subdomain ? `tenantos_${subdomain.replace(/-/g, '_')}` : 'tenantos_master';
  const primaryHex = tenant?.branding?.primaryColor || '#2563EB';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');const trimmedEmail = email.trim();
    const trimmedName = name.trim();

    if (mode === 'register' && trimmedName.length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }

    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid work email address.');
      return;
    }

    if (!password || password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login({ email: email.trim(), password });
      } else {
        if (password.length < 6) {
          setError('Password must be at least 6 characters.');
          setSubmitting(false);
          return;
        }
        await register({
          name: name.trim(),
          email: email.trim(),
          password,
          role,
        });
      }
      navigate(location.state?.from || '/dashboard', { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Authentication failed. Please check your credentials.'));
    } finally {
      setSubmitting(false);
    }
  };

  const applyDemoAccount = (acct) => {
    setMode('login');
    setEmail(acct.email);
    setPassword(acct.password || DEMO_PASSWORD);
    setError('');
  };

  return (
    <Shell>
      <LeftPanel>
        <LeftInner>
          <TenantLogo tenant={tenant} size={44} showSubdomain light />
          <div>
            <LeftHeading>
              Dedicated workspace for {tenant?.name || 'your organization'}.
            </LeftHeading>
            <LeftText>
              Sign in with your tenant-scoped credentials. Every API request carries your
              subdomain identity and is verified against an isolated MongoDB database with strict
              cross-tenant JWT replay protection.
            </LeftText>
          </div>
        </LeftInner>

        <TelemetryCard>
          <TelemetryHeader>
            <span>Live Isolation Telemetry</span>
            <Badge tone="success" size="sm" dot>
              Active
            </Badge>
          </TelemetryHeader>
          <TelemetryGrid>
            <TelemetryItem>
              <div className="k">
                <IconGlobe size={12} /> Subdomain
              </div>
              <div className="v">{subdomain}.localhost</div>
            </TelemetryItem>
            <TelemetryItem>
              <div className="k">
                <IconDatabase size={12} /> Target DB
              </div>
              <div className="v">{targetDb}</div>
            </TelemetryItem>
            <TelemetryItem>
              <div className="k">
                <IconPalette size={12} /> Brand Accent
              </div>
              <div className="v">{primaryHex}</div>
            </TelemetryItem>
            <TelemetryItem>
              <div className="k">
                <IconShieldCheck size={12} /> Replay Guard
              </div>
              <div className="v">403 Forbidden</div>
            </TelemetryItem>
          </TelemetryGrid>
        </TelemetryCard>
      </LeftPanel>

      <RightPanel>
        <FormCard className="animate-slide-up">
          <TabRow>
            <TabBtn type="button" $active={mode === 'login'} onClick={() => { setMode('login'); setError(''); }}>
              Sign In
            </TabBtn>
            <TabBtn type="button" $active={mode === 'register'} onClick={() => { setMode('register'); setError(''); }}>
              Create Account
            </TabBtn>
          </TabRow>

          <FormTitle>{mode === 'login' ? 'Welcome back' : 'Register member'}</FormTitle>
          <FormSub>
            {mode === 'login'
              ? `Authenticate against ${tenant?.name || subdomain}'s isolated database.`
              : `Create a new user inside ${tenant?.name || subdomain}'s user collection.`}
          </FormSub>

          <Form onSubmit={handleSubmit}>
            {error && <ErrorBox role="alert">{error}</ErrorBox>}

            {mode === 'register' && (
              <div>
                <label className="field-label" htmlFor="auth-name">
                  Full Name
                </label>
                <input
                  id="auth-name"
                  className="field-input"
                  type="text"
                  placeholder="Jane Doe"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            )}

            <div>
              <label className="field-label" htmlFor="auth-email">
                Work Email
              </label>
              <input
                id="auth-email"
                className="field-input"
                type="email"
                placeholder={`you@${subdomain || 'company'}.com`}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="field-label" htmlFor="auth-password">
                Password
              </label>
              <PasswordWrap>
                <input
                  id="auth-password"
                  className="field-input"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter password (min 6 chars)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <EyeBtn
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <IconEyeOff size={16} /> : <IconEye size={16} />}
                </EyeBtn>
              </PasswordWrap>
            </div>

            {mode === 'register' && (
              <div>
                <label className="field-label" htmlFor="auth-role">
                  Role
                </label>
                <select
                  id="auth-role"
                  className="field-select"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                >
                  <option value="owner">Owner</option>
                  <option value="admin">Admin</option>
                  <option value="member">Member (Manager)</option>
                  <option value="viewer">Viewer (Read-Only)</option>
                </select>
              </div>
            )}

            <button type="submit" className="btn btn-primary" disabled={submitting} style={{ marginTop: 4, padding: '11px 16px' }}>
              {submitting
                ? mode === 'login'
                  ? 'Signing in...'
                  : 'Creating account...'
                : mode === 'login'
                  ? 'Sign In to Workspace'
                  : 'Register & Continue'}
              {!submitting && <IconArrowRight size={16} />}
            </button>
          </Form>

          {seededAccounts.length > 0 && (
            <DemoBox>
              <DemoHeader>
                <span>Quick-Fill Seeded Accounts</span>
                <code>pw: {DEMO_PASSWORD}</code>
              </DemoHeader>
              <ChipGrid>
                {seededAccounts.map((acct) => (
                  <DemoChip key={acct.email} type="button" onClick={() => applyDemoAccount(acct)}>
                    <Badge tone={getRoleBadgeTone(acct.role)} size="sm">
                      {getRoleLabel(acct.role)}
                    </Badge>
                    <span className="email">{acct.email}</span>
                  </DemoChip>
                ))}
              </ChipGrid>
            </DemoBox>
          )}
        </FormCard>

        <BackHub href={buildTenantUrl(null, '/')}>
          <IconGlobe size={14} />
          Back to TenantOS Control Plane Hub
        </BackHub>
      </RightPanel>
    </Shell>
  );
}

export default Login;
