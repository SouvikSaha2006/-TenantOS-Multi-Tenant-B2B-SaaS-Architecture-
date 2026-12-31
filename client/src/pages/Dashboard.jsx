import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import styled from 'styled-components';
import { useTenant } from '../context/TenantContext';
import { useAuth } from '../context/AuthContext';
import { listProjects } from '../services/projectService';
import { fetchBillingUsage } from '../services/billingService';
import { PERMISSIONS, getRoleBadgeTone, getRoleLabel } from '../utils/permissions';
import { Badge } from '../components/Badge';
import { ProtectedElement } from '../components/ProtectedElement';
import { PoolTelemetryCard } from '../components/PoolTelemetryCard';
import {
  IconActivity,
  IconArrowRight,
  IconBarChart,
  IconCheck,
  IconDatabase,
  IconFolder,
  IconLock,
  IconPlus,
  IconShield,
  IconShieldCheck,
} from '../components/Icons';

const Page = styled.div`
  display: flex;
  flex-direction: column;
  gap: 24px;
`;

const Hero = styled.section`
  background: var(--brand-gradient);
  border-radius: 20px;
  padding: 28px 32px;
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  box-shadow: var(--brand-glow);
  flex-wrap: wrap;

  @media (max-width: 640px) {
    padding: 22px 20px;
  }
`;

const HeroLeft = styled.div`
  max-width: 600px;
`;

const HeroTag = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 4px 11px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.16);
  font-family: var(--font-mono);
  font-size: 0.72rem;
  font-weight: 600;
  margin-bottom: 12px;
`;

const HeroTitle = styled.h2`
  margin: 0 0 8px;
  font-size: clamp(1.35rem, 2.4vw, 1.85rem);
  font-weight: 800;
  letter-spacing: -0.02em;
`;

const HeroSub = styled.p`
  margin: 0;
  font-size: 0.92rem;
  color: rgba(255, 255, 255, 0.88);
  line-height: 1.5;
`;

const HeroActions = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
`;

const HeroBtnWhite = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  border-radius: 10px;
  background: #ffffff;
  color: var(--brand-secondary);
  font-size: 0.85rem;
  font-weight: 700;
  text-decoration: none;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);

  &:hover {
    background: #f8fafc;
  }
`;

const HeroBtnGhost = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.14);
  color: #ffffff;
  border: 1px solid rgba(255, 255, 255, 0.28);
  font-size: 0.85rem;
  font-weight: 600;
  text-decoration: none;

  &:hover {
    background: rgba(255, 255, 255, 0.22);
  }
`;

const KpiGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 16px;
`;

const KpiCard = styled.div`
  background: var(--brand-surface);
  border: 1px solid var(--brand-border);
  border-radius: 16px;
  padding: 20px;
  box-shadow: var(--shadow-sm);
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
`;

const KpiTop = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
`;

const KpiLabel = styled.span`
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--brand-muted);
`;

const KpiIcon = styled.div`
  width: 34px;
  height: 34px;
  border-radius: 10px;
  background: var(--brand-primary-soft);
  color: var(--brand-primary);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
`;

const KpiValue = styled.div`
  font-size: ${({ $mono }) => ($mono ? '1.05rem' : '1.75rem')};
  font-family: ${({ $mono }) => ($mono ? 'var(--font-mono)' : 'inherit')};
  font-weight: 800;
  color: var(--brand-text);
  letter-spacing: -0.02em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const KpiFoot = styled.div`
  font-size: 0.76rem;
  color: var(--brand-muted);
`;

const Bento = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1.45fr) minmax(300px, 1fr);
  gap: 20px;

  @media (max-width: 980px) {
    grid-template-columns: 1fr;
  }
`;

const Card = styled.div`
  background: var(--brand-surface);
  border: 1px solid var(--brand-border);
  border-radius: 16px;
  padding: 22px;
  box-shadow: var(--shadow-sm);
  min-width: 0;
`;

const CardHead = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 18px;
`;

const CardTitle = styled.h3`
  margin: 0;
  font-size: 1rem;
  font-weight: 700;
  color: var(--brand-text);
`;

const CardLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--brand-primary-dark);
  text-decoration: none;

  &:hover {
    text-decoration: underline;
  }
`;

const ProjectRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 13px 0;
  border-bottom: 1px solid #f1f5f9;

  &:last-child {
    border-bottom: none;
    padding-bottom: 0;
  }

  &:first-of-type {
    padding-top: 2px;
  }
`;

const ProjInfo = styled.div`
  min-width: 0;
  flex: 1;
`;

const ProjName = styled.div`
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--brand-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const ProjDesc = styled.div`
  font-size: 0.78rem;
  color: var(--brand-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  margin-top: 2px;
`;

