import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import styled from 'styled-components';
import { useTenant } from '../context/TenantContext';
import { useAuth } from '../context/AuthContext';
import { PERMISSIONS, getRoleBadgeTone, getRoleLabel } from '../utils/permissions';
import { getInitials } from '../utils/color';
import { TenantLogo } from './TenantLogo';
import { Badge } from './Badge';
import {
  IconCreditCard,
  IconDatabase,
  IconFolder,
  IconGrid,
  IconLogout,
  IconSettings,
  IconShield,
  IconUsers,
  IconX,
} from './Icons';

const Aside = styled.aside`
  position: fixed;
  top: 0;
  left: 0;
  bottom: 0;
  width: var(--sidebar-width);
  background: var(--brand-surface);
  border-right: 1px solid var(--brand-border);
  display: flex;
  flex-direction: column;
  z-index: 900;
  transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);

  @media (max-width: 900px) {
    transform: ${({ $open }) => ($open ? 'translateX(0)' : 'translateX(-100%)')};
    box-shadow: ${({ $open }) => ($open ? '0 20px 50px rgba(15, 23, 42, 0.25)' : 'none')};
  }
`;

const MobileBackdrop = styled.div`
  display: none;
  @media (max-width: 900px) {
    display: ${({ $open }) => ($open ? 'block' : 'none')};
    position: fixed;
    inset: 0;
    z-index: 850;
    background: rgba(15, 23, 42, 0.45);
    backdrop-filter: blur(2px);
  }
`;

const BrandHeader = styled.div`
  padding: 20px 18px 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  border-bottom: 1px solid var(--brand-border);
`;

const MobileClose = styled.button`
  display: none;
  border: none;
  background: transparent;
  color: var(--brand-muted);
  cursor: pointer;
  padding: 6px;
  border-radius: 8px;

  @media (max-width: 900px) {
    display: inline-flex;
  }
`;

const DbPill = styled.div`
  margin: 14px 16px 6px;
  padding: 9px 12px;
  border-radius: var(--radius-sm);
  background: var(--brand-bg);
  border: 1px solid var(--brand-border);
  display: flex;
  align-items: center;
  gap: 8px;
`;

const DbMeta = styled.div`
  min-width: 0;
  flex: 1;
`;

const DbLabel = styled.div`
  font-size: 0.65rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--brand-muted);
`;

const DbName = styled.div`
  font-family: var(--font-mono);
  font-size: 0.72rem;
  font-weight: 600;
  color: var(--brand-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const Nav = styled.nav`
  flex: 1;
  padding: 10px 12px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 2px;
`;

const SectionLabel = styled.div`
  font-size: 0.68rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.07em;
  color: var(--brand-muted);
  padding: 12px 10px 6px;
`;

const NavItem = styled(NavLink)`
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  text-decoration: none;
  font-size: 0.875rem;
  font-weight: 500;
  color: #475569;
  transition: background-color 0.15s ease, color 0.15s ease;

  svg {
    flex-shrink: 0;
    opacity: 0.8;
  }

  &:hover {
    background: #f1f5f9;
    color: var(--brand-text);
  }

  &.active {
    background: var(--brand-primary-soft);
    color: var(--brand-primary-dark);
    font-weight: 600;

    svg {
      opacity: 1;
      color: var(--brand-primary);
    }
  }
`;

const NavTag = styled.span`
  margin-left: auto;
  font-size: 0.65rem;
  font-weight: 700;
  padding: 2px 6px;
  border-radius: 6px;
  background: var(--status-neutral-bg);
  color: var(--status-neutral-text);
`;

const Footer = styled.div`
  padding: 14px 14px 18px;
  border-top: 1px solid var(--brand-border);
  background: #fafbfc;
`;

const UserCard = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
`;

const Avatar = styled.div`
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: var(--brand-secondary);
  color: #ffffff;
  font-size: 0.8rem;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
`;

const UserInfo = styled.div`
  min-width: 0;
  flex: 1;
`;

