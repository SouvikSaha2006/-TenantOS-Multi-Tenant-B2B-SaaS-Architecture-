import React from 'react';
import { useLocation } from 'react-router-dom';
import styled from 'styled-components';
import { useTenant } from '../context/TenantContext';
import { buildTenantUrl } from '../utils/subdomain';
import { DEMO_WORKSPACES } from '../utils/permissions';
import { Badge } from './Badge';
import { IconExternal, IconGlobe, IconMenu } from './Icons';

const Header = styled.header`
  position: sticky;
  top: 0;
  z-index: 700;
  height: var(--topbar-height);
  padding: 0 28px;
  background: rgba(255, 255, 255, 0.88);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--brand-border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;

  @media (max-width: 900px) {
    padding: 0 16px;
  }
`;

const Left = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
`;

const MenuBtn = styled.button`
  display: none;
  border: 1px solid var(--brand-border);
  background: #ffffff;
  color: var(--brand-text);
  width: 38px;
  height: 38px;
  border-radius: var(--radius-sm);
  align-items: center;
  justify-content: center;
  cursor: pointer;

  @media (max-width: 900px) {
    display: inline-flex;
  }
`;

const TitleBlock = styled.div`
  min-width: 0;
`;

const PageTitle = styled.h1`
  margin: 0;
  font-size: 1.05rem;
  font-weight: 700;
  color: var(--brand-text);
  line-height: 1.25;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const Subtitle = styled.div`
  font-size: 0.74rem;
  color: var(--brand-muted);
  display: flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;

  @media (max-width: 600px) {
    display: none;
  }
`;

const Right = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
`;

const SwitchLink = styled.a`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 12px;
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--brand-text);
  background: #ffffff;
  border: 1px solid var(--brand-border);
  border-radius: var(--radius-sm);
  text-decoration: none;
  transition: all 0.15s ease;

  &:hover {
    border-color: var(--brand-primary);
    color: var(--brand-primary-dark);
    background: var(--brand-primary-soft);
  }

  @media (max-width: 640px) {
    span {
      display: none;
    }
  }
`;

const ROUTE_META = {
  '/dashboard': {
    title: 'Workspace Dashboard',
    subtitle: 'Real-time overview of tenant resources and access policy',
  },
  '/projects': {
    title: 'Projects',
    subtitle: 'Tenant-isolated CRUD backed by MongoDB & RBAC middleware',
  },
  '/security-lab': {
    title: 'Security Lab',
    subtitle: 'Live HTTP probes verifying credential & cross-tenant isolation',
  },
  '/roles': {
    title: 'Roles & Access',
    subtitle: 'Week 3 RBAC permission matrix & optional live directory adapter',
  },
  '/billing': {
    title: 'Billing & Metering',
    subtitle: 'Week 4 Stripe metered billing preview shell',
  },
  '/settings': {
    title: 'Workspace Settings',
    subtitle: 'Branding configuration & security audit log adapter',
  },
};

export function Topbar({ onMenuClick }) {
  const { pathname } = useLocation();
  const { tenant, subdomain } = useTenant();
  const meta = ROUTE_META[pathname] || { title: tenant?.name || 'Workspace', subtitle: '' };

  const otherTenant = DEMO_WORKSPACES.find((w) => w.subdomain !== subdomain);

  return (
    <Header>
      <Left>
        <MenuBtn type="button" onClick={onMenuClick} aria-label="Open navigation menu">
          <IconMenu size={18} />
        </MenuBtn>
        <TitleBlock>
          <PageTitle>{meta.title}</PageTitle>
          {meta.subtitle && <Subtitle>{meta.subtitle}</Subtitle>}
        </TitleBlock>
      </Left>

      <Right>
        <Badge tone="success" dot pulse>
          Live API
        </Badge>

        {otherTenant && (
          <SwitchLink
            href={buildTenantUrl(otherTenant.subdomain, '/dashboard')}
            title={`Open ${otherTenant.name} workspace (${otherTenant.subdomain}.localhost)`}
          >
            <IconExternal size={14} />
            <span>Switch to {otherTenant.name}</span>
          </SwitchLink>
        )}

        <SwitchLink href={buildTenantUrl(null, '/')} title="Back to TenantOS Control Plane Hub">
          <IconGlobe size={14} />
          <span>Hub</span>
        </SwitchLink>
      </Right>
    </Header>
  );
}

export default Topbar;
