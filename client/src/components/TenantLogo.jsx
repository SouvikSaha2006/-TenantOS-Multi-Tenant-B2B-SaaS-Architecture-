import React, { useState } from 'react';
import styled from 'styled-components';
import { getInitials } from '../utils/color';

const Row = styled.div`
  display: inline-flex;
  align-items: center;
  gap: ${({ $gap }) => $gap}px;
  min-width: 0;
`;

const Mark = styled.div`
  width: ${({ $size }) => $size}px;
  height: ${({ $size }) => $size}px;
  border-radius: ${({ $size }) => Math.round($size * 0.28)}px;
  background: var(--brand-primary);
  color: #ffffff;
  font-weight: 800;
  font-size: ${({ $size }) => Math.max(12, Math.round($size * 0.4))}px;
  letter-spacing: -0.02em;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  overflow: hidden;
  box-shadow: 0 4px 12px rgba(var(--brand-primary-rgb), 0.26);

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
`;

const TextGroup = styled.div`
  display: flex;
  flex-direction: column;
  min-width: 0;
`;

const Name = styled.span`
  font-weight: 700;
  font-size: ${({ $size }) => ($size >= 40 ? '1.15rem' : '0.975rem')};
  color: ${({ $light }) => ($light ? '#ffffff' : 'var(--brand-text)')};
  line-height: 1.2;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const Sub = styled.span`
  font-family: var(--font-mono);
  font-size: 0.7rem;
  color: ${({ $light }) => ($light ? 'rgba(226, 232, 240, 0.72)' : 'var(--brand-muted)')};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

export function TenantLogo({ tenant, size = 36, showSubdomain = false, light = false, hideText = false }) {
  const [imgError, setImgError] = useState(false);
  const name = tenant?.name || 'TenantOS';
  const subdomain = tenant?.subdomain || '';
  const logoUrl = tenant?.branding?.logoUrl;
  const initials = getInitials(name);

  return (
    <Row $gap={size >= 40 ? 12 : 10}>
      <Mark $size={size}>
        {logoUrl && !imgError ? (
          <img src={logoUrl} alt={`${name} logo`} onError={() => setImgError(true)} />
        ) : (
          initials
        )}
      </Mark>
      {!hideText && (
        <TextGroup>
          <Name $size={size} $light={light}>
            {name}
          </Name>
          {showSubdomain && subdomain && <Sub $light={light}>{subdomain}.localhost</Sub>}
        </TextGroup>
      )}
    </Row>
  );
}

export default TenantLogo;
