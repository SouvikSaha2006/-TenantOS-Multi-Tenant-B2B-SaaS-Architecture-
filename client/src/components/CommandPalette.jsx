import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import styled from 'styled-components';
import { useTenant } from '../context/TenantContext';
import { useAuth } from '../context/AuthContext';
import { buildTenantUrl } from '../utils/subdomain';
import { DEMO_WORKSPACES, PERMISSIONS } from '../utils/permissions';
import {
  IconCreditCard,
  IconExternal,
  IconFolder,
  IconGlobe,
  IconGrid,
  IconLogout,
  IconPalette,
  IconSearch,
  IconSettings,
  IconShield,
  IconUsers,
} from './Icons';

const Overlay = styled.div`
  position: fixed;
  inset: 0;
  z-index: 1500;
  background: rgba(15, 23, 42, 0.52);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: 11vh 16px 16px;
`;

const Palette = styled.div`
  width: 100%;
  max-width: 560px;
  background: var(--brand-surface);
  border: 1px solid var(--brand-border);
  border-radius: 16px;
  box-shadow: 0 25px 60px rgba(15, 23, 42, 0.32);
  overflow: hidden;
  display: flex;
  flex-direction: column;
`;

const SearchRow = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 16px;
  border-bottom: 1px solid var(--brand-border);

  input {
    flex: 1;
    border: none;
    outline: none;
    background: transparent;
    font-size: 0.94rem;
    color: var(--brand-text);
  }
`;

const Kbd = styled.kbd`
  font-family: var(--font-mono);
  font-size: 0.68rem;
  font-weight: 600;
  padding: 2px 6px;
  border-radius: 5px;
  background: #f1f5f9;
  border: 1px solid var(--brand-border);
  color: var(--brand-muted);
`;

const List = styled.div`
  max-height: 340px;
  overflow-y: auto;
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 2px;
`;

const Item = styled.button`
  width: 100%;
  border: none;
  background: ${({ $active }) => ($active ? 'var(--brand-primary-soft)' : 'transparent')};
  color: ${({ $active }) => ($active ? 'var(--brand-primary-dark)' : 'var(--brand-text)')};
  padding: 10px 12px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  cursor: pointer;
  text-align: left;
  font-size: 0.86rem;
  font-weight: 500;

  .left {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .group {
    font-size: 0.7rem;
    font-family: var(--font-mono);
    color: var(--brand-muted);
  }
`;

const Empty = styled.div`
  padding: 24px 16px;
  text-align: center;
  font-size: 0.84rem;
  color: var(--brand-muted);
`;

export function CommandPalette() {
  const navigate = useNavigate();
  const { subdomain } = useTenant();
  const { hasPermission, logout } = useAuth();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);

  const otherWorkspace = useMemo(
    () => DEMO_WORKSPACES.find((w) => w.subdomain !== subdomain) || null,
    [subdomain]
  );

  const actions = useMemo(() => {
    const items = [
      { id: 'dash', label: 'Dashboard', group: 'Navigate', icon: IconGrid, run: () => navigate('/dashboard') },
      { id: 'proj', label: 'Projects', group: 'Navigate', icon: IconFolder, run: () => navigate('/projects') },
      { id: 'sec', label: 'Security Lab', group: 'Navigate', icon: IconShield, run: () => navigate('/security-lab') },
      {
        id: 'roles',
        label: 'Roles & Access',
        group: 'Governance',
        icon: IconUsers,
        permission: PERMISSIONS.MANAGE_ROLES,
        run: () => navigate('/roles'),
      },
      {
        id: 'billing',
        label: 'Billing & Metering',
        group: 'Governance',
        icon: IconCreditCard,
        permission: PERMISSIONS.EDIT_BILLING,
        run: () => navigate('/billing'),
      },
      {
        id: 'settings',
        label: 'Workspace Settings',
        group: 'Governance',
        icon: IconSettings,
        permission: PERMISSIONS.MANAGE_ROLES,
        run: () => navigate('/settings'),
      },
      {
        id: 'theme',
        label: 'Open Theme Preview Sandbox',
        group: 'Customize',
        icon: IconPalette,
        permission: PERMISSIONS.MANAGE_ROLES,
        run: () => navigate('/settings#theme-sandbox'),
      },
      {
        id: 'hub',
        label: 'Control Plane Hub (localhost:5173)',
        group: 'Switch',
        icon: IconGlobe,
        run: () => {
          window.location.href = buildTenantUrl(null, '/');
        },
      },
    ];

    if (otherWorkspace) {
      items.push({
        id: 'switch-tenant',
        label: `Switch Tenant → ${otherWorkspace.name}`,
        group: 'Switch',
        icon: IconExternal,
        run: () => {
          window.location.href = buildTenantUrl(otherWorkspace.subdomain, '/dashboard');
        },
      });
    }

    items.push({
      id: 'logout',
      label: 'Sign Out',
      group: 'Account',
      icon: IconLogout,
      run: () => {
        logout();
        navigate('/login', { replace: true });
      },
    });

    return items.filter((item) => !item.permission || hasPermission(item.permission));
  }, [navigate, otherWorkspace, hasPermission, logout]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    return actions.filter(
      (a) => a.label.toLowerCase().includes(q) || a.group.toLowerCase().includes(q)
    );
  }, [actions, query]);

  useEffect(() => {
    const onGlobalKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    const onCustomOpen = () => setOpen(true);

    window.addEventListener('keydown', onGlobalKey);
    window.addEventListener('tenantos:open-palette', onCustomOpen);
    return () => {
      window.removeEventListener('keydown', onGlobalKey);
      window.removeEventListener('tenantos:open-palette', onCustomOpen);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!open) return null;

  const execute = (action) => {
    setOpen(false);
    action?.run?.();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((idx) => (filtered.length ? (idx + 1) % filtered.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((idx) => (filtered.length ? (idx - 1 + filtered.length) % filtered.length : 0));
    } else if (e.key === 'Enter' && filtered[activeIndex]) {
      e.preventDefault();
      execute(filtered[activeIndex]);
    }
  };

  return (
    <Overlay onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
      <Palette role="dialog" aria-modal="true" aria-label="Command palette" onKeyDown={handleKeyDown}>
        <SearchRow>
          <IconSearch size={17} style={{ color: 'var(--brand-muted)' }} />
          <input
            ref={inputRef}
            type="text"
            placeholder="Type a command or destination..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search commands"
          />
          <Kbd>ESC</Kbd>
        </SearchRow>

        <List>
          {filtered.length === 0 ? (
            <Empty>No matching commands found.</Empty>
          ) : (
            filtered.map((action, idx) => {
              const Icon = action.icon;
              return (
                <Item
                  key={action.id}
                  type="button"
                  $active={idx === activeIndex}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => execute(action)}
                >
                  <span className="left">
                    <Icon size={16} />
                    <span>{action.label}</span>
                  </span>
                  <span className="group">{action.group}</span>
                </Item>
              );
            })
          )}
        </List>
      </Palette>
    </Overlay>
  );
}

export default CommandPalette;
