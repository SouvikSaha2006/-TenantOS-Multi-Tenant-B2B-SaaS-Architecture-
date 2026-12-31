import React, { useEffect, useState } from 'react';
import styled from 'styled-components';
import { Badge } from './Badge';
import { IconCheck, IconLock, IconX } from './Icons';

const Overlay = styled.div`
  position: fixed;
  inset: 0;
  z-index: 1200;
  background: rgba(15, 23, 42, 0.56);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
`;

const Modal = styled.div`
  width: 100%;
  max-width: 680px;
  max-height: 90vh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  background: var(--brand-surface);
  border: 1px solid var(--brand-border);
  border-radius: 18px;
  box-shadow: var(--shadow-lg);
`;

const Head = styled.div`
  padding: 18px 22px;
  border-bottom: 1px solid var(--brand-border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
`;

const Title = styled.h3`
  margin: 0;
  font-size: 1.05rem;
  font-weight: 800;
  color: var(--brand-text);
`;

const CloseBtn = styled.button`
  border: none;
  background: transparent;
  color: var(--brand-muted);
  cursor: pointer;
  padding: 6px;
  border-radius: 8px;
  display: inline-flex;

  &:hover {
    background: #f1f5f9;
    color: var(--brand-text);
  }
`;

const Body = styled.form`
  padding: 20px 22px;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

const FieldGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 14px;
`;

const ErrorBox = styled.div`
  padding: 10px 14px;
  border-radius: 10px;
  background: var(--status-danger-bg);
  border: 1px solid var(--status-danger-border);
  color: var(--status-danger-text);
  font-size: 0.82rem;
`;

const MatrixBox = styled.div`
  border: 1px solid var(--brand-border);
  border-radius: 12px;
  overflow: hidden;
`;

const MatrixTable = styled.table`
  width: 100%;
  border-collapse: collapse;

  th,
  td {
    padding: 10px 12px;
    border-bottom: 1px solid #f1f5f9;
    font-size: 0.8rem;
  }

  th {
    background: #f8fafc;
    font-size: 0.7rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--brand-muted);
    text-align: center;
  }

  th:first-child,
  td:first-child {
    text-align: left;
    font-family: var(--font-mono);
    font-weight: 600;
    color: var(--brand-text);
  }

  tr:last-child td {
    border-bottom: none;
  }
`;

const CheckBtn = styled.button`
  width: 28px;
  height: 28px;
  border-radius: 8px;
  border: 1px solid ${({ $checked }) => ($checked ? 'var(--brand-primary)' : 'var(--brand-border)')};
  background: ${({ $checked }) => ($checked ? 'var(--brand-primary-soft)' : '#ffffff')};
  color: ${({ $checked }) => ($checked ? 'var(--brand-primary-dark)' : '#cbd5e1')};
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: ${({ disabled }) => (disabled ? 'not-allowed' : 'pointer')};
  opacity: ${({ disabled }) => (disabled ? 0.65 : 1)};
`;

const Foot = styled.div`
  padding: 14px 22px;
  border-top: 1px solid var(--brand-border);
  background: #fafbfc;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
`;

function buildInitialPermissions(role, resources) {
  const map = {};
  for (const res of resources) {
    map[res] = new Set();
  }
  if (!role || !Array.isArray(role.permissions)) return map;

  for (const entry of role.permissions) {
    if (typeof entry === 'string') {
      const [resource, action] = entry.split(':');
      if (resource === '*') {
        for (const r of resources) {
          map[r].add(action || '*');
        }
      } else if (resource && action) {
        if (!map[resource]) map[resource] = new Set();
        map[resource].add(action);
      }
    } else if (entry && entry.resource && Array.isArray(entry.actions)) {
      if (entry.resource === '*') {
        for (const r of resources) {
          entry.actions.forEach((a) => map[r].add(a));
        }
      } else {
        if (!map[entry.resource]) map[entry.resource] = new Set();
        entry.actions.forEach((a) => map[entry.resource].add(a));
      }
    }
  }
  return map;
}

