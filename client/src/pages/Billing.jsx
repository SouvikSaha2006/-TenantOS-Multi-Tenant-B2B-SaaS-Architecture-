import React, { useCallback, useEffect, useState } from 'react';
import styled from 'styled-components';
import { useTenant } from '../context/TenantContext';
import {
  createBillingCheckout,
  fetchBillingUsage,
  triggerBillingSync,
} from '../services/billingService';
import { useToast } from '../components/Toast';
import { Badge } from '../components/Badge';
import { UsageChart } from '../components/UsageChart';
import {
  IconActivity,
  IconCreditCard,
  IconDatabase,
  IconExternal,
  IconRefresh,
  IconShieldCheck,
} from '../components/Icons';

const Page = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
`;

const Hero = styled.div`
  background: var(--brand-surface);
  border: 1px solid var(--brand-border);
  border-radius: 16px;
  padding: 24px 28px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
`;

const Title = styled.h2`
  margin: 0 0 6px;
  font-size: 1.2rem;
  font-weight: 800;
  color: var(--brand-text);
`;

const Sub = styled.p`
  margin: 0;
  font-size: 0.87rem;
  color: var(--brand-muted);
  max-width: 640px;
  line-height: 1.55;
`;

const Actions = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 16px;
`;

const MetricCard = styled.div`
  background: var(--brand-surface);
  border: 1px solid var(--brand-border);
  border-radius: 16px;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  box-shadow: var(--shadow-sm);

  .label {
    font-size: 0.76rem;
    font-weight: 600;
    color: var(--brand-muted);
  }

  .val {
    font-family: var(--font-mono);
    font-size: 1.25rem;
    font-weight: 700;
    color: var(--brand-text);
  }

  .note {
    font-size: 0.76rem;
    color: var(--brand-muted);
  }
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

const CardTitle = styled.h3`
  margin: 0 0 4px;
  font-size: 1rem;
  font-weight: 700;
  color: var(--brand-text);
`;

const ProgressTrack = styled.div`
  width: 100%;
  height: 12px;
  border-radius: 999px;
  background: #e2e8f0;
  overflow: hidden;
  margin: 10px 0 8px;
`;

const ProgressFill = styled.div`
  height: 100%;
  width: ${({ $pct }) => `${Math.max(0, Math.min(100, $pct))}%`};
  border-radius: 999px;
  background: ${({ $pct }) =>
    $pct >= 100 ? '#ef4444' : $pct >= 80 ? '#f59e0b' : 'var(--brand-primary)'};
  transition: width 0.35s ease, background 0.25s ease;
`;

const ProgressMeta = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.78rem;
  color: var(--brand-muted);
  flex-wrap: wrap;
  gap: 8px;
`;

const Roadmap = styled.div`
  background: var(--brand-surface);
  border: 1px dashed var(--brand-border);
  border-radius: 16px;
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const Row = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 0.86rem;
  color: var(--brand-text);
`;

