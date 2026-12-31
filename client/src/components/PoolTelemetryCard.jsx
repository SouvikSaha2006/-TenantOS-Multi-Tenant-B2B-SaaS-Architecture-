import React, { useCallback, useEffect, useState } from 'react';
import styled from 'styled-components';
import { fetchTenantTelemetry } from '../services/telemetryService';
import { Badge } from './Badge';
import { IconClock, IconDatabase, IconRefresh } from './Icons';

const Card = styled.div`
  border-radius: 16px;
  padding: ${({ $compact }) => ($compact ? '18px 20px' : '22px')};
  background: ${({ $dark }) => ($dark ? 'rgba(15, 23, 42, 0.78)' : 'var(--brand-surface)')};
  border: 1px solid
    ${({ $dark }) => ($dark ? 'rgba(148, 163, 184, 0.22)' : 'var(--brand-border)')};
  color: ${({ $dark }) => ($dark ? '#f1f5f9' : 'var(--brand-text)')};
  box-shadow: ${({ $dark }) => ($dark ? 'none' : 'var(--shadow-sm)')};
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
`;

const Head = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
`;

const TitleRow = styled.div`
  display: flex;
  align-items: center;
  gap: 9px;
`;

const Title = styled.h3`
  margin: 0;
  font-size: 0.98rem;
  font-weight: 700;
  color: ${({ $dark }) => ($dark ? '#f8fafc' : 'var(--brand-text)')};
`;

const Sub = styled.div`
  font-size: 0.76rem;
  color: ${({ $dark }) => ($dark ? '#94a3b8' : 'var(--brand-muted)')};
`;

const RefreshBtn = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: 8px;
  font-size: 0.75rem;
  font-weight: 600;
  cursor: pointer;
  border: 1px solid
    ${({ $dark }) => ($dark ? 'rgba(148, 163, 184, 0.28)' : 'var(--brand-border)')};
  background: ${({ $dark }) => ($dark ? 'rgba(30, 41, 59, 0.8)' : '#ffffff')};
  color: ${({ $dark }) => ($dark ? '#e2e8f0' : 'var(--brand-text)')};

  &:hover {
    border-color: var(--brand-primary);
  }
`;

const PoolGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 12px;
`;

const PoolItem = styled.div`
  padding: 13px 14px;
  border-radius: 12px;
  background: ${({ $dark }) => ($dark ? 'rgba(2, 6, 23, 0.6)' : '#f8fafc')};
  border: 1px solid
    ${({ $dark }) => ($dark ? 'rgba(148, 163, 184, 0.16)' : 'var(--brand-border)')};
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const PoolTop = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
`;

const DbName = styled.code`
  font-family: var(--font-mono);
  font-size: 0.78rem;
  font-weight: 700;
  color: ${({ $dark }) => ($dark ? '#e2e8f0' : 'var(--brand-text)')};
`;

const MetaRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 0.74rem;
  font-family: var(--font-mono);
  color: ${({ $dark }) => ($dark ? '#94a3b8' : 'var(--brand-muted)')};
`;

const MeterTrack = styled.div`
  width: 100%;
  height: 5px;
  border-radius: 999px;
  background: ${({ $dark }) => ($dark ? 'rgba(148, 163, 184, 0.2)' : '#e2e8f0')};
  overflow: hidden;
`;

const MeterFill = styled.div`
  height: 100%;
  width: ${({ $pct }) => `${Math.max(4, Math.min(100, $pct))}%`};
  border-radius: 999px;
  background: ${({ $color }) => $color};
  transition: width 0.35s ease;
`;

const EmptyBox = styled.div`
  padding: 16px;
  border-radius: 12px;
  border: 1px dashed
    ${({ $dark }) => ($dark ? 'rgba(148, 163, 184, 0.28)' : 'var(--brand-border)')};
  color: ${({ $dark }) => ($dark ? '#94a3b8' : 'var(--brand-muted)')};
  font-size: 0.82rem;
  line-height: 1.5;
`;

const READY_STATE_LABELS = {
  0: { label: 'Disconnected', tone: 'danger' },
  1: { label: 'Connected', tone: 'success' },
  2: { label: 'Connecting', tone: 'warning' },
  3: { label: 'Disconnecting', tone: 'warning' },
};

