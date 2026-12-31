import React, { useMemo, useState } from 'react';
import styled from 'styled-components';

const Wrap = styled.div`
  position: relative;
  width: 100%;
`;

const SvgWrap = styled.div`
  width: 100%;
  overflow-x: auto;
`;

const Empty = styled.div`
  padding: 36px 16px;
  text-align: center;
  border: 1px dashed var(--brand-border);
  border-radius: 12px;
  background: #f8fafc;
  color: var(--brand-muted);
  font-size: 0.85rem;
`;

const Legend = styled.div`
  display: flex;
  align-items: center;
  gap: 16px;
  margin-top: 10px;
  font-size: 0.76rem;
  color: var(--brand-muted);
  flex-wrap: wrap;
`;

const LegendItem = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 6px;

  &::before {
    content: '';
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: ${({ $color }) => $color};
  }
`;

const Tooltip = styled.div`
  position: absolute;
  top: 6px;
  right: 8px;
  padding: 8px 12px;
  border-radius: 10px;
  background: #0f172a;
  color: #f8fafc;
  font-size: 0.74rem;
  font-family: var(--font-mono);
  display: flex;
  align-items: center;
  gap: 10px;
  box-shadow: 0 10px 24px rgba(15, 23, 42, 0.22);
  pointer-events: none;
  z-index: 2;
`;

const StatusDot = styled.span`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: ${({ $synced }) => ($synced ? '#10b981' : '#f59e0b')};
  flex-shrink: 0;
`;

function formatUtcHour(iso) {
  if (!iso) return 'Unknown hour';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const hh = String(d.getUTCHours()).padStart(2, '0');
  return `${mm}-${dd} ${hh}:00 UTC`;
}

export function UsageChart({ buckets = [], height = 220 }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const normalized = useMemo(() => {
    if (!Array.isArray(buckets)) return [];
    return buckets.slice(-24);
  }, [buckets]);

  if (normalized.length === 0) {
    return (
      <Empty>
        No hourly usage buckets recorded yet for this billing cycle. API traffic will appear here
        once metering records are generated.
      </Empty>
    );
  }

  const maxCount = Math.max(1, ...normalized.map((b) => Number(b.requestCount || 0)));
  const viewWidth = 760;
  const padLeft = 42;
  const padRight = 16;
  const padTop = 20;
  const padBottom = 34;
  const chartW = viewWidth - padLeft - padRight;
  const chartH = height - padTop - padBottom;
  const slotW = chartW / normalized.length;
  const barW = Math.max(8, Math.min(28, slotW * 0.64));

  const yTicks = [0, 0.25, 0.5, 0.75, 1];
  const hovered = hoveredIdx !== null ? normalized[hoveredIdx] : null;

  return (
    <Wrap>
      {hovered && (
        <Tooltip role="status">
          <StatusDot $synced={hovered.synced} />
          <span>{formatUtcHour(hovered.bucketStart)}</span>
          <strong>{hovered.requestCount.toLocaleString()} reqs</strong>
          <span style={{ color: hovered.synced ? '#6ee7b7' : '#fcd34d' }}>
            {hovered.synced ? 'Synced' : 'Pending'}
          </span>
        </Tooltip>
      )}

      <SvgWrap>
        <svg
          viewBox={`0 0 ${viewWidth} ${height}`}
          width="100%"
          height={height}
          style={{ display: 'block', minWidth: 420 }}
          role="img"
          aria-label="Hourly API usage bar chart"
        >
          {yTicks.map((ratio) => {
            const y = padTop + chartH - ratio * chartH;
            const label = Math.round(maxCount * ratio);
            return (
              <g key={ratio}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={viewWidth - padRight}
                  y2={y}
                  stroke={ratio === 0 ? '#cbd5e1' : '#e2e8f0'}
                  strokeDasharray={ratio === 0 ? undefined : '4 4'}
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="10"
                  fill="#64748b"
                  fontFamily="var(--font-mono)"
                >
                  {label}
                </text>
              </g>
            );
          })}

          {normalized.map((bucket, idx) => {
            const count = Number(bucket.requestCount || 0);
            const barH = count === 0 ? 2 : Math.max(4, (count / maxCount) * chartH);
            const x = padLeft + idx * slotW + (slotW - barW) / 2;
            const y = padTop + chartH - barH;
            const isHovered = hoveredIdx === idx;
            const fill = bucket.synced ? 'var(--brand-primary)' : '#f59e0b';
            const showLabel =
              normalized.length <= 12 || idx === 0 || idx === normalized.length - 1 || idx % 4 === 0;
            const shortHour = bucket.bucketStart
              ? String(new Date(bucket.bucketStart).getUTCHours()).padStart(2, '0') + 'h'
              : `#${idx + 1}`;

            return (
              <g
                key={bucket.id || idx}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                style={{ cursor: 'pointer' }}
              >
                <rect
                  x={padLeft + idx * slotW}
                  y={padTop}
                  width={slotW}
                  height={chartH}
                  fill={isHovered ? 'rgba(15, 23, 42, 0.04)' : 'transparent'}
                />
                <rect
                  x={x}
                  y={y}
                  width={barW}
                  height={barH}
                  rx="4"
                  fill={fill}
                  opacity={hoveredIdx === null || isHovered ? 1 : 0.45}
                  style={{ transition: 'opacity 0.15s ease, height 0.25s ease, y 0.25s ease' }}
                />
                <circle
                  cx={x + barW / 2}
                  cy={padTop + chartH + 10}
                  r="2.5"
                  fill={bucket.synced ? '#10b981' : '#f59e0b'}
                />
                {showLabel && (
                  <text
                    x={x + barW / 2}
                    y={height - 6}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#64748b"
                    fontFamily="var(--font-mono)"
                  >
                    {shortHour}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </SvgWrap>

      <Legend>
        <LegendItem $color="var(--brand-primary)">Synced to Stripe</LegendItem>
        <LegendItem $color="#f59e0b">Pending Sync</LegendItem>
        <span style={{ marginLeft: 'auto', fontFamily: 'var(--font-mono)', fontSize: '0.72rem' }}>
          UTC hourly buckets (hover bar for exact count)
        </span>
      </Legend>
    </Wrap>
  );
}

export default UsageChart;
