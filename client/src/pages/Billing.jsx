import React from 'react';
import styled from 'styled-components';
import { useTenant } from '../context/TenantContext';
import { Badge } from '../components/Badge';
import { IconCreditCard, IconDatabase, IconShieldCheck } from '../components/Icons';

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

const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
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

  .label {
    font-size: 0.76rem;
    font-weight: 600;
    color: var(--brand-muted);
  }

  .val {
    font-family: var(--font-mono);
    font-size: 1.2rem;
    font-weight: 700;
    color: var(--brand-text);
  }

  .note {
    font-size: 0.76rem;
    color: var(--brand-muted);
  }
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

  return (
    <Page>
      <Hero>
        <div>
          <Title>Stripe Metered Billing (Week 4 Shell)</Title>
          <Sub>
            No live Stripe billing endpoint is connected on <code>backend-core</code> yet. Rather
            than fabricating charges or invoices, this view provides an honest preview shell ready
            for <code>frontend-feature</code> Week 4 integration.
          </Sub>
        </div>
        <Badge tone="warning" dot>
          Pending Week 4 Integration
        </Badge>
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
          <div className="note">Connect Stripe Price ID in Week 4</div>
        </MetricCard>
        <MetricCard>
          <div className="label">Current Cycle Usage</div>
          <div className="val">—</div>
          <div className="note">Awaiting live Stripe usage record webhook</div>
        </MetricCard>
      </Grid>

      <Roadmap>
        <div style={{ fontWeight: 700, fontSize: '0.96rem', marginBottom: 4 }}>
          Week 4 Integration Checklist
        </div>
        <Row>
          <IconCreditCard size={16} style={{ color: 'var(--brand-primary)' }} />
          Wire <code>POST /api/billing/checkout</code> and Customer Portal link inside this page.
        </Row>
        <Row>
          <IconDatabase size={16} style={{ color: 'var(--brand-primary)' }} />
          Report metered API &amp; storage usage per isolated tenant database.
        </Row>
        <Row>
          <IconShieldCheck size={16} style={{ color: 'var(--brand-primary)' }} />
          Route is already protected by <code>PERMISSIONS.EDIT_BILLING</code> (Owner/Admin only).
        </Row>
      </Roadmap>
    </Page>
  );
}

export default Billing;
