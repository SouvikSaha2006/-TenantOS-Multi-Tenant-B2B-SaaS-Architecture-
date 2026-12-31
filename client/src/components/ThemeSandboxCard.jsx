import React, { useEffect, useState } from 'react';
import styled from 'styled-components';
import { useTenant } from '../context/TenantContext';
import {
  buildSvgFaviconDataUrl,
  getInitials,
  hexToRgbString,
  normalizeHex,
  rgba,
  shadeHex,
} from '../utils/color';
import { Badge } from './Badge';
import { IconRotateCcw, IconSparkles } from './Icons';

const Card = styled.div`
  background: var(--brand-surface);
  border: 1px solid var(--brand-border);
  border-radius: 16px;
  padding: 22px;
  box-shadow: var(--shadow-sm);
  display: flex;
  flex-direction: column;
  gap: 16px;
`;

const Head = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
`;

const Title = styled.h2`
  margin: 0 0 4px;
  font-size: 1.05rem;
  font-weight: 700;
  color: var(--brand-text);
`;

const Sub = styled.p`
  margin: 0;
  font-size: 0.83rem;
  color: var(--brand-muted);
`;

const PresetRow = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
`;

const PresetBtn = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 6px 12px;
  border-radius: 999px;
  border: 1px solid var(--brand-border);
  background: #ffffff;
  color: var(--brand-text);
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;

  &:hover {
    border-color: ${({ $primary }) => $primary};
  }

  span {
    width: 11px;
    height: 11px;
    border-radius: 50%;
    background: ${({ $primary }) => $primary};
  }
`;

const PickerGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 16px;
  align-items: end;
`;

const ColorField = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;

  input[type='color'] {
    width: 44px;
    height: 40px;
    padding: 2px;
    border-radius: 8px;
    border: 1px solid var(--brand-border);
    background: #fff;
    cursor: pointer;
  }
`;

const PRESETS = [
  { name: 'Electric Blue', primary: '#2563EB', secondary: '#1E293B' },
  { name: 'Emerald', primary: '#10B981', secondary: '#064E3B' },
  { name: 'Indigo', primary: '#4F46E5', secondary: '#1E1B4B' },
  { name: 'Crimson', primary: '#E11D48', secondary: '#4C0519' },
  { name: 'Amber', primary: '#D97706', secondary: '#451A03' },
];

function applyBrandVariables({ primary, secondary, tenantName }) {
  const safePrimary = normalizeHex(primary, '#2563EB');
  const safeSecondary = normalizeHex(secondary, '#0F172A');
  const root = document.documentElement;

  root.style.setProperty('--brand-primary', safePrimary);
  root.style.setProperty('--brand-secondary', safeSecondary);
  root.style.setProperty('--brand-primary-rgb', hexToRgbString(safePrimary));
  root.style.setProperty('--brand-primary-dark', shadeHex(safePrimary, -16));
  root.style.setProperty('--brand-primary-soft', rgba(safePrimary, 0.1));
  root.style.setProperty('--brand-primary-border', rgba(safePrimary, 0.26));
  root.style.setProperty(
    '--brand-gradient',
    `linear-gradient(135deg, ${safePrimary} 0%, ${safeSecondary} 100%)`
  );
  root.style.setProperty('--brand-glow', `0 10px 25px -5px ${rgba(safePrimary, 0.3)}`);

  let link = document.querySelector("link[rel~='icon']");
  if (!link) {
    link = document.createElement('link');
    link.rel = 'icon';
    document.head.appendChild(link);
  }
  link.type = 'image/svg+xml';
  link.href = buildSvgFaviconDataUrl({
    primaryColor: safePrimary,
    initials: getInitials(tenantName || 'TenantOS'),
  });
}

export function ThemeSandboxCard() {
  const { tenant } = useTenant();
  const savedPrimary = normalizeHex(tenant?.branding?.primaryColor, '#2563EB');
  const savedSecondary = normalizeHex(tenant?.branding?.secondaryColor, '#1E293B');

  const [primary, setPrimary] = useState(savedPrimary);
  const [secondary, setSecondary] = useState(savedSecondary);
  const [previewActive, setPreviewActive] = useState(false);

  useEffect(() => {
    setPrimary(savedPrimary);
    setSecondary(savedSecondary);
    setPreviewActive(false);
  }, [savedPrimary, savedSecondary]);

  const previewColors = (nextPrimary, nextSecondary) => {
    setPrimary(nextPrimary);
    setSecondary(nextSecondary);
    setPreviewActive(true);
    applyBrandVariables({
      primary: nextPrimary,
      secondary: nextSecondary,
      tenantName: tenant?.name,
    });
  };

  const resetBrand = () => {
    setPrimary(savedPrimary);
    setSecondary(savedSecondary);
    setPreviewActive(false);
    applyBrandVariables({
      primary: savedPrimary,
      secondary: savedSecondary,
      tenantName: tenant?.name,
    });
  };

  return (
    <Card id="theme-sandbox">
      <Head>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <IconSparkles size={18} style={{ color: 'var(--brand-primary)' }} />
          <div>
            <Title>Live Theme Preview Sandbox</Title>
            <Sub>
              Instantly hot-swap CSS variables and the browser favicon across the workspace without
              writing to MongoDB.
            </Sub>
          </div>
        </div>
        <Badge tone="warning" size="sm" dot>
          Live Preview Only — Not Saved to DB
        </Badge>
      </Head>

      <PresetRow>
        {PRESETS.map((preset) => (
          <PresetBtn
            key={preset.name}
            type="button"
            $primary={preset.primary}
            onClick={() => previewColors(preset.primary, preset.secondary)}
          >
            <span />
            {preset.name}
          </PresetBtn>
        ))}
      </PresetRow>

      <PickerGrid>
        <div>
          <label className="field-label" htmlFor="sandbox-primary">
            Preview Primary Color
          </label>
          <ColorField>
            <input
              type="color"
              value={normalizeHex(primary, '#2563EB')}
              onChange={(e) => previewColors(e.target.value, secondary)}
              aria-label="Preview primary color"
            />
            <input
              id="sandbox-primary"
              className="field-input mono"
              type="text"
              value={primary}
              onChange={(e) => {
                setPrimary(e.target.value);
                if (/^#[0-9a-fA-F]{6}$/.test(e.target.value.trim())) {
                  previewColors(e.target.value.trim(), secondary);
                }
              }}
            />
          </ColorField>
        </div>

        <div>
          <label className="field-label" htmlFor="sandbox-secondary">
            Preview Secondary Color
          </label>
          <ColorField>
            <input
              type="color"
              value={normalizeHex(secondary, '#1E293B')}
              onChange={(e) => previewColors(primary, e.target.value)}
              aria-label="Preview secondary color"
            />
            <input
              id="sandbox-secondary"
              className="field-input mono"
              type="text"
              value={secondary}
              onChange={(e) => {
                setSecondary(e.target.value);
                if (/^#[0-9a-fA-F]{6}$/.test(e.target.value.trim())) {
                  previewColors(primary, e.target.value.trim());
                }
              }}
            />
          </ColorField>
        </div>

        <div>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={resetBrand}
            disabled={!previewActive}
          >
            <IconRotateCcw size={15} /> Reset to Tenant Brand
          </button>
        </div>
      </PickerGrid>
    </Card>
  );
}

export default ThemeSandboxCard;