const EmptyBox = styled.div`
  padding: 28px 16px;
  text-align: center;
  border: 1px dashed var(--brand-border);
  border-radius: 12px;
  color: var(--brand-muted);
  font-size: 0.86rem;
`;

const SideStack = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
`;

const DonutWrap = styled.div`
  display: flex;
  align-items: center;
  gap: 20px;
  flex-wrap: wrap;
`;

const Legend = styled.div`
  flex: 1;
  min-width: 140px;
  display: flex;
  flex-direction: column;
  gap: 10px;
`;

const LegendRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.82rem;

  .left {
    display: flex;
    align-items: center;
    gap: 8px;
    color: var(--brand-text);
    font-weight: 500;
  }

  .swatch {
    width: 10px;
    height: 10px;
    border-radius: 3px;
    background: ${({ $color }) => $color};
  }

  .count {
    font-family: var(--font-mono);
    font-weight: 700;
    color: var(--brand-text);
  }
`;

const MatrixList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 9px;
`;

const MatrixRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 9px 12px;
  border-radius: 10px;
  background: ${({ $allowed }) => ($allowed ? 'var(--status-success-bg)' : '#f8fafc')};
  border: 1px solid
    ${({ $allowed }) => ($allowed ? 'var(--status-success-border)' : 'var(--brand-border)')};
  font-size: 0.8rem;

  .op {
    display: flex;
    align-items: center;
    gap: 8px;
    font-weight: 600;
    color: var(--brand-text);
  }

  code {
    font-size: 0.7rem;
    padding: 2px 6px;
    border-radius: 5px;
    background: rgba(15, 23, 42, 0.06);
  }
`;

function StatusDonut({ active, completed, archived }) {
  const total = active + completed + archived;
  const r = 42;
  const circumference = 2 * Math.PI * r;

  const segments =
    total > 0
      ? [
          { key: 'active', value: active, color: 'var(--brand-primary)' },
          { key: 'completed', value: completed, color: '#10b981' },
          { key: 'archived', value: archived, color: '#94a3b8' },
        ]
      : [];

  let offset = 0;

  return (
    <svg width="116" height="116" viewBox="0 0 116 116" aria-label="Project status distribution">
      <circle
        cx="58"
        cy="58"
        r={r}
        fill="none"
        stroke="#e2e8f0"
        strokeWidth="14"
      />
      {segments.map((seg) => {
        if (seg.value === 0) return null;
        const dash = (seg.value / total) * circumference;
        const currentOffset = offset;
        offset += dash;
        return (
          <circle
            key={seg.key}
            cx="58"
            cy="58"
            r={r}
            fill="none"
            stroke={seg.color}
            strokeWidth="14"
            strokeDasharray={`${dash} ${circumference - dash}`}
            strokeDashoffset={-currentOffset}
            transform="rotate(-90 58 58)"
            style={{ transition: 'stroke-dasharray 0.4s ease' }}
          />
        );
      })}
      <text
        x="58"
        y="55"
        textAnchor="middle"
        fontSize="22"
        fontWeight="800"
        fill="#0f172a"
        fontFamily="var(--font-sans)"
      >
        {total}
      </text>
      <text
        x="58"
        y="71"
        textAnchor="middle"
        fontSize="10"
        fontWeight="600"
        fill="#64748b"
        fontFamily="var(--font-sans)"
      >
        TOTAL
      </text>
    </svg>
  );
}

const STATUS_TONE = {
  active: 'brand',
  completed: 'success',
  archived: 'neutral',
};

const TelemetryStrip = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
  gap: 20px;
`;

const QuotaTrack = styled.div`
  width: 100%;
  height: 10px;
  border-radius: 999px;
  background: #e2e8f0;
  overflow: hidden;
  margin: 12px 0 8px;
`;

const QuotaFill = styled.div`
  height: 100%;
  width: ${({ $pct }) => `${Math.max(0, Math.min(100, $pct))}%`};
  border-radius: 999px;
  background: ${({ $pct }) =>
    $pct >= 100 ? '#ef4444' : $pct >= 80 ? '#f59e0b' : 'var(--brand-primary)'};
  transition: width 0.35s ease;
