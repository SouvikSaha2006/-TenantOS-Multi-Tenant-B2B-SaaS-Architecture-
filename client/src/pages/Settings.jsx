import React, { useEffect, useState } from 'react';
import styled from 'styled-components';
import { useTenant } from '../context/TenantContext';
import { fetchAuditLogs, updateTenantBranding } from '../services/rbacService';
import { useToast } from '../components/Toast';
import { Badge } from '../components/Badge';
import { ThemeSandboxCard } from '../components/ThemeSandboxCard';
import { IconPalette, IconRefresh, IconShield } from '../components/Icons';

const Page = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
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
  font-size: 1.05rem;
  font-weight: 700;
  color: var(--brand-text);
`;

const Sub = styled.p`
  margin: 0;
  font-size: 0.83rem;
  color: var(--brand-muted);
`;

const FormGrid = styled.form`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 16px;
  align-items: end;
`;

const ColorField = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;

  input[type='color'] {
    width: 44px;
    height: 40px;
    padding: 2px;
    border-radius: 8px;
    border: 1px solid var(--brand-border);
    background: #fff;
    cursor: pointer;
  }
`;

const Notice = styled.div`
  padding: 13px 16px;
  border-radius: 12px;
  background: #f8fafc;
  border: 1px dashed var(--brand-border);
  font-size: 0.83rem;
  color: var(--brand-muted);
  line-height: 1.5;
`;

const LogList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const LogRow = styled.div`
  padding: 10px 12px;
  border-radius: 10px;
  background: #f8fafc;
  border: 1px solid var(--brand-border);
  font-family: var(--font-mono);
  font-size: 0.76rem;
  color: var(--brand-text);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
`;

export function Settings() {
  const { tenant, refreshTenant } = useTenant();
  const toast = useToast();

  const [primaryColor, setPrimaryColor] = useState(tenant?.branding?.primaryColor || '#2563EB');
  const [secondaryColor, setSecondaryColor] = useState(tenant?.branding?.secondaryColor || '#1E293B');
  const [saving, setSaving] = useState(false);

  const [logs, setLogs] = useState([]);
  const [logsStatus, setLogsStatus] = useState('loading');

  useEffect(() => {
    setPrimaryColor(tenant?.branding?.primaryColor || '#2563EB');
    setSecondaryColor(tenant?.branding?.secondaryColor || '#1E293B');
  }, [tenant]);

  const loadLogs = async () => {
    setLogsStatus('loading');
    try {
      const data = await fetchAuditLogs(50);
      setLogs(data);
      setLogsStatus('live');
    } catch (err) {
      if (err?.status === 404 || err?.status === 501) {
        setLogsStatus('unmounted');
      } else {
        setLogsStatus('error');
      }
    }
  };

  useEffect(() => {
    loadLogs();
  }, []);

  const handleSaveBranding = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateTenantBranding({ primaryColor, secondaryColor });
      await refreshTenant();
      toast.success('Branding updated and reloaded from server.');
    } catch (err) {
      if (err?.status === 404 || err?.status === 501) {
        toast.warning(
          'PATCH /api/settings/branding is not mounted on backend-core yet.',
          'Optional Route Unavailable'
        );
      } else {
        toast.error(err?.message || 'Unable to update branding.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Page>
      <Card>
        <CardHead>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <IconPalette size={18} style={{ color: 'var(--brand-primary)' }} />
            <div>
              <Title>White-Label Branding</Title>
              <Sub>
                Reads live colors from <code>/api/tenant/context</code>. Saving calls optional{' '}
                <code>PATCH /api/settings/branding</code>.
              </Sub>
            </div>
          </div>
          <Badge tone="brand" size="sm" mono>
            {tenant?.branding?.primaryColor || '#2563EB'}
          </Badge>
        </CardHead>

        <FormGrid onSubmit={handleSaveBranding}>
          <div>
            <label className="field-label" htmlFor="primary-color">
              Primary Color
            </label>
            <ColorField>
              <input
                type="color"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                aria-label="Primary color picker"
              />
              <input
                id="primary-color"
                className="field-input mono"
                type="text"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
              />
            </ColorField>
          </div>

          <div>
            <label className="field-label" htmlFor="secondary-color">
              Secondary Color
            </label>
            <ColorField>
              <input
                type="color"
                value={secondaryColor}
                onChange={(e) => setSecondaryColor(e.target.value)}
                aria-label="Secondary color picker"
              />
              <input
                id="secondary-color"
                className="field-input mono"
                type="text"
                value={secondaryColor}
                onChange={(e) => setSecondaryColor(e.target.value)}
              />
            </ColorField>
          </div>

          <div>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Branding'}
            </button>
          </div>
        </FormGrid>
      </Card>

      <ThemeSandboxCard />

      <Card>
        <CardHead>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <IconShield size={18} style={{ color: 'var(--brand-primary)' }} />
            <div>
              <Title>Security Audit Logs Adapter</Title>
              <Sub>
                Reads optional <code>GET /api/settings/audit-logs?limit=50</code> when mounted.
              </Sub>
            </div>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={loadLogs}>
            <IconRefresh size={14} /> Refresh
          </button>
        </CardHead>

        {logsStatus === 'loading' && <Notice>Checking audit log endpoint...</Notice>}

        {logsStatus === 'unmounted' && (
          <Notice>
            <strong>Optional route not mounted on backend-core (HTTP 404).</strong> Merge{' '}
            <code>backend-feature</code> to stream live tenant security audit logs here.
          </Notice>
        )}

        {logsStatus === 'error' && (
          <Notice>Unable to retrieve audit logs from the backend server.</Notice>
        )}

        {logsStatus === 'live' && (
          <LogList>
            {logs.length === 0 ? (
              <Notice>No audit events recorded yet.</Notice>
            ) : (
              logs.map((entry, idx) => (
                <LogRow key={entry._id || entry.id || idx}>
                  <span>{entry.action || entry.event || JSON.stringify(entry)}</span>
                  <span style={{ color: 'var(--brand-muted)' }}>
                    {entry.createdAt ? new Date(entry.createdAt).toLocaleString() : ''}
                  </span>
                </LogRow>
              ))
            )}
          </LogList>
        )}
      </Card>
    </Page>
  );
}

export default Settings;
