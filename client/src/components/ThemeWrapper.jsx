import React, { useEffect } from 'react';
import { useTenant } from '../context/TenantContext';
import {
  buildSvgFaviconDataUrl,
  getInitials,
  hexToRgbString,
  normalizeHex,
  rgba,
  shadeHex,
} from '../utils/color';

/**
 * Dynamically injects the active tenant's white-label branding into :root CSS variables,
 * document.title, and the browser tab favicon.
 */
export function ThemeWrapper({ children }) {
  const { tenant, isMainDomain } = useTenant();

  useEffect(() => {
    const root = document.documentElement;

    if (isMainDomain || !tenant) {
      root.style.setProperty('--brand-primary', '#2563EB');
      root.style.setProperty('--brand-secondary', '#0F172A');
      root.style.setProperty('--brand-primary-rgb', '37, 99, 235');
      root.style.setProperty('--brand-primary-dark', '#1D4ED8');
      root.style.setProperty('--brand-primary-soft', 'rgba(37, 99, 235, 0.1)');
      root.style.setProperty('--brand-primary-border', 'rgba(37, 99, 235, 0.25)');
      root.style.setProperty('--brand-gradient', 'linear-gradient(135deg, #2563EB 0%, #0F172A 100%)');
      root.style.setProperty('--brand-glow', '0 10px 25px -5px rgba(37, 99, 235, 0.28)');
      document.title = 'TenantOS — Multi-Tenant B2B SaaS Control Plane';
      return;
    }

    const primary = normalizeHex(tenant.branding?.primaryColor, '#2563EB');
    const secondary = normalizeHex(tenant.branding?.secondaryColor, '#0F172A');
    const primaryDark = shadeHex(primary, -16);
    const primaryRgb = hexToRgbString(primary);

    root.style.setProperty('--brand-primary', primary);
    root.style.setProperty('--brand-secondary', secondary);
    root.style.setProperty('--brand-primary-rgb', primaryRgb);
    root.style.setProperty('--brand-primary-dark', primaryDark);
    root.style.setProperty('--brand-primary-soft', rgba(primary, 0.1));
    root.style.setProperty('--brand-primary-border', rgba(primary, 0.26));
    root.style.setProperty(
      '--brand-gradient',
      `linear-gradient(135deg, ${primary} 0%, ${secondary} 100%)`
    );
    root.style.setProperty('--brand-glow', `0 10px 25px -5px ${rgba(primary, 0.3)}`);

    document.title = `${tenant.name} — TenantOS Workspace`;

    // Update dynamic favicon (use tenant faviconUrl if valid, otherwise crisp monogram SVG)
    let link = document.querySelector("link[rel~='icon']");
    if (!link) {
      link = document.createElement('link');
      link.rel = 'icon';
      document.head.appendChild(link);
    }

    const faviconUrl = tenant.branding?.faviconUrl;
    if (faviconUrl && /^https?:\/\//i.test(faviconUrl)) {
      link.href = faviconUrl;
    } else {
      link.type = 'image/svg+xml';
      link.href = buildSvgFaviconDataUrl({
        primaryColor: primary,
        initials: getInitials(tenant.name),
      });
    }
  }, [tenant, isMainDomain]);

  return children;
}

export default ThemeWrapper;
