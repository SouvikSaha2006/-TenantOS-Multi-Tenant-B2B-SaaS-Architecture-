import React from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import styled from 'styled-components';
import { useAuth } from '../context/AuthContext';
import { getRoleLabel } from '../utils/permissions';
import { Loader } from './Loader';
import { IconLock } from './Icons';

const CardWrap = styled.div`
  min-height: calc(100vh - 160px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
`;

const RestrictedCard = styled.div`
  max-width: 460px;
  width: 100%;
  background: var(--brand-surface);
  border: 1px solid var(--brand-border);
  border-radius: var(--radius-lg);
  padding: 36px 32px;
  text-align: center;
  box-shadow: var(--shadow-md);
`;

const IconCircle = styled.div`
  width: 56px;
  height: 56px;
  border-radius: 16px;
  margin: 0 auto 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--status-danger-bg);
  color: var(--status-danger-text);
  border: 1px solid var(--status-danger-border);
`;

const CodeTag = styled.div`
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  color: var(--status-danger-text);
  margin-bottom: 6px;
`;

const Title = styled.h2`
  margin: 0 0 10px;
  font-size: 1.35rem;
  font-weight: 700;
  color: var(--brand-text);
`;

const Desc = styled.p`
  margin: 0 0 24px;
  font-size: 0.9rem;
  color: var(--brand-muted);
  line-height: 1.55;
`;

/**
 * Auth + RBAC route guard.
 * - Waits while persisted JWT is verified via GET /api/auth/me
 * - Redirects unauthenticated visitors to /login
 * - Renders a crisp 403 Access Restricted card when lacking required permission
 */
export function ProtectedRoute({ permission, children }) {
  const { isAuthenticated, authLoading, user, hasPermission } = useAuth();
  const location = useLocation();

  if (authLoading) {
    return (
      <Loader
        fullPage
        label="Verifying tenant session..."
        endpoint="GET /api/auth/me"
      />
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (permission && !hasPermission(permission)) {
    return (
      <CardWrap className="animate-slide-up">
        <RestrictedCard>
          <IconCircle>
            <IconLock size={26} />
          </IconCircle>
          <CodeTag>HTTP 403 · ACCESS RESTRICTED</CodeTag>
          <Title>Insufficient Permissions</Title>
          <Desc>
            Your active role <strong>{getRoleLabel(user?.role)}</strong> does not include the{' '}
            <code>{permission}</code> permission required to view this page. Switch to an{' '}
            <strong>Admin</strong> or <strong>Owner</strong> account to access this module.
          </Desc>
          <Link to="/dashboard" className="btn btn-primary">
            Return to Dashboard
          </Link>
        </RestrictedCard>
      </CardWrap>
    );
  }

  return children;
}

export default ProtectedRoute;