export function Billing() {
  const { tenant } = useTenant();
  const toast = useToast();

  const [status, setStatus] = useState('loading'); // loading | live | unmounted | error
  const [usage, setUsage] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [checkingOut, setCheckingOut] = useState(false);

  const loadUsage = useCallback(async () => {
    setStatus('loading');
    setErrorMsg('');
    try {
      const data = await fetchBillingUsage();
      if (!data.available) {
        setUsage(null);
        setStatus('unmounted');
      } else {
        setUsage(data);
        setStatus('live');
      }
    } catch (err) {
      setErrorMsg(err?.message || 'Unable to load billing usage.');
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    loadUsage();
  }, [loadUsage]);

  const handleSync = async () => {
    setSyncing(true);
    try {
      const result = await triggerBillingSync();
      toast.success(
        result.message ||
          `Synced ${result.syncedBuckets} bucket(s) (${result.mode} mode).`,
        'Stripe Sync Complete'
      );
      await loadUsage();
    } catch (err) {
      if (err?.status === 404 || err?.status === 501) {
        toast.warning(
          'POST /api/billing/sync is awaiting backend-core Week 4 Commit 3.',
          'Route Not Mounted'
        );
      } else {
        toast.error(err?.message || 'Failed to sync billing usage.');
      }
    } finally {
      setSyncing(false);
    }
  };

  const handleCheckout = async () => {
    setCheckingOut(true);
    try {
      const result = await createBillingCheckout();
      if (result.url) {
        window.location.assign(result.url);
      } else {
        toast.info(
          result.message || 'Stripe Checkout is running in dry-run mode without a redirect URL.',
          'Dry-Run Mode'
        );
      }
    } catch (err) {
      if (err?.status === 503) {
        toast.warning(
          err?.message || 'Stripe keys are not configured on this server (dry-run sandbox mode).',
          'Stripe Dry-Run Sandbox'
        );
      } else if (err?.status === 404 || err?.status === 501) {
        toast.warning(
          'POST /api/billing/checkout is awaiting backend-core Week 4.',
          'Route Not Mounted'
        );
      } else {
        toast.error(err?.message || 'Unable to start Stripe Checkout.');
      }
    } finally {
      setCheckingOut(false);
    }
  };

  if (status === 'loading') {
    return (
      <Page>
        <Hero>
          <div>
            <Title>Stripe Metered Billing</Title>
            <Sub>Checking live billing telemetry from <code>GET /api/billing/usage</code>...</Sub>
          </div>
          <Badge tone="neutral" dot>
            Loading
          </Badge>
        </Hero>
      </Page>
    );
  }

  if (status === 'unmounted') {
    return (
      <Page>
        <Hero>
          <div>
            <Title>Stripe Metered Billing (Week 4 Shell)</Title>
            <Sub>
              No live Stripe billing endpoint is connected on <code>backend-core</code> yet (HTTP
              404 on <code>GET /api/billing/usage</code>). Rather than fabricating charges or
              invoices, this view shows an honest pending checklist ready for Week 4 backend
              Commits 2–3.
            </Sub>
          </div>
          <Actions>
            <Badge tone="warning" dot>
              Awaiting Backend Week 4 Route
            </Badge>
            <button type="button" className="btn btn-secondary btn-sm" onClick={loadUsage}>
              <IconRefresh size={14} /> Retry
            </button>
          </Actions>
        </Hero>

        <Grid>
          <MetricCard>
            <div className="label">Workspace Tenant</div>
            <div className="val">{tenant?.name || '—'}</div>
            <div className="note">Billing object omitted by /api/tenant/context</div>
          </MetricCard>
          <MetricCard>
            <div className="label">Metered Plan Tier</div>
            <div className="val">Not configured</div>
            <div className="note">Connect GET /api/billing/usage in Week 4</div>
          </MetricCard>
          <MetricCard>
            <div className="label">Current Cycle Usage</div>
            <div className="val">—</div>
            <div className="note">Awaiting live Stripe usage bucket rollup</div>
          </MetricCard>
        </Grid>

        <Roadmap>
          <div style={{ fontWeight: 700, fontSize: '0.96rem', marginBottom: 4 }}>
            Week 4 Integration Checklist
          </div>
          <Row>
            <IconCreditCard size={16} style={{ color: 'var(--brand-primary)' }} />
            Mount <code>GET /api/billing/usage</code>, <code>POST /api/billing/sync</code>, and{' '}
            <code>POST /api/billing/checkout</code>.
          </Row>
          <Row>
            <IconDatabase size={16} style={{ color: 'var(--brand-primary)' }} />
            Record hourly API usage buckets per isolated tenant database.
          </Row>
          <Row>
            <IconShieldCheck size={16} style={{ color: 'var(--brand-primary)' }} />
            Route is already protected by <code>PERMISSIONS.EDIT_BILLING</code> (Owner/Admin only).
          </Row>
        </Roadmap>
      </Page>
    );
  }

  if (status === 'error') {
    return (
      <Page>
        <Hero>
          <div>
            <Title>Stripe Metered Billing</Title>
            <Sub>{errorMsg}</Sub>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={loadUsage}>
            <IconRefresh size={14} /> Retry
          </button>
        </Hero>
      </Page>
    );
  }

  const pct = Number(usage.quotaPercent || 0);
  const quotaTone = pct >= 100 ? 'danger' : pct >= usage.warningThreshold ? 'warning' : 'success';
  const isLiveStripe = usage.stripeMode === 'live' || usage.stripeMode === 'test';

  return (
    <Page>
      <Hero>
        <div>
          <Title>Stripe Metered Billing Console</Title>
          <Sub>
            Live cycle metering for <strong>{tenant?.name || 'this workspace'}</strong> from{' '}
            <code>GET /api/billing/usage</code>. Sync pending hourly buckets to Stripe or launch
            Checkout below.
          </Sub>
        </div>
        <Actions>
          <Badge tone={isLiveStripe ? 'success' : 'warning'} dot>
            {isLiveStripe ? 'Live Test' : 'Dry-Run Sandbox'}
          </Badge>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={loadUsage}
            disabled={syncing || checkingOut}
          >
            <IconRefresh size={14} /> Refresh
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleCheckout}
            disabled={checkingOut || syncing}
          >
            <IconExternal size={14} />
            {checkingOut ? 'Opening...' : 'Open Stripe Checkout'}
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={handleSync}
            disabled={syncing || checkingOut}
          >
            <IconActivity size={14} />
            {syncing ? 'Syncing...' : 'Sync to Stripe Now'}
          </button>
        </Actions>
      </Hero>

      <Grid>
        <MetricCard>
          <div className="label">Current Plan</div>
          <div className="val">{usage.planName}</div>
          <div className="note">{tenant?.name || 'Active workspace'}</div>
        </MetricCard>

        <MetricCard>
          <div className="label">Cycle API Requests</div>
          <div className="val tabular-nums">{usage.totalRequests.toLocaleString()}</div>
          <div className="note">
            {usage.includedQuota > 0
              ? `of ${usage.includedQuota.toLocaleString()} included`
              : 'Unlimited / unmetered tier'}
          </div>
        </MetricCard>

        <MetricCard>
          <div className="label">Quota Used</div>
          <div className="val tabular-nums">{pct.toFixed(1)}%</div>
          <div className="note">
            <Badge tone={quotaTone} size="sm" dot>
              {pct >= 100
                ? 'Quota Exceeded'
                : pct >= usage.warningThreshold
                  ? `Warning (>= ${usage.warningThreshold}%)`
                  : 'Healthy'}
            </Badge>
          </div>
        </MetricCard>

        <MetricCard>
          <div className="label">Estimated Overage</div>
          <div className="val tabular-nums">${usage.overageEstimateUsd.toFixed(2)}</div>
          <div className="note">
            {usage.overageRateUsd > 0
              ? `$${usage.overageRateUsd.toFixed(4)} / extra req`
              : 'No overage rate set'}
          </div>
        </MetricCard>

        <MetricCard>
          <div className="label">Synced vs. Pending Buckets</div>
          <div className="val tabular-nums">
            {usage.syncedBuckets} / {usage.pendingBuckets}
          </div>
          <div className="note">Synced · Pending Stripe rollup</div>
        </MetricCard>
      </Grid>

      <Card>
        <CardHead>
          <div>
            <CardTitle>Cycle Quota Consumption</CardTitle>
            <Sub style={{ fontSize: '0.8rem' }}>
              Progress bar turns amber at {usage.warningThreshold}% and red at 100%.
            </Sub>
          </div>
          <Badge tone={quotaTone} mono size="sm">
            {pct.toFixed(1)}%
          </Badge>
        </CardHead>
        <ProgressTrack aria-label={`Quota usage ${pct.toFixed(1)} percent`}>
          <ProgressFill $pct={pct} />
        </ProgressTrack>
        <ProgressMeta>
          <span className="tabular-nums">
            {usage.totalRequests.toLocaleString()} requests used
          </span>
          <span className="tabular-nums">
            {usage.includedQuota > 0
              ? `${Math.max(0, usage.includedQuota - usage.totalRequests).toLocaleString()} remaining in cycle`
              : 'No hard quota cap configured'}
          </span>
        </ProgressMeta>
      </Card>

      <Card>
        <CardHead>
          <div>
            <CardTitle>Hourly API Traffic</CardTitle>
            <Sub style={{ fontSize: '0.8rem' }}>
              Pure inline SVG rollup from metered hourly buckets.
            </Sub>
          </div>
          <Badge tone="neutral" mono size="sm">
            {usage.buckets.length} bucket{usage.buckets.length === 1 ? '' : 's'}
          </Badge>
        </CardHead>
        <UsageChart buckets={usage.buckets} />
      </Card>
    </Page>
  );
}

export default Billing;