export function RoleEditorModal({
  isOpen,
  onClose,
  onSave,
  role = null,
  catalog = { resources: ['projects', 'roles', 'billing', 'settings', 'users'], actions: ['read', 'create', 'update', 'delete'] },
}) {
  const isEditing = Boolean(role);
  const isSystem = Boolean(role?.isSystem);
  const isOwnerRole = String(role?.slug || '').toLowerCase() === 'owner';

  const resources =
    catalog.resources?.length > 0
      ? catalog.resources
      : ['projects', 'roles', 'billing', 'settings', 'users'];
  const actions =
    catalog.actions?.length > 0 ? catalog.actions : ['read', 'create', 'update', 'delete'];

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [permMap, setPermMap] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setName(role?.name || '');
    setSlug(role?.slug || '');
    setDescription(role?.description || '');
    setPermMap(buildInitialPermissions(role, resources));
    setError('');
    setSaving(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, role]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const toggleAction = (resource, action) => {
    if (isOwnerRole) return;
    setPermMap((prev) => {
      const next = { ...prev };
      const set = new Set(next[resource] || []);
      if (set.has('*')) {
        set.delete('*');
        actions.forEach((a) => {
          if (a !== action) set.add(a);
        });
      } else if (set.has(action)) {
        set.delete(action);
      } else {
        set.add(action);
      }
      next[resource] = set;
      return next;
    });
  };

  const hasAction = (resource, action) => {
    const set = permMap[resource];
    if (!set) return false;
    return set.has('*') || set.has(action);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Role name is required.');
      return;
    }

    const permissions = Object.entries(permMap)
      .map(([resource, set]) => ({
        resource,
        actions: Array.from(set),
      }))
      .filter((item) => item.actions.length > 0);

    const payload = {
      name: name.trim(),
      description: description.trim(),
      ...(isSystem ? {} : slug.trim() ? { slug: slug.trim().toLowerCase() } : {}),
      ...(isOwnerRole ? {} : { permissions }),
    };

    setSaving(true);
    try {
      await onSave(payload);
      onClose?.();
    } catch (err) {
      setError(err?.message || 'Unable to save role.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Overlay onClick={(e) => e.target === e.currentTarget && onClose?.()}>
      <Modal role="dialog" aria-modal="true" aria-label={isEditing ? 'Edit Role' : 'Create Custom Role'}>
        <Head>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Title>{isEditing ? `Edit Role · ${role.name}` : 'Create Custom Role'}</Title>
            {isSystem && (
              <Badge tone="warning" size="sm">
                <IconLock size={11} /> System Role
              </Badge>
            )}
          </div>
          <CloseBtn type="button" onClick={onClose} aria-label="Close modal">
            <IconX size={18} />
          </CloseBtn>
        </Head>

        <Body id="role-editor-form" onSubmit={handleSubmit}>
          {error && <ErrorBox role="alert">{error}</ErrorBox>}

          <FieldGrid>
            <div>
              <label className="field-label" htmlFor="role-name">
                Role Name
              </label>
              <input
                id="role-name"
                className="field-input"
                type="text"
                placeholder="e.g. Security Auditor"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="field-label" htmlFor="role-slug">
                Slug {isSystem && '(locked)'}
              </label>
              <input
                id="role-slug"
                className="field-input mono"
                type="text"
                placeholder="auto-generated if blank"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                disabled={isSystem}
              />
            </div>
          </FieldGrid>

          <div>
            <label className="field-label" htmlFor="role-desc">
              Description
            </label>
            <input
              id="role-desc"
              className="field-input"
              type="text"
              placeholder="Briefly describe what this role can access"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div>
            <div className="field-label" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span>Permission Matrix</span>
              {isOwnerRole && (
                <span style={{ fontSize: '0.74rem', color: 'var(--brand-muted)', fontWeight: 500 }}>
                  Owner retains full wildcard access (*:*)
                </span>
              )}
            </div>
            <MatrixBox className="table-scroll">
              <MatrixTable>
                <thead>
                  <tr>
                    <th>Resource</th>
                    {actions.map((action) => (
                      <th key={action}>{action}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {resources.map((resource) => (
                    <tr key={resource}>
                      <td>{resource}</td>
                      {actions.map((action) => {
                        const checked = isOwnerRole || hasAction(resource, action);
                        return (
                          <td key={action} style={{ textAlign: 'center' }}>
                            <CheckBtn
                              type="button"
                              $checked={checked}
                              disabled={isOwnerRole}
                              onClick={() => toggleAction(resource, action)}
                              aria-label={`${resource}:${action}`}
                              aria-pressed={checked}
                            >
                              {checked ? <IconCheck size={14} /> : null}
                            </CheckBtn>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </MatrixTable>
            </MatrixBox>
          </div>
        </Body>

        <Foot>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
            Cancel
          </button>
          <button
            type="submit"
            form="role-editor-form"
            className="btn btn-primary btn-sm"
            disabled={saving}
          >
            {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Role'}
          </button>
        </Foot>
      </Modal>
    </Overlay>
  );
}

export default RoleEditorModal;
