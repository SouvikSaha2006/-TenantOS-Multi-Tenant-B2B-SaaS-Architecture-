import React from 'react';
import styled from 'styled-components';

const Wrapper = styled.div`
  min-height: ${({ $fullPage }) => ($fullPage ? '100vh' : '260px')};
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 16px;
  padding: 32px;
  text-align: center;
  background: ${({ $fullPage }) => ($fullPage ? 'var(--brand-bg)' : 'transparent')};
`;

const SpinnerRing = styled.div`
  width: 40px;
  height: 40px;
  border-radius: 50%;
  border: 3px solid rgba(var(--brand-primary-rgb), 0.16);
  border-top-color: var(--brand-primary);
  animation: tosSpin 0.8s linear infinite;
`;

const Title = styled.div`
  font-size: 0.95rem;
  font-weight: 600;
  color: var(--brand-text);
`;

const Endpoint = styled.code`
  font-family: var(--font-mono);
  font-size: 0.75rem;
  color: var(--brand-muted);
  background: var(--brand-surface);
  border: 1px solid var(--brand-border);
  padding: 4px 10px;
  border-radius: 999px;
`;

export function Loader({ label = 'Loading workspace...', endpoint, fullPage = false }) {
  return (
    <Wrapper $fullPage={fullPage} role="status" aria-live="polite">
      <SpinnerRing />
      <Title>{label}</Title>
      {endpoint && <Endpoint>{endpoint}</Endpoint>}
    </Wrapper>
  );
}

export default Loader;