const UserName = styled.div`
  font-size: 0.84rem;
  font-weight: 600;
  color: var(--brand-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const UserEmail = styled.div`
  font-size: 0.72rem;
  color: var(--brand-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const SignOutBtn = styled.button`
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 8px 12px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--brand-border);
  background: #ffffff;
  color: #475569;
  font-size: 0.8125rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s ease;

  &:hover {
    background: #fef2f2;
    border-color: #fecaca;
    color: #dc2626;
  }
`;

export function Sidebar({ isOpen, onClose }) {
  const { tenant, subdomain } = useTenant();
  const { user, logout, hasPermission } = useAuth();
  const navigate = useNavigate();

  const dbLabel = subdomain ? `tenantos_${subdomain.replace(/-/g, '_')}` : 'tenantos_master';

  const coreLinks = [
    { to: '/dashboard', label: 'Dashboard', icon: IconGrid },
    { to: '/projects', label: 'Projects', icon: IconFolder },
    { to: '/security-lab', label: 'Security Lab', icon: IconShield, tag: 'LIVE' },
  ];

  const governanceLinks = [
    {
      to: '/roles',
      label: 'Roles & Access',
      icon: IconUsers,
      permission: PERMISSIONS.MANAGE_ROLES,
      tag: 'W3',
    },
    {
      to: '/billing',
      label: 'Billing',
      icon: IconCreditCard,
      permission: PERMISSIONS.EDIT_BILLING,
      tag: 'W4',
    },
    {
      to: '/settings',
      label: 'Workspace Settings',
      icon: IconSettings,
      permission: PERMISSIONS.MANAGE_ROLES,
    },
  ].filter((item) => hasPermission(item.permission));

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <>
      <MobileBackdrop $open={isOpen} onClick={onClose} />
      <Aside $open={isOpen} aria-label="Workspace navigation">
        <BrandHeader>
          <TenantLogo tenant={tenant} size={36} showSubdomain />
          <MobileClose type="button" onClick={onClose} aria-label="Close navigation">
            <IconX size={18} />
          </MobileClose>
        </BrandHeader>

        <DbPill title={`Isolated MongoDB namespace: ${dbLabel}`}>
          <IconDatabase size={16} style={{ color: 'var(--brand-primary)', flexShrink: 0 }} />
          <DbMeta>
            <DbLabel>Active DB Scope</DbLabel>
            <DbName>{dbLabel}</DbName>
          </DbMeta>
        </DbPill>

        <Nav>
          <SectionLabel>Workspace</SectionLabel>
          {coreLinks.map(({ to, label, icon: Icon, tag }) => (
            <NavItem key={to} to={to} onClick={onClose}>
              <Icon size={17} />
              <span>{label}</span>
              {tag && <NavTag>{tag}</NavTag>}
            </NavItem>
          ))}

          {governanceLinks.length > 0 && (
            <>
              <SectionLabel>Governance</SectionLabel>
              {governanceLinks.map(({ to, label, icon: Icon, tag }) => (
                <NavItem key={to} to={to} onClick={onClose}>
                  <Icon size={17} />
                  <span>{label}</span>
                  {tag && <NavTag>{tag}</NavTag>}
                </NavItem>
              ))}
            </>
          )}
        </Nav>

        <Footer>
          <UserCard>
            <Avatar>{getInitials(user?.name || user?.email || 'U')}</Avatar>
            <UserInfo>
              <UserName>{user?.name || 'Authenticated User'}</UserName>
              <UserEmail>{user?.email || '—'}</UserEmail>
            </UserInfo>
            <Badge tone={getRoleBadgeTone(user?.role)} size="sm">
              {getRoleLabel(user?.role)}
            </Badge>
          </UserCard>
          <SignOutBtn type="button" onClick={handleLogout}>
            <IconLogout size={15} />
            Sign Out
          </SignOutBtn>
        </Footer>
      </Aside>
    </>
  );
}

export default Sidebar;
