import { useEffect, useState } from 'react';
import { AVAILABLE_ROLES, PERMISSIONS } from '../utils/permissions';
import {
  getTenantUsers,
  inviteTenantUser,
  updateUserRole,
  toggleUserFeatureFlag,
} from '../services/rbacService';
import FeatureToggle from '../components/FeatureToggle';
import ProtectedElement from '../components/ProtectedElement';

export default function RoleManagement() {
  const [users, setUsers] = useState([]);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('Viewer');

  useEffect(() => {
    getTenantUsers().then(setUsers);
  }, []);

  const handleInvite = async (e) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    const newUser = await inviteTenantUser({ email: inviteEmail, role: inviteRole });
    setUsers((prev) => [...prev, newUser]);
    setInviteEmail('');
  };

  const handleRoleChange = async (id, role) => {
    const updated = await updateUserRole(id, role);
    setUsers((prev) => prev.map((u) => (u.id === id ? updated : u)));
  };

  const handleToggle = async (id, flagKey) => {
    const updated = await toggleUserFeatureFlag(id, flagKey);
    setUsers((prev) => prev.map((u) => (u.id === id ? updated : u)));
  };

  return (
    <div>
      <h2 style={{ marginTop: 0, color: 'var(--brand-primary)' }}>
        Role Management & Feature Flags
      </h2>

      <ProtectedElement permission={PERMISSIONS.INVITE_USERS}>
        <form
          onSubmit={handleInvite}
          style={{
            display: 'flex',
            gap: '0.75rem',
            flexWrap: 'wrap',
            marginBottom: '1.5rem',
            background: 'var(--brand-surface)',
            padding: '1rem',
            borderRadius: '10px',
            border: '1px solid var(--brand-border)',
          }}
        >
          <input
            type="email"
            placeholder="Invite user by work email"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            required
            style={{
              flex: 1,
              minWidth: '220px',
              padding: '0.6rem 0.75rem',
              borderRadius: '6px',
              border: '1px solid var(--brand-border)',
            }}
          />
          <select
            value={inviteRole}
            onChange={(e) => setInviteRole(e.target.value)}
            style={{
              padding: '0.6rem 0.75rem',
              borderRadius: '6px',
              border: '1px solid var(--brand-border)',
            }}
          >
            {AVAILABLE_ROLES.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
          <button
            type="submit"
            style={{
              padding: '0.6rem 1.25rem',
              backgroundColor: 'var(--brand-primary)',
              color: '#fff',
              border: 'none',
              borderRadius: '6px',
              fontWeight: '600',
              cursor: 'pointer',
            }}
          >
            Invite User
          </button>
        </form>
      </ProtectedElement>

      <div style={{
        background: 'var(--brand-surface)',
        border: '1px solid var(--brand-border)',
        borderRadius: '10px',
        overflow: 'hidden',
      }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ backgroundColor: '#f1f5f9', textAlign: 'left', fontSize: '0.88rem' }}>
              <th style={{ padding: '0.85rem' }}>User Email</th>
              <th style={{ padding: '0.85rem' }}>Assigned Role</th>
              <th style={{ padding: '0.85rem' }}>Beta Dashboard</th>
              <th style={{ padding: '0.85rem' }}>Billing Access</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} style={{ borderTop: '1px solid var(--brand-border)' }}>
                <td style={{ padding: '0.85rem', fontSize: '0.92rem' }}>{u.email}</td>
                <td style={{ padding: '0.85rem' }}>
                  <select
                    value={u.role}
                    onChange={(e) => handleRoleChange(u.id, e.target.value)}
                    style={{
                      padding: '0.4rem 0.6rem',
                      borderRadius: '6px',
                      border: '1px solid var(--brand-border)',
                    }}
                  >
                    {AVAILABLE_ROLES.map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </td>
                <td style={{ padding: '0.85rem' }}>
                  <FeatureToggle
                    checked={u.flags.betaDashboard}
                    onChange={() => handleToggle(u.id, 'betaDashboard')}
                  />
                </td>
                <td style={{ padding: '0.85rem' }}>
                  <FeatureToggle
                    checked={u.flags.billingAccess}
                    onChange={() => handleToggle(u.id, 'billingAccess')}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}