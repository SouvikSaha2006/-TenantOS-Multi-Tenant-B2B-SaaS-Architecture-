import React, { useEffect, useState } from 'react';
import styled from 'styled-components';
import { fetchHealth } from '../services/tenantService';
import { buildTenantUrl } from '../utils/subdomain';
import { DEMO_WORKSPACES } from '../utils/permissions';
import { PoolTelemetryCard } from '../components/PoolTelemetryCard';
import {
  IconActivity,
  IconArrowRight,
  IconDatabase,
  IconGlobe,
  IconLayers,
  IconSearch,
  IconShieldCheck,
  IconUsers,
} from '../components/Icons';

const Page = styled.div`
  min-height: 100vh;
  background-color: #0b1120;
  color: #f1f5f9;
  position: relative;
  overflow-x: hidden;
  padding-bottom: 72px;

  &::before {
    content: '';
    position: fixed;
    inset: 0;
    background-image:
      linear-gradient(rgba(148, 163, 184, 0.055) 1px, transparent 1px),
      linear-gradient(90deg, rgba(148, 163, 184, 0.055) 1px, transparent 1px);
    background-size: 42px 42px;
    pointer-events: none;
  }
`;

const GlowBlue = styled.div`
  position: fixed;
  top: -180px;
  left: -140px;
  width: 560px;
  height: 560px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(37, 99, 235, 0.24) 0%, transparent 70%);
  pointer-events: none;
`;

const GlowGreen = styled.div`
  position: fixed;
  bottom: -200px;
  right: -120px;
  width: 560px;
  height: 560px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(16, 185, 129, 0.2) 0%, transparent 70%);
  pointer-events: none;
`;

const Container = styled.div`
  position: relative;
  z-index: 1;
  max-width: 1120px;
  margin: 0 auto;
  padding: 28px 24px 0;
`;

const Nav = styled.header`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 56px;
  flex-wrap: wrap;
`;

