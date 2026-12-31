import React, { useMemo, useState } from 'react';
import styled from 'styled-components';
import { useTenant } from '../context/TenantContext';
import { runRawProbe } from '../services/tenantService';
import { DEMO_WORKSPACES } from '../utils/permissions';
import { Badge } from './Badge';
import { IconGauge, IconPlay, IconShieldCheck, IconZap } from './Icons';

const Card = styled.div`
  background: var(--brand-surface);
  border: 1px solid var(--brand-border);
  border-radius: 16px;
  padding: 22px;
  box-shadow: var(--shadow-sm);
  display: flex;
  flex-direction: column;
  gap: 16px;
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

const Split = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 16px;
`;

const Panel = styled.div`
  border: 1px solid var(--brand-border);
  border-radius: 14px;
  padding: 16px;
  background: #f8fafc;
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const PanelHead = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
`;

const PanelTitle = styled.div`
  font-weight: 700;
  font-size: 0.88rem;
  color: var(--brand-text);
`;

const ControlRow = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
`;

const HeaderGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
`;

const HeaderStat = styled.div`
  padding: 8px 10px;
  border-radius: 8px;
  background: #ffffff;
  border: 1px solid var(--brand-border);

  .k {
    font-family: var(--font-mono);
    font-size: 0.65rem;
    color: var(--brand-muted);
  }

  .v {
    font-family: var(--font-mono);
    font-size: 0.82rem;
    font-weight: 700;
    color: var(--brand-text);
  }
`;

const Strip = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  min-height: 24px;
`;

const Chip = styled.span`
  font-family: var(--font-mono);
  font-size: 0.66rem;
  font-weight: 700;
  padding: 2px 6px;
  border-radius: 5px;
  background: ${({ $status }) =>
    $status === 429
      ? '#fef3c7'
      : $status >= 200 && $status < 300
        ? '#dcfce7'
        : '#fee2e2'};
  color: ${({ $status }) =>
    $status === 429
      ? '#92400e'
      : $status >= 200 && $status < 300
        ? '#166534'
        : '#991b1b'};
`;

const Note = styled.div`
  font-size: 0.76rem;
  color: var(--brand-muted);
  line-height: 1.45;
