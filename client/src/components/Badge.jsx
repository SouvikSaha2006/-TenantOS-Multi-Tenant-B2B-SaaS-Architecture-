import React from 'react';
import styled from 'styled-components';

const TONES = {
  brand: {
    bg: 'var(--brand-primary-soft)',
    text: 'var(--brand-primary-dark)',
    border: 'var(--brand-primary-border)',
    dot: 'var(--brand-primary)',
  },
  success: {
    bg: 'var(--status-success-bg)',
    text: 'var(--status-success-text)',
    border: 'var(--status-success-border)',
    dot: 'var(--status-success-dot)',
  },
  warning: {
    bg: 'var(--status-warning-bg)',
    text: 'var(--status-warning-text)',
    border: 'var(--status-warning-border)',
    dot: 'var(--status-warning-dot)',
  },
  danger: {
    bg: 'var(--status-danger-bg)',
    text: 'var(--status-danger-text)',
    border: 'var(--status-danger-border)',
    dot: 'var(--status-danger-dot)',
  },
  info: {
    bg: 'var(--status-info-bg)',
    text: 'var(--status-info-text)',
    border: 'var(--status-info-border)',
    dot: 'var(--status-info-dot)',
  },
  neutral: {
    bg: 'var(--status-neutral-bg)',
    text: 'var(--status-neutral-text)',
    border: 'var(--status-neutral-border)',
    dot: 'var(--status-neutral-dot)',
  },
};

const Pill = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: ${({ $size }) => ($size === 'sm' ? '2px 8px' : '4px 10px')};
  font-size: ${({ $size }) => ($size === 'sm' ? '0.7rem' : '0.75rem')};
  font-weight: 600;
  letter-spacing: 0.01em;
  line-height: 1.3;
  border-radius: 9999px;
  white-space: nowrap;
  background: ${({ $tone }) => (TONES[$tone] || TONES.neutral).bg};
  color: ${({ $tone }) => (TONES[$tone] || TONES.neutral).text};
  border: 1px solid ${({ $tone }) => (TONES[$tone] || TONES.neutral).border};
  font-family: ${({ $mono }) => ($mono ? 'var(--font-mono)' : 'inherit')};
`;

const Dot = styled.span`
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: ${({ $tone }) => (TONES[$tone] || TONES.neutral).dot};
  animation: ${({ $pulse }) => ($pulse ? 'tosPulse 1.8s ease-in-out infinite' : 'none')};
`;

export function Badge({
  children,
  tone = 'neutral',
  dot = false,
  pulse = false,
  mono = false,
  size = 'md',
  className = '',
  style,
}) {
  return (
    <Pill $tone={tone} $mono={mono} $size={size} className={className} style={style}>
      {dot && <Dot $tone={tone} $pulse={pulse} />}
      {children}
    </Pill>
  );
}

export default Badge;
