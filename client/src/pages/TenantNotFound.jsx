import React from 'react';
import styled from 'styled-components';
import { buildTenantUrl } from '../utils/subdomain';
import { IconAlertTriangle, IconGlobe, IconRefresh, IconShieldAlert } from '../components/Icons';

const Page = styled.div`
  min-height: 100vh;
  background: var(--brand-bg);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
`;

const Card = styled.div`
  width: 100%;
  max-width: 520px;
  background: #ffffff;
  border: 1px solid var(--brand-border);
  border-radius: 20px;
  padding: 40px 36px;
  text-align: center;
  box-shadow: var(--shadow-lg);
`;

const IconWrap = styled.div`
  width: 60px;
  height: 60px;
  border-radius: 16px;
  margin: 0 auto 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: ${({ $tone }) =>
    $tone === 'warning' ? 'var(--status-warning-bg)' : 'var(--status-danger-bg)'};
  color: ${({ $tone }) =>
    $tone === 'warning' ? 'var(--status-warning-text)' : 'var(--status-danger-text)'};
  border: 1px solid
    ${({ $tone }) =>
      $tone === 'warning' ? 'var(--status-warning-border)' : 'var(--status-danger-border)'};
`;

const CodeTag = styled.div`
  display: inline-block;
  font-family: var(--font-mono);
  font-size: 0.74rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  padding: 4px 10px;
  border-radius: 999px;
  background: #f1f5f9;
  color: #334155;
  margin-bottom: 12px;
`;

const Title = styled.h1`
  margin: 0 0 10px;
  font-size: 1.5rem;
  font-weight: 800;
  color: var(--brand-text);
  letter-spacing: -0.02em;
`;

const Desc = styled.p`
  margin: 0 0 22px;
  font-size: 0.92rem;
  color: var(--brand-muted);
  line-height: 1.6;
`;

const Diagnostic = styled.div`
  text-align: left;
  padding: 12px 14px;
  border-radius: 12px;
  background: #0f172a;
  color: #e2e8f0;
  font-family: var(--font-mono);
  font-size: 0.76rem;
  line-height: 1.6;
  margin-bottom: 24px;
  overflow-x: auto;
`;

const Actions = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  flex-wrap: wrap;
`;

export function TenantNotFound({ subdomain, error, errorCode, onRetry }) {
  const isOffline = errorCode === 0;
  const isForbidden = errorCode === 403;

  const badgeText = isOffline
    ? 'BACKEND OFFLINE · ERR_CONNECTION_REFUSED'
    : isForbidden
      ? 'HTTP 403 · TENANT SUSPENDED / PENDING'
      : `HTTP ${errorCode || 404} · TENANT NOT FOUND`;

  const title = isOffline
    ? 'Cannot Reach TenantOS API'
    : isForbidden
      ? 'Workspace Temporarily Suspended'
      : `Workspace "${subdomain || 'unknown'}" Not Found`;

  const message = isOffline
    ? 'The frontend could not reach the Express backend on port 5000. Start the backend server (cd server && npm run dev) and retry.'
    : isForbidden
      ? error || 'This tenant workspace is not currently active. Contact the platform administrator.'
      : error || 'No tenant registered under this subdomain exists in the TenantOS Master Registry.';

  return (
    <Page>
      <Card className="animate-slide-up">
        <IconWrap $tone={isOffline ? 'warning' : 'danger'}>
          {isOffline ? <IconAlertTriangle size={28} /> : <IconShieldAlert size={28} />}
        </IconWrap>
        <CodeTag>{badgeText}</CodeTag>
        <Title>{title}</Title>
        <Desc>{message}</Desc>

        <Diagnostic>
          <div>host: {typeof window !== 'undefined' ? window.location.host : '—'}</div>
          <div>subdomain: {subdomain || 'null'}</div>
          <div>endpoint: GET /api/tenant/context</div>
          <div>status: {isOffline ? 'NETWORK_ERROR' : errorCode || 404}</div>
        </Diagnostic>

        <Actions>
          {onRetry && (
            <button type="button" className="btn btn-primary" onClick={onRetry}>
              <IconRefresh size={15} />
              Retry Connection
            </button>
          )}
          <a href={buildTenantUrl(null, '/')} className="btn btn-secondary">
            <IconGlobe size={15} />
            Control Plane Hub
          </a>
        </Actions>
      </Card>
    </Page>
  );
}

export default TenantNotFound;