`;

export function NoisyNeighborLab({ onProbeComplete }) {
  const { subdomain } = useTenant();
  const activeSub = subdomain || 'crestline';
  const siblingSub = useMemo(() => {
    const match = DEMO_WORKSPACES.find((w) => w.subdomain !== activeSub);
    return match ? match.subdomain : activeSub === 'crestline' ? 'verdant' : 'crestline';
  }, [activeSub]);

  const [burstCount, setBurstCount] = useState(35);
  const [bursting, setBursting] = useState(false);
  const [statuses, setStatuses] = useState([]);
  const [rateHeaders, setRateHeaders] = useState({});
  const [hit429, setHit429] = useState(false);

  const [pinging, setPinging] = useState(false);
  const [siblingResult, setSiblingResult] = useState(null);

  const runBurst = async () => {
    setBursting(true);
    setStatuses([]);
    setRateHeaders({});
    setHit429(false);

    const collected = [];
    let latestHeaders = {};
    let throttled = false;

    const total = Math.max(5, Math.min(80, Number(burstCount) || 35));
    const batchSize = 3;

    try {
      for (let i = 0; i < total && !throttled; i += batchSize) {
        const count = Math.min(batchSize, total - i);
        const batch = await Promise.all(
          Array.from({ length: count }, () =>
            runRawProbe('/tenant/context', { method: 'GET', subdomain: activeSub })
          )
        );
        for (const res of batch) {
          collected.push(res.status);
          if (res.headers && Object.keys(res.headers).length > 0) {
            latestHeaders = res.headers;
          }
          if (res.status === 429) {
            throttled = true;
          }
        }
        setStatuses([...collected]);
        setRateHeaders({ ...latestHeaders });
        if (throttled) {
          setHit429(true);
          break;
        }
      }
    } finally {
      setBursting(false);
      onProbeComplete?.();
    }
  };

  const pingSibling = async () => {
    setPinging(true);
    try {
      const res = await runRawProbe('/tenant/context', { method: 'GET', subdomain: siblingSub });
      setSiblingResult(res);
    } finally {
      setPinging(false);
      onProbeComplete?.();
    }
  };

  const hasRateHeaders = Boolean(
    rateHeaders['x-ratelimit-limit'] || rateHeaders['x-ratelimit-remaining']
  );

  return (
    <Card>
      <Head>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <IconZap size={18} style={{ color: 'var(--brand-primary)' }} />
          <div>
            <Title>Noisy-Neighbor Rate-Limit Burst Tester</Title>
            <Sub>
              Prove per-tenant throttling isolates spikes on <code>{activeSub}</code> without
              impacting sibling tenant <code>{siblingSub}</code>.
            </Sub>
          </div>
        </div>
        <Badge tone={hit429 ? 'warning' : 'neutral'} size="sm" dot>
          {hit429 ? '429 Tripped' : 'Ready'}
        </Badge>
      </Head>

      <Split>
        <Panel>
          <PanelHead>
            <PanelTitle>Target Spike · {activeSub}</PanelTitle>
            <Badge tone="brand" mono size="sm">
              {activeSub}.localhost
            </Badge>
          </PanelHead>
          <ControlRow>
            <label htmlFor="burst-count" style={{ fontSize: '0.78rem', color: 'var(--brand-muted)' }}>
              Requests:
            </label>
            <input
              id="burst-count"
              className="field-input mono"
              type="number"
              min={5}
              max={80}
              value={burstCount}
              onChange={(e) => setBurstCount(e.target.value)}
              style={{ width: 78, padding: '6px 8px' }}
            />
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={runBurst}
              disabled={bursting}
            >
              <IconGauge size={14} />
              {bursting ? 'Bursting...' : `Burst ${burstCount} Requests`}
            </button>
          </ControlRow>

          <HeaderGrid>
            <HeaderStat>
              <div className="k">X-RateLimit-Limit</div>
              <div className="v">{rateHeaders['x-ratelimit-limit'] || '—'}</div>
            </HeaderStat>
            <HeaderStat>
              <div className="k">X-RateLimit-Remaining</div>
              <div className="v">{rateHeaders['x-ratelimit-remaining'] ?? '—'}</div>
            </HeaderStat>
            <HeaderStat>
              <div className="k">X-TenantOS-Quota-Percent</div>
              <div className="v">{rateHeaders['x-tenantos-quota-percent'] || '—'}</div>
            </HeaderStat>
            <HeaderStat>
              <div className="k">Retry-After</div>
              <div className="v">{rateHeaders['retry-after'] || '—'}</div>
            </HeaderStat>
          </HeaderGrid>

          <Strip aria-label="Burst HTTP status codes">
            {statuses.length === 0 ? (
              <Note>No burst executed yet.</Note>
            ) : (
              statuses.map((code, idx) => (
                <Chip key={idx} $status={code}>
                  {code}
                </Chip>
              ))
            )}
          </Strip>

          {statuses.length > 0 && !hit429 && !hasRateHeaders && (
            <Note>
              All {statuses.length} requests returned without <code>429</code> or{' '}
              <code>X-RateLimit-*</code> headers. Per-tenant rate-limiter headers are pending{' '}
              <code>backend-core</code> Commit 4.
            </Note>
          )}
        </Panel>

        <Panel>
          <PanelHead>
            <PanelTitle>Sibling Health Check · {siblingSub}</PanelTitle>
            <Badge tone="success" mono size="sm">
              {siblingSub}.localhost
            </Badge>
          </PanelHead>
          <Note>
            While <code>{activeSub}</code> is saturated or throttled (HTTP 429), ping{' '}
            <code>{siblingSub}</code> to verify it stays responsive with HTTP 200 OK.
          </Note>
          <div>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={pingSibling}
              disabled={pinging}
            >
              <IconPlay size={13} />
              {pinging ? 'Pinging...' : `Ping Sibling Tenant (${siblingSub})`}
            </button>
          </div>

          {siblingResult ? (
            <HeaderGrid>
              <HeaderStat>
                <div className="k">HTTP Status</div>
                <div className="v" style={{ color: siblingResult.status === 200 ? '#059669' : '#dc2626' }}>
                  {siblingResult.status} {siblingResult.status === 200 ? 'OK' : ''}
                </div>
              </HeaderStat>
              <HeaderStat>
                <div className="k">Latency</div>
                <div className="v">{siblingResult.latencyMs}ms</div>
              </HeaderStat>
            </HeaderGrid>
          ) : (
            <Note style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <IconShieldCheck size={14} style={{ color: '#10b981' }} />
              Waiting for sibling verification ping.
            </Note>
          )}
        </Panel>
      </Split>
    </Card>
  );
}

export default NoisyNeighborLab;
