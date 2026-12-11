/**
 * Resolve backend asset paths (e.g. /api/users/avatar/...) against VITE_API_URL
 * so uploaded avatars and company logos work both in local Vite proxy mode
 * and cross-origin production deployments (e.g. Vercel frontend + Render backend).
 */
export function resolveAssetUrl(url) {
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) return url;

  const apiBase = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');
  if (url.startsWith('/api/')) {
    return `${apiBase}${url.slice(4)}`;
  }
  return url;
}
