import React, { useEffect, useState } from 'react';
import styled from 'styled-components';
import { fetchRbacUsers, updateRbacUserRole } from '../services/rbacService';
import {
  AVAILABLE_ROLES,
  PERMISSIONS,
  ROLE_PERMISSIONS,
  getRoleBadgeTone,
  getRoleLabel,
} from '../utils/permissions';
import { useToast } from '../components/Toast';
import { Badge } from '../components/Badge';
import { FeatureToggle } from '../components/FeatureToggle';
import { IconCheck, IconLock, IconRefresh, IconUsers } from '../components/Icons';

const Page = styled.div`
  display: flex;
  flex-direction: column;
  gap: 22px;
`;

const Card = styled.div`
  background: var(--brand-surface);
  border: 1px solid var(--brand-border);
  border-radius: 16px;
  padding: 22px;
  box-shadow: var(--shadow-sm);
`;

const CardHead = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
  flex-wrap: wrap;
`;

const Title = styled.h2`
  margin: 0 0 4px;
  font-size: 1.08rem;
  font-weight: 700;
  color: var(--brand-text);
`;

const Sub = styled.p`
  margin: 0;
  font-size: 0.84rem;
  color: var(--brand-muted);
`;

const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
  min-width: 620px;

  th,
  td {
    padding: 12px 14px;
    text-align: left;
    border-bottom: 1px solid #f1f5f9;
    font-size: 0.83rem;
  }

  th {
    font-size: 0.72rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--brand-muted);
    background: #f8fafc;
  }

  tr:last-child td {
    border-bottom: none;
  }
`;

const InfoBanner = styled.div`
  padding: 14px 16px;
  border-radius: 12px;
  background: #f8fafc;
  border: 1px dashed var(--brand-border);
  color: var(--brand-muted);
  font-size: 0.84rem;
  line-height: 1.5;
`;

const FlagGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 14px;
`;

const FlagCard = styled.div`
  padding: 16px;
  border-radius: 12px;
  background: #f8fafc;
  border: 1px solid var(--brand-border);
  display: flex;
  flex-direction: column;
  gap: 10px;
