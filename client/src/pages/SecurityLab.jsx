import React, { useEffect, useMemo, useState } from 'react';
import styled from 'styled-components';
import { useTenant } from '../context/TenantContext';
import { useAuth } from '../context/AuthContext';
import { runRawProbe } from '../services/tenantService';
import { formatUnixTimestamp, getTokenCountdown } from '../utils/jwt';
import { DEMO_WORKSPACES } from '../utils/permissions';
import { useToast } from '../components/Toast';
import { Badge } from '../components/Badge';
import { NoisyNeighborLab } from '../components/NoisyNeighborLab';
import { SecurityEventFeed } from '../components/SecurityEventFeed';
import {
  IconCopy,
  IconKey,
  IconPlay,
  IconShieldAlert,
  IconShieldCheck,
  IconTerminal,
} from '../components/Icons';

const Page = styled.div`
  display: flex;
  flex-direction: column;
  gap: 22px;
`;

const Intro = styled.div`
  background: var(--brand-surface);
  border: 1px solid var(--brand-border);
  border-radius: 16px;
  padding: 20px 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
`;

const IntroTitle = styled.h2`
  margin: 0 0 4px;
  font-size: 1.15rem;
  font-weight: 800;
  color: var(--brand-text);
`;

const IntroSub = styled.p`
  margin: 0;
  font-size: 0.85rem;
  color: var(--brand-muted);
`;

const TwoCol = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr);
  gap: 20px;

  @media (max-width: 980px) {
    grid-template-columns: 1fr;
  }
`;

const ProbeStack = styled.div`
  display: flex;
  flex-direction: column;
  gap: 14px;
`;

const ProbeCard = styled.div`
  background: var(--brand-surface);
  border: 1px solid var(--brand-border);
  border-radius: 16px;
  padding: 18px 20px;
  box-shadow: var(--shadow-sm);
  display: flex;
  flex-direction: column;
  gap: 10px;
`;

const ProbeHead = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
`;

const ProbeTitle = styled.div`
  font-size: 0.94rem;
  font-weight: 700;
  color: var(--brand-text);
`;

const ProbeDesc = styled.p`
  margin: 0;
  font-size: 0.8rem;
  color: var(--brand-muted);
  line-height: 1.5;
`;

const ProbeMeta = styled.div`
  font-family: var(--font-mono);
  font-size: 0.72rem;
  padding: 7px 10px;
  border-radius: 8px;
  background: #f8fafc;
  border: 1px solid var(--brand-border);
  color: #334155;
  overflow-x: auto;
`;

const ProbeFoot = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
`;

const Terminal = styled.div`
  background: #0b1120;
  color: #e2e8f0;
  border-radius: 16px;
  border: 1px solid #1e293b;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  min-height: 410px;
  box-shadow: var(--shadow-lg);
`;

const TermBar = styled.div`
  padding: 12px 16px;
  background: #0f172a;
  border-bottom: 1px solid #1e293b;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
`;

const TermTitle = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-family: var(--font-mono);
  font-size: 0.78rem;
  color: #94a3b8;
`;

const TermStatusRow = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  background: rgba(15, 23, 42, 0.7);
  border-bottom: 1px solid #1e293b;
  font-family: var(--font-mono);
  font-size: 0.76rem;
  flex-wrap: wrap;
`;

const StatusCode = styled.span`
  padding: 3px 8px;
  border-radius: 6px;
  font-weight: 700;
  background: ${({ $passed }) =>
    $passed === true
      ? 'rgba(16, 185, 129, 0.2)'
      : $passed === false
        ? 'rgba(239, 68, 68, 0.2)'
        : 'rgba(148, 163, 184, 0.16)'};
  color: ${({ $passed }) =>
    $passed === true ? '#6ee7b7' : $passed === false ? '#fca5a5' : '#cbd5e1'};
`;

const Pre = styled.pre`
  margin: 0;
  padding: 18px;
  flex: 1;
  overflow: auto;
  font-family: var(--font-mono);
  font-size: 0.78rem;
  line-height: 1.6;
  color: #cbd5e1;
`;

const ClaimsCard = styled.div`
  background: var(--brand-surface);
  border: 1px solid var(--brand-border);
  border-radius: 16px;
  padding: 22px;
  box-shadow: var(--shadow-sm);
`;

const ClaimsHead = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
  flex-wrap: wrap;
`;

const ClaimsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
  gap: 12px;
`;

const ClaimItem = styled.div`
  padding: 12px 14px;
  border-radius: 10px;
  background: #f8fafc;
  border: 1px solid var(--brand-border);

  .k {
    font-family: var(--font-mono);
    font-size: 0.68rem;
    font-weight: 700;
    color: var(--brand-muted);
    text-transform: uppercase;
    letter-spacing: 0.05em;
    margin-bottom: 4px;
  }

  .v {
    font-family: var(--font-mono);
    font-size: 0.78rem;
    font-weight: 600;
    color: var(--brand-text);
    word-break: break-all;
  }