`;

export function Dashboard() {
  const { tenant, subdomain } = useTenant();
  const { user, hasPermission } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [billing, setBilling] = useState({ status: 'loading', data: null });

  useEffect(() => {
    let active = true;
    setLoading(true);
    listProjects()
      .then((res) => {
        if (!active) return;
        setProjects(res.items);
        setError('');
      })
      .catch((err) => {
        if (!active) return;
        setError(err?.message || 'Unable to load tenant projects.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetchBillingUsage()
      .then((data) => {
        if (!active) return;
        if (!data.available) {
          setBilling({ status: 'unmounted', data: null });
        } else {
          setBilling({ status: 'live', data });
        }
      })
      .catch(() => {
        if (!active) return;
        setBilling({ status: 'unmounted', data: null });
      });
    return () => {
      active = false;
    };
  }, []);

  const counts = useMemo(() => {
    return projects.reduce(
      (acc, p) => {
        const s = String(p.status || 'active').toLowerCase();
        if (s === 'completed') acc.completed += 1;
        else if (s === 'archived') acc.archived += 1;
        else acc.active += 1;
        return acc;
      },
      { active: 0, completed: 0, archived: 0 }
    );
  }, [projects]);

  const dbName = subdomain ? `tenantos_${subdomain.replace(/-/g, '_')}` : 'tenantos_master';

  const matrix = [
    { method: 'GET', label: 'Read Projects', allowed: hasPermission(PERMISSIONS.PROJECTS_READ) },
    { method: 'POST', label: 'Create Projects', allowed: hasPermission(PERMISSIONS.PROJECTS_CREATE) },
    { method: 'PATCH', label: 'Update Projects', allowed: hasPermission(PERMISSIONS.PROJECTS_UPDATE) },
    { method: 'DELETE', label: 'Delete Projects', allowed: hasPermission(PERMISSIONS.PROJECTS_DELETE) },
  ];

  return (
    <Page>
      <Hero>
        <HeroLeft>
          <HeroTag>
            <IconShieldCheck size={13} />
            {tenant?.name} · {subdomain}.localhost
          </HeroTag>
          <HeroTitle>Welcome back, {user?.name?.split(' ')[0] || 'there'}</HeroTitle>
          <HeroSub>
            You are signed in as <strong>{getRoleLabel(user?.role)}</strong> inside an isolated
            MongoDB workspace. Branding and permissions update dynamically from live backend APIs.
          </HeroSub>
        </HeroLeft>
        <HeroActions>
          <ProtectedElement permission={PERMISSIONS.PROJECTS_CREATE}>
            <HeroBtnWhite to="/projects">
              <IconPlus size={16} />
              Manage Projects
            </HeroBtnWhite>
          </ProtectedElement>
          <HeroBtnGhost to="/security-lab">
            <IconShield size={16} />
            Open Security Lab
          </HeroBtnGhost>
        </HeroActions>
      </Hero>

      <KpiGrid>
        <KpiCard>
          <KpiTop>
            <KpiLabel>Total Projects</KpiLabel>
            <KpiIcon>
              <IconFolder size={17} />
            </KpiIcon>
          </KpiTop>
          <KpiValue className="tabular-nums">{loading ? '—' : projects.length}</KpiValue>
          <KpiFoot>Live count from GET /api/projects</KpiFoot>
        </KpiCard>

        <KpiCard>
          <KpiTop>
            <KpiLabel>Active Projects</KpiLabel>
            <KpiIcon>
              <IconActivity size={17} />
            </KpiIcon>
          </KpiTop>
          <KpiValue className="tabular-nums">{loading ? '—' : counts.active}</KpiValue>
          <KpiFoot>{counts.completed} completed · {counts.archived} archived</KpiFoot>
        </KpiCard>

        <KpiCard>
          <KpiTop>
            <KpiLabel>Active Role</KpiLabel>
            <KpiIcon>
              <IconShieldCheck size={17} />
            </KpiIcon>
          </KpiTop>
          <KpiValue>
            <Badge tone={getRoleBadgeTone(user?.role)}>{getRoleLabel(user?.role)}</Badge>
          </KpiValue>
          <KpiFoot>Enforced in API middleware & UI</KpiFoot>
        </KpiCard>

        <KpiCard>
          <KpiTop>
            <KpiLabel>Isolated Database</KpiLabel>
            <KpiIcon>
              <IconDatabase size={17} />
            </KpiIcon>
          </KpiTop>
          <KpiValue $mono title={dbName}>
            {dbName}
          </KpiValue>
          <KpiFoot>dbUri hidden from /tenant/context</KpiFoot>
        </KpiCard>
      </KpiGrid>

      <Bento>
        <Card>
          <CardHead>
            <CardTitle>Recent Projects</CardTitle>
            <CardLink to="/projects">
              View all <IconArrowRight size={14} />
            </CardLink>
          </CardHead>

          {loading ? (
            <EmptyBox>Loading live projects from {dbName}...</EmptyBox>
          ) : error ? (
            <EmptyBox style={{ color: 'var(--status-danger-text)' }}>{error}</EmptyBox>
          ) : projects.length === 0 ? (
            <EmptyBox>
              No projects found in this tenant database yet.{' '}
              {hasPermission(PERMISSIONS.PROJECTS_CREATE)
                ? 'Head to Projects to create your first item.'
                : 'Ask an Admin or Member to create a project.'}
            </EmptyBox>
          ) : (
            projects.slice(0, 5).map((project) => (
              <ProjectRow key={project._id || project.id}>
                <ProjInfo>
                  <ProjName>{project.name}</ProjName>
                  <ProjDesc>{project.description || 'No description provided.'}</ProjDesc>
                </ProjInfo>
                <Badge tone={STATUS_TONE[project.status] || 'neutral'} size="sm" dot>
                  {project.status || 'active'}
                </Badge>
              </ProjectRow>
            ))
          )}
        </Card>

        <SideStack>
          <Card>
            <CardHead>
              <CardTitle>Status Breakdown</CardTitle>
            </CardHead>
            <DonutWrap>
              <StatusDonut
                active={counts.active}
                completed={counts.completed}
                archived={counts.archived}
              />
              <Legend>
                <LegendRow $color="var(--brand-primary)">
                  <span className="left">
                    <span className="swatch" /> Active
                  </span>
                  <span className="count tabular-nums">{counts.active}</span>
                </LegendRow>
                <LegendRow $color="#10b981">
                  <span className="left">
                    <span className="swatch" /> Completed
                  </span>
                  <span className="count tabular-nums">{counts.completed}</span>
                </LegendRow>
                <LegendRow $color="#94a3b8">
                  <span className="left">
                    <span className="swatch" /> Archived
                  </span>
                  <span className="count tabular-nums">{counts.archived}</span>
                </LegendRow>
              </Legend>
            </DonutWrap>
          </Card>

          <Card>
            <CardHead>
              <CardTitle>RBAC Access Matrix</CardTitle>
              <Badge tone={getRoleBadgeTone(user?.role)} size="sm">
                {getRoleLabel(user?.role)}
              </Badge>
            </CardHead>
            <MatrixList>
              {matrix.map((row) => (
                <MatrixRow key={row.method} $allowed={row.allowed}>
                  <span className="op">
                    <code>{row.method}</code>
                    {row.label}
                  </span>
                  {row.allowed ? (
                    <Badge tone="success" size="sm">
                      <IconCheck size={12} /> Allowed
                    </Badge>
                  ) : (
                    <Badge tone="neutral" size="sm">
                      <IconLock size={11} /> 403 Locked
                    </Badge>
                  )}
                </MatrixRow>
              ))}
            </MatrixList>
          </Card>
        </SideStack>
      </Bento>

      <TelemetryStrip>
        <PoolTelemetryCard />

        <Card>
          <CardHead>
            <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <IconBarChart size={18} style={{ color: 'var(--brand-primary)' }} />
              <CardTitle>Metered API Quota</CardTitle>
            </div>
            <CardLink to="/billing">
              Billing <IconArrowRight size={14} />
            </CardLink>
          </CardHead>

          {billing.status === 'loading' ? (
            <EmptyBox>Checking GET /api/billing/usage...</EmptyBox>
          ) : billing.status === 'live' && billing.data ? (
            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'baseline',
                  justifyContent: 'space-between',
                  gap: 10,
                  flexWrap: 'wrap',
                }}
              >
                <span
                  className="tabular-nums"
                  style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--brand-text)' }}
                >
                  {billing.data.totalRequests.toLocaleString()} reqs
                </span>
                <Badge
                  tone={
                    billing.data.quotaPercent >= 100
                      ? 'danger'
                      : billing.data.quotaPercent >= billing.data.warningThreshold
                        ? 'warning'
                        : 'success'
                  }
                  mono
                  size="sm"
                  dot
                >
                  {billing.data.quotaPercent.toFixed(1)}%
                </Badge>
              </div>
              <QuotaTrack>
                <QuotaFill $pct={billing.data.quotaPercent} />
              </QuotaTrack>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: '0.78rem',
                  color: 'var(--brand-muted)',
                }}
              >
                <span>Plan: {billing.data.planName}</span>
                <span>
                  {billing.data.includedQuota > 0
                    ? `${billing.data.includedQuota.toLocaleString()} included`
                    : 'Unmetered'}
                </span>
              </div>
            </div>
          ) : (
            <EmptyBox>
              <strong>Week 4 Billing API pending</strong> (<code>GET /api/billing/usage</code> not
              mounted yet). Open <CardLink to="/billing">Billing</CardLink> for the integration
              checklist.
            </EmptyBox>
          )}
        </Card>
      </TelemetryStrip>
    </Page>
  );
}

export default Dashboard;