`;

const PERM_KEYS = Object.values(PERMISSIONS);

export function RoleManagement() {
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [adapterStatus, setAdapterStatus] = useState('loading'); // loading | live | unmounted | error
  const [flags, setFlags] = useState({ betaDashboard: false, billingAccess: false });

  const loadDirectory = async () => {
    setAdapterStatus('loading');
    try {
      const list = await fetchRbacUsers();
      setUsers(list);
      setAdapterStatus('live');
    } catch (err) {
      if (err?.status === 404 || err?.status === 501) {
        setAdapterStatus('unmounted');
      } else {
        setAdapterStatus('error');
      }
    }
  };

  useEffect(() => {
    loadDirectory();
  }, []);

  const handleRoleChange = async (userId, nextRole) => {
    try {
      await updateRbacUserRole(userId, nextRole);
      setUsers((prev) =>
        prev.map((u) => ((u._id || u.id) === userId ? { ...u, role: nextRole } : u))
      );
      toast.success(`Updated role to ${getRoleLabel(nextRole)}.`);
    } catch (err) {
      toast.error(err?.message || 'Unable to update user role.');
    }
  };

  return (
    <Page>
      <Card>
        <CardHead>
          <div>
            <Title>Week 3 · Active RBAC Permission Matrix</Title>
            <Sub>
              Shared contract across <code>frontend-core</code>, <code>frontend-feature</code>, and{' '}
              <code>backend-core</code>. Notice <code>member</code> maps equivalent to{' '}
              <code>manager</code>.
            </Sub>
          </div>
          <Badge tone="brand" dot>
            Week 3 Ready
          </Badge>
        </CardHead>

        <div className="table-scroll">
          <Table>
            <thead>
              <tr>
                <th>Permission Key</th>
                {AVAILABLE_ROLES.map((role) => (
                  <th key={role} style={{ textAlign: 'center' }}>
                    {getRoleLabel(role)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PERM_KEYS.map((perm) => (
                <tr key={perm}>
                  <td className="mono" style={{ fontSize: '0.76rem', fontWeight: 600 }}>
                    {perm}
                  </td>
                  {AVAILABLE_ROLES.map((role) => {
                    const allowed = (ROLE_PERMISSIONS[role] || []).includes(perm);
                    return (
                      <td key={role} style={{ textAlign: 'center' }}>
                        {allowed ? (
                          <span style={{ color: '#059669', display: 'inline-flex' }} title="Allowed">
                            <IconCheck size={16} />
                          </span>
                        ) : (
                          <span style={{ color: '#cbd5e1', display: 'inline-flex' }} title="Restricted">
                            <IconLock size={14} />
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      </Card>

      <Card>
        <CardHead>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <IconUsers size={18} style={{ color: 'var(--brand-primary)' }} />
            <div>
              <Title>Tenant User Directory Adapter</Title>
              <Sub>
                Live integration slot for <code>GET /api/rbac/users</code> &amp;{' '}
                <code>PATCH /api/rbac/users/:id/role</code>.
              </Sub>
            </div>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={loadDirectory}>
            <IconRefresh size={14} /> Refresh
          </button>
        </CardHead>

        {adapterStatus === 'loading' && <InfoBanner>Checking if /api/rbac/users is mounted...</InfoBanner>}

        {adapterStatus === 'unmounted' && (
          <InfoBanner>
            <strong>Optional backend-feature route not mounted on this server (HTTP 404).</strong>{' '}
            When <code>backend-feature</code> (Week 3 RBAC routes) is merged and running, this panel
            automatically renders the live tenant user directory and inline role reassignment dropdowns
            with zero code changes.
          </InfoBanner>
        )}

        {adapterStatus === 'error' && (
          <InfoBanner>
            Could not load <code>/api/rbac/users</code>. Verify your role has access or check server
            logs.
          </InfoBanner>
        )}

        {adapterStatus === 'live' && (
          <div className="table-scroll">
            <Table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Current Role</th>
                  <th>Reassign Role</th>
                </tr>
              </thead>
              <tbody>
                {users.length === 0 ? (
                  <tr>
                    <td colSpan={4} style={{ textAlign: 'center', color: 'var(--brand-muted)' }}>
                      No users returned from /api/rbac/users.
                    </td>
                  </tr>
                ) : (
                  users.map((u) => {
                    const id = u._id || u.id;
                    return (
                      <tr key={id}>
                        <td style={{ fontWeight: 600 }}>{u.name || '—'}</td>
                        <td className="mono" style={{ fontSize: '0.78rem' }}>
                          {u.email}
                        </td>
                        <td>
                          <Badge tone={getRoleBadgeTone(u.role)} size="sm">
                            {getRoleLabel(u.role)}
                          </Badge>
                        </td>
                        <td>
                          <select
                            className="field-select"
                            style={{ maxWidth: 160, padding: '6px 10px' }}
                            value={u.role}
                            onChange={(e) => handleRoleChange(id, e.target.value)}
                          >
                            {AVAILABLE_ROLES.map((r) => (
                              <option key={r} value={r}>
                                {getRoleLabel(r)}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </Table>
          </div>
        )}
      </Card>

      <Card>
        <CardHead>
          <div>
            <Title>Feature Flags Slot</Title>
            <Sub>
              Local preview of the compatible <code>FeatureToggle</code> component ready for Week 3
              tenant feature-flag persistence.
            </Sub>
          </div>
          <Badge tone="neutral" size="sm">
            Local Preview
          </Badge>
        </CardHead>

        <FlagGrid>
          <FlagCard>
            <FeatureToggle
              checked={flags.betaDashboard}
              onChange={(val) => setFlags((prev) => ({ ...prev, betaDashboard: val }))}
              label="betaDashboard"
            />
            <span style={{ fontSize: '0.78rem', color: 'var(--brand-muted)' }}>
              Enables upcoming analytics widgets once persisted via tenant settings API.
            </span>
          </FlagCard>
          <FlagCard>
            <FeatureToggle
              checked={flags.billingAccess}
              onChange={(val) => setFlags((prev) => ({ ...prev, billingAccess: val }))}
              label="billingAccess"
            />
            <span style={{ fontSize: '0.78rem', color: 'var(--brand-muted)' }}>
              Controls visibility of Week 4 Stripe metered billing controls for workspace admins.
            </span>
          </FlagCard>
        </FlagGrid>
      </Card>
    </Page>
  );
}

export default RoleManagement;