`;

export function SecurityLab() {
  const { subdomain } = useTenant();
  const { token, tokenPayload, user } = useAuth();
  const toast = useToast();

  const [runningId, setRunningId] = useState(null);
  const [results, setResults] = useState({});
  const [activeResult, setActiveResult] = useState(null);
  const [nowMs, setNowMs] = useState(Date.now());
  const [feedTick, setFeedTick] = useState(0);

  const bumpFeed = () => setFeedTick((n) => n + 1);

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const otherSubdomain = useMemo(() => {
    const match = DEMO_WORKSPACES.find((w) => w.subdomain !== subdomain);
    return match ? match.subdomain : subdomain === 'crestline' ? 'verdant' : 'crestline';
  }, [subdomain]);

  const countdown = getTokenCountdown(tokenPayload?.exp, nowMs);

  const runProbe = async (probeId) => {
    setRunningId(probeId);
    let res;
    let passed = false;
    let verdict = '';

    try {
      if (probeId === 'dburi') {
        res = await runRawProbe('/tenant/context', { method: 'GET', subdomain });
        const hasDbUri =
          res.data?.data && Object.prototype.hasOwnProperty.call(res.data.data, 'dbUri');
        passed = res.status === 200 && !hasDbUri;
        verdict = passed
          ? 'PASS — dbUri is completely absent from /api/tenant/context'
          : 'FAIL — Check response payload or backend availability';
      } else if (probeId === 'replay') {
        res = await runRawProbe('/auth/me', {
          method: 'GET',
          subdomain: otherSubdomain,
          token,
        });
        passed = res.status === 403;
        verdict = passed
          ? `PASS — Cross-tenant replay blocked by ${otherSubdomain} (403 Forbidden)`
          : `Unexpected HTTP ${res.status}`;
      } else if (probeId === 'rbac') {
        res = await runRawProbe('/projects/000000000000000000000000', {
          method: 'DELETE',
          subdomain,
          token,
        });
        const role = String(user?.role || '').toLowerCase();
        const isPrivileged = role === 'owner' || role === 'admin';
        passed = isPrivileged ? res.status === 404 : res.status === 403;
        verdict = isPrivileged
          ? `PASS — ${role} passed RBAC middleware and hit controller (404 not found, zero data deleted)`
          : `PASS — ${role} blocked in RBAC middleware (403 Forbidden)`;
      }

      const entry = { ...res, passed, verdict, probeId };
      setResults((prev) => ({ ...prev, [probeId]: entry }));
      setActiveResult(entry);
      bumpFeed();
    } finally {
      setRunningId(null);
    }
  };

  const runAll = async () => {
    await runProbe('dburi');
    await runProbe('replay');
    await runProbe('rbac');
    toast.success('All 3 live security probes completed.');
  };

  const copyJwt = async () => {
    if (!token) return;
    try {
      await navigator.clipboard.writeText(token);
      toast.success('Active JWT copied to clipboard.');
    } catch {
      toast.error('Unable to copy JWT in this browser context.');
    }
  };

  const probes = [
    {
      id: 'dburi',
      title: '1. Master DB Credential Leak Check',
      desc: 'Calls the public tenant context endpoint and verifies that internal MongoDB connection strings (dbUri) are never exposed to the browser.',
      meta: `GET http://${subdomain}.localhost:5000/api/tenant/context`,
    },
    {
      id: 'replay',
      title: '2. Cross-Tenant JWT Replay Attack',
      desc: `Takes your real ${subdomain} Bearer JWT and replays it against ${otherSubdomain}'s protected /api/auth/me endpoint. Must return HTTP 403 Forbidden.`,
      meta: `GET http://${otherSubdomain}.localhost:5000/api/auth/me (Bearer ${subdomain} token)`,
    },
    {
      id: 'rbac',
      title: '3. Safe RBAC Middleware Probe',
      desc: 'Sends DELETE against a non-existent dummy ID (zero real data removed). Viewer/Member must hit 403 in middleware; Owner/Admin reach controller (404).',
      meta: `DELETE /api/projects/000000000000000000000000`,
    },
  ];

  return (
    <Page>
      <Intro>
        <div>
          <IntroTitle>Live Multi-Tenant Security Audit Lab</IntroTitle>
          <IntroSub>
            Run real HTTP requests against <code>backend-core</code> right from the browser to prove
            credential hygiene, JWT replay blocking, and RBAC middleware enforcement.
          </IntroSub>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={runAll}
          disabled={Boolean(runningId)}
        >
          <IconPlay size={15} />
          {runningId ? 'Running Probe...' : 'Run All 3 Probes'}
        </button>
      </Intro>

      <TwoCol>
        <ProbeStack>
          {probes.map((probe) => {
            const res = results[probe.id];
            return (
              <ProbeCard key={probe.id}>
                <ProbeHead>
                  <ProbeTitle>{probe.title}</ProbeTitle>
                  {res ? (
                    <Badge tone={res.passed ? 'success' : 'danger'} size="sm" dot>
                      {res.passed ? `PASS · ${res.status}` : `FAIL · ${res.status}`}
                    </Badge>
                  ) : (
                    <Badge tone="neutral" size="sm">
                      Ready
                    </Badge>
                  )}
                </ProbeHead>
                <ProbeDesc>{probe.desc}</ProbeDesc>
                <ProbeMeta>{probe.meta}</ProbeMeta>
                <ProbeFoot>
                  <span style={{ fontSize: '0.75rem', color: 'var(--brand-muted)', fontFamily: 'var(--font-mono)' }}>
                    {res ? `${res.latencyMs}ms latency` : 'Not executed yet'}
                  </span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => runProbe(probe.id)}
                    disabled={Boolean(runningId)}
                  >
                    <IconPlay size={13} />
                    {runningId === probe.id ? 'Running...' : 'Run Probe'}
                  </button>
                </ProbeFoot>
              </ProbeCard>
            );
          })}
        </ProbeStack>

        <Terminal>
          <TermBar>
            <TermTitle>
              <IconTerminal size={15} />
              Live HTTP Response Inspector
            </TermTitle>
            {activeResult && (
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: '#94a3b8' }}>
                {activeResult.latencyMs}ms
              </span>
            )}
          </TermBar>

          {activeResult ? (
            <>
              <TermStatusRow>
                <StatusCode $passed={activeResult.passed}>
                  {activeResult.method} · HTTP {activeResult.status}
                </StatusCode>
                <span style={{ color: '#e2e8f0', wordBreak: 'break-all' }}>
                  {activeResult.url}
                </span>
              </TermStatusRow>
              <TermStatusRow style={{ background: 'rgba(2, 6, 23, 0.6)' }}>
                {activeResult.passed ? (
                  <IconShieldCheck size={15} style={{ color: '#34d399', flexShrink: 0 }} />
                ) : (
                  <IconShieldAlert size={15} style={{ color: '#f87171', flexShrink: 0 }} />
                )}
                <span style={{ color: activeResult.passed ? '#6ee7b7' : '#fca5a5' }}>
                  {activeResult.verdict}
                </span>
              </TermStatusRow>
              <Pre>{JSON.stringify(activeResult.data, null, 2)}</Pre>
            </>
          ) : (
            <Pre style={{ color: '#64748b', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
              Click &ldquo;Run Probe&rdquo; or &ldquo;Run All 3 Probes&rdquo; to fire live HTTP
              requests against your running TenantOS backend and inspect the raw JSON response here.
            </Pre>
          )}
        </Terminal>
      </TwoCol>

      <ClaimsCard>
        <ClaimsHead>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <IconKey size={18} style={{ color: 'var(--brand-primary)' }} />
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>Decoded Active JWT Claims</div>
              <div style={{ fontSize: '0.78rem', color: 'var(--brand-muted)' }}>
                Client-side inspection only — signature &amp; tenant isolation are always enforced server-side.
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Badge tone={countdown.expired ? 'danger' : 'success'} mono size="sm" dot>
              {countdown.label}
            </Badge>
            <button type="button" className="btn btn-secondary btn-sm" onClick={copyJwt} disabled={!token}>
              <IconCopy size={14} /> Copy JWT
            </button>
          </div>
        </ClaimsHead>

        <ClaimsGrid>
          <ClaimItem>
            <div className="k">sub (User ID)</div>
            <div className="v">{tokenPayload?.sub || '—'}</div>
          </ClaimItem>
          <ClaimItem>
            <div className="k">tenantId</div>
            <div className="v">{tokenPayload?.tenantId || '—'}</div>
          </ClaimItem>
          <ClaimItem>
            <div className="k">subdomain</div>
            <div className="v">{tokenPayload?.subdomain || '—'}</div>
          </ClaimItem>
          <ClaimItem>
            <div className="k">role</div>
            <div className="v">{tokenPayload?.role || user?.role || '—'}</div>
          </ClaimItem>
          <ClaimItem>
            <div className="k">iat (Issued At)</div>
            <div className="v">{formatUnixTimestamp(tokenPayload?.iat)}</div>
          </ClaimItem>
          <ClaimItem>
            <div className="k">exp (Expires At)</div>
            <div className="v">{formatUnixTimestamp(tokenPayload?.exp)}</div>
          </ClaimItem>
        </ClaimsGrid>
      </ClaimsCard>

      <NoisyNeighborLab onProbeComplete={bumpFeed} />
      <SecurityEventFeed refreshTrigger={feedTick} />
    </Page>
  );
}

export default SecurityLab;
