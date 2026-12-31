import React, { useCallback, useEffect, useMemo, useState } from 'react';
import styled from 'styled-components';
import { fetchTenantTelemetry } from '../services/telemetryService';
import { Badge } from './Badge';
import { IconRefresh, IconShieldAlert } from './Icons';

const Card = styled.div`
  background: var(--brand-surface);
  border: 1px solid var(--brand-border);
  border-radius: 16px;
  padding: 22px;
  box-shadow: var(--shadow-sm);
  display: flex;
  flex-direction: column;
  gap: 14px;
`;

const Head = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
`;

const Title = styled.h3`
  margin: 0 0 2px;
  font-size: 0.98rem;
  font-weight: 700;
  color: var(--brand-text);
`;

const Sub = styled.div`
  font-size: 0.78rem;
  color: var(--brand-muted);
`;

const Controls = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
`;

const FilterPill = styled.button`
  padding: 5px 11px;
  border-radius: 999px;
  font-size: 0.74rem;
  font-weight: 600;
  cursor: pointer;
  border: 1px solid ${({ $active }) => ($active ? 'var(--brand-primary)' : 'var(--brand-border)')};
  background: ${({ $active }) => ($active ? 'var(--brand-primary-soft)' : '#ffffff')};
  color: ${({ $active }) => ($active ? 'var(--brand-primary-dark)' : 'var(--brand-muted)')};
`;

const List = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  max-height: 360px;
  overflow-y: auto;
`;

const EventRow = styled.div`
  padding: 11px 14px;
  border-radius: 10px;
  background: #f8fafc;
  border: 1px solid var(--brand-border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  font-size: 0.8rem;
`;

const EventLeft = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  min-width: 0;
`;

const PathCode = styled.code`
  font-family: var(--font-mono);
  font-size: 0.74rem;
  color: var(--brand-text);
`;

const EmptyBox = styled.div`
  padding: 18px;
  border-radius: 12px;
  border: 1px dashed var(--brand-border);
  background: #f8fafc;
  color: var(--brand-muted);
  font-size: 0.83rem;
  line-height: 1.5;
`;

function relativeTime(iso) {
  if (!iso) return '—';
  const diffSec = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (Number.isNaN(diffSec)) return '—';
  if (diffSec < 60) return `${diffSec}s ago`;
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ago`;
}

export function SecurityEventFeed({ refreshTrigger = 0 }) {
  const [loading, setLoading] = useState(true);
  const [telemetry, setTelemetry] = useState({ available: false, events: [] });
  const [filter, setFilter] = useState('ALL'); // ALL | 403 | 429

  const load = useCallback(async () => {
    setLoading(true);
    const data = await fetchTenantTelemetry();
    setTelemetry(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!refreshTrigger) return undefined;
    const timer = setTimeout(() => {
      load();
    }, 400);
    return () => clearTimeout(timer);
  }, [refreshTrigger, load]);

  const filtered = useMemo(() => {
    if (filter === 'ALL') return telemetry.events;
    return telemetry.events.filter((ev) => String(ev.statusCode) === filter);
  }, [telemetry.events, filter]);

  return (
    <Card>
      <Head>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <IconShieldAlert size={18} style={{ color: 'var(--brand-primary)' }} />
          <div>
            <Title>Live Security Event Feed</Title>
            <Sub>
              Streams blocked <code>403</code> &amp; <code>429</code> events from{' '}
              <code>GET /api/tenant/telemetry</code> (auto-refreshes after probes).
            </Sub>
          </div>
        </div>
        <Controls>
          {['ALL', '403', '429'].map((pill) => (
            <FilterPill
              key={pill}
              type="button"
              $active={filter === pill}
              onClick={() => setFilter(pill)}
            >
              {pill === 'ALL' ? 'All Events' : `HTTP ${pill}`}
            </FilterPill>
          ))}
          <button type="button" className="btn btn-secondary btn-sm" onClick={load}>
            <IconRefresh size={13} /> Refresh
          </button>
        </Controls>
      </Head>

      {loading ? (
        <EmptyBox>Loading security event stream...</EmptyBox>
      ) : !telemetry.available ? (
        <EmptyBox>
          <strong>Awaiting backend-core Week 4 Commit 5</strong> (
          <code>GET /api/tenant/telemetry</code> returned HTTP {telemetry.status || 404}). Blocked{' '}
          <code>CROSS_TENANT_REPLAY</code>, <code>RBAC_DENIED</code>, and <code>RATE_LIMIT</code>{' '}
          events will stream here automatically without fabricating any rows.
        </EmptyBox>
      ) : filtered.length === 0 ? (
        <EmptyBox>
          No {filter === 'ALL' ? '' : `HTTP ${filter} `}security events recorded yet. Run a probe
          or burst test above to see live events appear here.
        </EmptyBox>
      ) : (
        <List>
          {filtered.map((ev) => {
            const tone = ev.statusCode === 429 ? 'warning' : 'danger';
            return (
              <EventRow key={ev.id}>
                <EventLeft>
                  <Badge tone={tone} mono size="sm">
                    {ev.statusCode || '—'} · {ev.eventType}
                  </Badge>
                  <Badge tone="neutral" mono size="sm">
                    {ev.subdomain}
                  </Badge>
                  <PathCode>
                    {ev.method} {ev.path}
                  </PathCode>
                  {ev.message && (
                    <span style={{ color: 'var(--brand-muted)', fontSize: '0.76rem' }}>
                      {ev.message}
                    </span>
                  )}
                </EventLeft>
                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.72rem',
                    color: 'var(--brand-muted)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {relativeTime(ev.createdAt)}
                </span>
              </EventRow>
            );
          })}
        </List>
      )}
    </Card>
  );
}

export default SecurityEventFeed;
