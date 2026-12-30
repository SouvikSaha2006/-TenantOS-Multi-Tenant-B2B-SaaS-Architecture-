/**
 * Color, monogram, and dynamic SVG favicon helpers for white-label theming.
 */

export function normalizeHex(hex, fallback = '#2563EB') {
  if (!hex || typeof hex !== 'string') return fallback;
  const clean = hex.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(clean)) return clean;
  if (/^#[0-9a-fA-F]{3}$/.test(clean)) {
    return (
      '#' +
      clean[1] +
      clean[1] +
      clean[2] +
      clean[2] +
      clean[3] +
      clean[3]
    );
  }
  return fallback;
}

export function hexToRgb(hex) {
  const normalized = normalizeHex(hex, '#2563EB').slice(1);
  const value = parseInt(normalized, 16);
  return {
    r: (value >> 16) & 255,
    g: (value >> 8) & 255,
    b: value & 255,
  };
}

export function hexToRgbString(hex) {
  const { r, g, b } = hexToRgb(hex);
  return `${r}, ${g}, ${b}`;
}

export function shadeHex(hex, percent = -16) {
  const { r, g, b } = hexToRgb(hex);
  const factor = (100 + percent) / 100;
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  const nr = clamp(r * factor);
  const ng = clamp(g * factor);
  const nb = clamp(b * factor);
  return (
    '#' +
    [nr, ng, nb]
      .map((channel) => channel.toString(16).padStart(2, '0'))
      .join('')
  );
}

export function rgba(hex, alpha = 0.1) {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function getInitials(name = 'Tenant') {
  const parts = String(name)
    .trim()
    .split(/[\s-_]+/)
    .filter(Boolean);
  if (parts.length === 0) return 'T';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function buildSvgFaviconDataUrl({ primaryColor = '#2563EB', initials = 'T' }) {
  const safeColor = normalizeHex(primaryColor, '#2563EB');
  const safeText = String(initials || 'T')
    .replace(/[<>&"']/g, '')
    .slice(0, 2)
    .toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="${safeColor}"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="system-ui, -apple-system, sans-serif" font-size="28" font-weight="800">${safeText}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