function formatTtlRemaining(lastAccessedAt, idleTtlMs, nowMs) {
  if (!idleTtlMs || !lastAccessedAt) return 'TTL —';
  const lastMs = new Date(lastAccessedAt).getTime();
  if (Number.isNaN(lastMs)) return 'TTL —';
  const remainingSec = Math.max(0, Math.round((lastMs + idleTtlMs - nowMs) / 1000));
  if (remainingSec <= 0) return 'Evicting';
  const mins = Math.floor(remainingSec / 60);
  const secs = remainingSec % 60;
  return mins > 0 ? `${mins}m ${String(secs).padStart(2, '0')}s TTL` : `${secs}s TTL`;
}

export function PoolTelemetryCard({ variant = 'light', compact = false }) {
  const isDark = variant === 'dark';
  const [loading, setLoading] = useState(true);
  const [telemetry, setTelemetry] = useState({ available: false, pools: [], idleTtlMs: 0 });
  const [nowMs, setNowMs] = useState(Date.now());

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
    if (!telemetry.available || telemetry.pools.length === 0) return undefined;
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [telemetry.available, telemetry.pools.length]);

  const maxHits = Math.max(1, ...telemetry.pools.map((p) => Number(p.hits || 0)));

  return (
    <Card $dark={isDark} $compact={compact}>
      <Head>
        <TitleRow>
          <IconDatabase
            size={18}
            style={{ color: isDark ? '#60a5fa' : 'var(--brand-primary)', flexShrink: 0 }}
          />
          <div>
            <Title $dark={isDark}>Live DB Connection Pool Telemetry</Title>
            <Sub $dark={isDark}>
              Cached Mongoose tenant pools from <code>GET /api/tenant/telemetry</code>
            </Sub>
          </div>
        </TitleRow>
        <RefreshBtn type="button" $dark={isDark} onClick={load}>
          <IconRefresh size={13} /> Refresh
        </RefreshBtn>
      </Head>

      {loading ? (
        <EmptyBox $dark={isDark}>Checking live pool telemetry...</EmptyBox>
      ) : !telemetry.available ? (
        <EmptyBox $dark={isDark}>
          <strong>Awaiting backend-core Week 4 Commit 5</strong> (
          <code>GET /api/tenant/telemetry</code> returned HTTP {telemetry.status || 404}). No pool
          counts are fabricated here — live cached connection pools and idle eviction TTLs will
          render automatically once mounted.
        </EmptyBox>
      ) : telemetry.pools.length === 0 ? (
        <EmptyBox $dark={isDark}>
          Telemetry endpoint is live, with zero cached tenant DB connections currently open.
        </EmptyBox>
      ) : (
        <PoolGrid>
          {telemetry.pools.map((pool) => {
            const stateMeta = READY_STATE_LABELS[pool.readyState] || {
              label: String(pool.readyState),
              tone: 'neutral',
            };
            const ttlText = formatTtlRemaining(
              pool.lastAccessedAt,
              pool.idleTtlMs || telemetry.idleTtlMs,
              nowMs
            );
            const barColor =
              pool.subdomain === 'verdant' ? '#10b981' : isDark ? '#60a5fa' : 'var(--brand-primary)';

            return (
              <PoolItem key={pool.id} $dark={isDark}>
                <PoolTop>
                  <DbName $dark={isDark}>{pool.dbName}</DbName>
                  <Badge tone={stateMeta.tone} size="sm" dot>
                    {stateMeta.label}
                  </Badge>
                </PoolTop>
                <MetaRow $dark={isDark}>
                  <span>{pool.subdomain}</span>
                  <span className="tabular-nums">{pool.hits.toLocaleString()} hits</span>
                </MetaRow>
                <MeterTrack $dark={isDark}>
                  <MeterFill $pct={(pool.hits / maxHits) * 100} $color={barColor} />
                </MeterTrack>
                <MetaRow $dark={isDark}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <IconClock size={12} />
                    {ttlText}
                  </span>
                  <span>
                    {pool.lastAccessedAt
                      ? new Date(pool.lastAccessedAt).toLocaleTimeString()
                      : '—'}
                  </span>
                </MetaRow>
              </PoolItem>
            );
          })}
        </PoolGrid>
      )}
    </Card>
  );
}

export default PoolTelemetryCard;
