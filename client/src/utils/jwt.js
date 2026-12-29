/**
 * Client-side JWT payload decoder for inspection/display ONLY.
 * Security verification always happens on the backend via signature + tenantId check.
 */
export function decodeJwtPayload(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  try {
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const jsonPayload = decodeURIComponent(
      atob(padded)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

export function formatUnixTimestamp(seconds) {
  if (!seconds || typeof seconds !== 'number') return '—';
  const date = new Date(seconds * 1000);
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function getTokenCountdown(expSeconds, nowMs = Date.now()) {
  if (!expSeconds || typeof expSeconds !== 'number') return { expired: true, label: 'Invalid' };
  const diffSec = Math.floor(expSeconds - nowMs / 1000);
  if (diffSec <= 0) return { expired: true, label: 'Expired' };

  const days = Math.floor(diffSec / 86400);
  const hours = Math.floor((diffSec % 86400) / 3600);
  const minutes = Math.floor((diffSec % 3600) / 60);
  const seconds = diffSec % 60;

  if (days > 0) return { expired: false, label: `${days}d ${hours}h ${minutes}m left` };
  if (hours > 0) return { expired: false, label: `${hours}h ${minutes}m ${seconds}s left` };
  return { expired: false, label: `${minutes}m ${seconds}s left` };
}