const Brand = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
`;

const BrandMark = styled.div`
  width: 38px;
  height: 38px;
  border-radius: 10px;
  background: linear-gradient(135deg, #3b82f6 0%, #10b981 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 800;
  font-size: 1rem;
  color: #ffffff;
  box-shadow: 0 8px 20px rgba(37, 99, 235, 0.35);
`;

const BrandName = styled.div`
  font-size: 1.05rem;
  font-weight: 700;
  color: #f8fafc;
  letter-spacing: -0.01em;
`;

const BrandSub = styled.div`
  font-family: var(--font-mono);
  font-size: 0.7rem;
  color: #94a3b8;
`;

const HealthPill = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 7px 13px;
  border-radius: 999px;
  font-size: 0.76rem;
  font-weight: 600;
  font-family: var(--font-mono);
  background: rgba(15, 23, 42, 0.78);
  border: 1px solid
    ${({ $status }) =>
      $status === 'online'
        ? 'rgba(52, 211, 153, 0.45)'
        : $status === 'offline'
          ? 'rgba(248, 113, 113, 0.45)'
          : 'rgba(148, 163, 184, 0.3)'};
  color: ${({ $status }) =>
    $status === 'online' ? '#6ee7b7' : $status === 'offline' ? '#fca5a5' : '#cbd5e1'};
  cursor: ${({ $status }) => ($status === 'offline' ? 'pointer' : 'default')};
  transition: border-color 0.15s ease, transform 0.15s ease;

  &:hover {
    ${({ $status }) =>
      $status === 'offline'
        ? 'border-color: rgba(248, 113, 113, 0.8); transform: translateY(-1px);'
        : ''}
  }
`;

const StatusDot = styled.span`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: ${({ $status }) =>
    $status === 'online' ? '#10b981' : $status === 'offline' ? '#ef4444' : '#94a3b8'};
  animation: ${({ $status }) => ($status === 'online' ? 'tosPulse 1.8s ease-in-out infinite' : 'none')};
`;

const Hero = styled.div`
  text-align: center;
  max-width: 780px;
  margin: 0 auto 48px;
`;

const Eyebrow = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 14px;
  border-radius: 999px;
  background: rgba(59, 130, 246, 0.14);
  border: 1px solid rgba(96, 165, 250, 0.32);
  color: #93c5fd;
  font-size: 0.76rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  margin-bottom: 20px;
`;

const HeroTitle = styled.h1`
  margin: 0 0 18px;
  font-size: clamp(2.1rem, 4.5vw, 3.25rem);
  font-weight: 800;
  letter-spacing: -0.03em;
  line-height: 1.12;
  color: #f8fafc;
`;

const HeroSub = styled.p`
  margin: 0;
  font-size: 1.05rem;
  color: #cbd5e1;
  line-height: 1.6;
`;

const CardsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 22px;
  margin-bottom: 28px;
`;

const WorkspaceCard = styled.a`
  display: flex;
  flex-direction: column;
  text-decoration: none;
  padding: 26px;
  border-radius: 18px;
  background: rgba(15, 23, 42, 0.78);
  border: 1px solid rgba(148, 163, 184, 0.22);
  backdrop-filter: blur(12px);
  transition: transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
  position: relative;
  overflow: hidden;

  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 3px;
    background: ${({ $accent }) => $accent};
  }

  &:hover {
    transform: translateY(-4px);
    border-color: ${({ $accent }) => $accent};
    box-shadow: 0 20px 40px rgba(0, 0, 0, 0.35);
  }
`;

const CardTop = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 18px;
`;

const TenantBadge = styled.div`
  width: 44px;
  height: 44px;
  border-radius: 12px;
  background: ${({ $accent }) => $accent};
  color: #ffffff;
  font-weight: 800;
  font-size: 1.05rem;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 8px 20px rgba(0, 0, 0, 0.3);
`;

const ColorChip = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 5px 10px;
  border-radius: 999px;
  font-family: var(--font-mono);
  font-size: 0.72rem;
  color: #e2e8f0;
  background: rgba(30, 41, 59, 0.9);
  border: 1px solid rgba(148, 163, 184, 0.25);

  span {
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: ${({ $color }) => $color};
  }
`;

const CardTitle = styled.h2`
  margin: 0 0 8px;
  font-size: 1.35rem;
  font-weight: 700;
  color: #f8fafc;
`;

const CardDesc = styled.p`
  margin: 0 0 18px;
  font-size: 0.9rem;
  color: #cbd5e1;
  line-height: 1.55;
  flex: 1;
`;

const MetaRow = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 14px;
  border-radius: 12px;
  background: rgba(2, 6, 23, 0.55);
  border: 1px solid rgba(148, 163, 184, 0.16);
  margin-bottom: 18px;
`;

const MetaLine = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 0.76rem;

  span {
    color: #94a3b8;
  }

  code {
    font-family: var(--font-mono);
    color: #e2e8f0;
    font-weight: 500;
  }
`;

const LaunchFooter = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 0.875rem;
  font-weight: 600;
  color: ${({ $linkColor }) => $linkColor};
`;

const TesterCard = styled.form`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 18px 22px;
  border-radius: 16px;
  background: rgba(15, 23, 42, 0.78);
  border: 1px solid rgba(148, 163, 184, 0.22);
  margin-bottom: 40px;
  flex-wrap: wrap;
`;

const TesterLabel = styled.div`
  display: flex;
  align-items: center;
  gap: 9px;
  font-size: 0.85rem;
  font-weight: 600;
  color: #e2e8f0;
  margin-right: auto;
`;

const TesterInputGroup = styled.div`
  display: flex;
  align-items: center;
  background: rgba(2, 6, 23, 0.8);
  border: 1px solid rgba(148, 163, 184, 0.28);
  border-radius: 10px;
  padding: 4px 4px 4px 12px;
  flex: 1;
  min-width: 260px;
  max-width: 440px;

  input {
    flex: 1;
    min-width: 0;
    background: transparent;
    border: none;
    color: #f8fafc;
    font-family: var(--font-mono);
    font-size: 0.82rem;
    outline: none;
  }

  span {
    font-family: var(--font-mono);
    font-size: 0.78rem;
    color: #94a3b8;
    margin-right: 10px;
  }
`;

const TesterBtn = styled.button`
  padding: 8px 14px;
  border-radius: 7px;
  border: none;
  background: #3b82f6;
  color: #ffffff;
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;

  &:hover {
    background: #2563eb;
  }
`;

const PipelineSection = styled.section`
  border-radius: 18px;
  background: rgba(15, 23, 42, 0.65);
  border: 1px solid rgba(148, 163, 184, 0.18);
  padding: 24px;
`;

const PipelineHeading = styled.div`
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #94a3b8;
  margin-bottom: 16px;
`;

const PipelineGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(175px, 1fr));
  gap: 12px;
`;

const Stage = styled.div`
  padding: 14px;
  border-radius: 12px;
  background: rgba(2, 6, 23, 0.55);
  border: 1px solid rgba(148, 163, 184, 0.16);
`;

const StageIcon = styled.div`
  color: #60a5fa;
  margin-bottom: 8px;
  display: flex;
  align-items: center;
  gap: 8px;
  font-family: var(--font-mono);
  font-size: 0.7rem;
  font-weight: 700;
`;

const StageTitle = styled.div`
  font-size: 0.86rem;
  font-weight: 700;
  color: #f8fafc;
  margin-bottom: 4px;
`;

const StageDesc = styled.div`
  font-size: 0.76rem;
  color: #94a3b8;
  line-height: 1.4;
`;

const PIPELINE_STAGES = [
  { num: '01', title: 'Subdomain Router', desc: 'Parses Host header & React window.location.host', icon: IconGlobe },
  { num: '02', title: 'Master Registry', desc: 'Resolves tenant status & branding (no dbUri leak)', icon: IconLayers },
  { num: '03', title: 'Isolated DB Pool', desc: 'Caches per-tenant MongoDB connections cleanly', icon: IconDatabase },
  { num: '04', title: 'JWT Replay Guard', desc: 'Blocks cross-tenant tokens with HTTP 403', icon: IconShieldCheck },
  { num: '05', title: 'Dynamic RBAC', desc: 'Enforces Owner, Admin, Member & Viewer policies', icon: IconUsers },
];

export function WorkspaceHub() {
  const [health, setHealth] = useState({ status: 'checking', latencyMs: null });
  const [customSubdomain, setCustomSubdomain] = useState('unknown-corp');

  const checkHealth = () => {
    setHealth({ status: 'checking', latencyMs: null });
    fetchHealth()
      .then((res) => {
        if (res && (res.status === 'ok' || res.success === true)) {
          setHealth({ status: 'online', latencyMs: res.latencyMs });
        } else {
          setHealth({ status: 'offline', latencyMs: null });
        }
      })
      .catch(() => {
        setHealth({ status: 'offline', latencyMs: null });
      });
  };

  useEffect(() => {
    let active = true;
    fetchHealth()
      .then((res) => {
        if (!active) return;
        if (res && (res.status === 'ok' || res.success === true)) {
          setHealth({ status: 'online', latencyMs: res.latencyMs });
        } else {
          setHealth({ status: 'offline', latencyMs: null });
        }
      })
      .catch(() => {
        if (!active) return;
        setHealth({ status: 'offline', latencyMs: null });
      });
    return () => {
      active = false;
    };
  }, []);

  const handleTestSubdomain = (e) => {
    e.preventDefault();
    const cleaned = customSubdomain.trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
    if (!cleaned) return;
    window.location.href = buildTenantUrl(cleaned, '/login');
  };

  return (
    <Page>
      <GlowBlue />
      <GlowGreen />
      <Container>
        <Nav>
          <Brand>
            <BrandMark>T</BrandMark>
            <div>
              <BrandName>TenantOS</BrandName>
              <BrandSub>control-plane · localhost:5173</BrandSub>
            </div>
          </Brand>

          <HealthPill
            type="button"
            $status={health.status}
            onClick={health.status === 'offline' ? checkHealth : undefined}
            title={
              health.status === 'offline'
                ? 'Click to retry GET /api/health'
                : 'Backend API health status'
            }
          >
            <StatusDot $status={health.status} />
            {health.status === 'online'
              ? `GET /api/health · 200 OK · ${health.latencyMs}ms`
              : health.status === 'offline'
                ? 'Backend API Offline (:5000) — Retry'
                : 'Checking /api/health...'}
          </HealthPill>
        </Nav>

        <Hero className="animate-slide-up">
          <Eyebrow>
            <IconActivity size={13} />
            Multi-Tenant B2B SaaS Control Plane
          </Eyebrow>
          <HeroTitle>
            One codebase. Isolated databases. Distinct white-label workspaces.
          </HeroTitle>
          <HeroSub>
            Launch a tenant subdomain below to see live branding injection from{' '}
            <code>/api/tenant/context</code>, scoped JWT authentication, and live HTTP security
            verification probes.
          </HeroSub>
        </Hero>

        <CardsGrid>
          {DEMO_WORKSPACES.map((ws) => {
            const linkColor = ws.subdomain === 'crestline' ? '#60a5fa' : '#34d399';
            return (
              <WorkspaceCard
                key={ws.subdomain}
                href={buildTenantUrl(ws.subdomain, '/login')}
                $accent={ws.primaryColor}
              >
                <CardTop>
                  <TenantBadge $accent={ws.primaryColor}>
                    {ws.name.split(' ').map((p) => p[0]).join('')}
                  </TenantBadge>
                  <ColorChip $color={ws.primaryColor}>
                    <span />
                    {ws.primaryColor}
                  </ColorChip>
                </CardTop>

                <CardTitle>{ws.name}</CardTitle>
                <CardDesc>{ws.tagline}</CardDesc>

                <MetaRow>
                  <MetaLine>
                    <span>Subdomain</span>
                    <code>{ws.subdomain}.localhost:5173</code>
                  </MetaLine>
                  <MetaLine>
                    <span>Plan</span>
                    <code>{ws.plan}</code>
                  </MetaLine>
                  <MetaLine>
                    <span>Isolated Database</span>
                    <code>{ws.dbName}</code>
                  </MetaLine>
                </MetaRow>

                <LaunchFooter $linkColor={linkColor}>
                  <span>Launch {ws.name} Workspace</span>
                  <IconArrowRight size={17} />
                </LaunchFooter>
              </WorkspaceCard>
            );
          })}
        </CardsGrid>

        <div style={{ marginBottom: 28 }}>
          <PoolTelemetryCard variant="dark" compact />
        </div>

        <TesterCard onSubmit={handleTestSubdomain}>
          <TesterLabel>
            <IconSearch size={16} style={{ color: '#60a5fa' }} />
            Test Subdomain Resolution (try an unknown tenant for 404)
          </TesterLabel>
          <TesterInputGroup>
            <input
              type="text"
              value={customSubdomain}
              onChange={(e) => setCustomSubdomain(e.target.value)}
              placeholder="e.g. crestline or unknown-corp"
              aria-label="Test tenant subdomain"
            />
            <span>.localhost:5173</span>
            <TesterBtn type="submit">Test Route</TesterBtn>
          </TesterInputGroup>
        </TesterCard>

        <PipelineSection>
          <PipelineHeading>5-Stage Tenant Isolation Architecture</PipelineHeading>
          <PipelineGrid>
            {PIPELINE_STAGES.map(({ num, title, desc, icon: Icon }) => (
              <Stage key={num}>
                <StageIcon>
                  <Icon size={15} />
                  {num}
                </StageIcon>
                <StageTitle>{title}</StageTitle>
                <StageDesc>{desc}</StageDesc>
              </Stage>
            ))}
          </PipelineGrid>
        </PipelineSection>
      </Container>
    </Page>
  );
}

export default WorkspaceHub;
