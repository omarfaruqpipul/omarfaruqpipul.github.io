/** Format site-owned URLs for root or GitHub Pages repository hosting. The helper is
 * idempotent and leaves external URLs, schemes, fragments, and queries untouched.
 */
export function withBase(path, base = '/') {
  if (!path || /^(?:[a-z][a-z0-9+.-]*:|\/\/|#|\?)/i.test(path)) return path;
  const prefix = '/' + base.split('/').filter(Boolean).join('/');
  const normalized = path.startsWith('/') ? path : '/' + path;
  if (prefix === '/') return normalized;
  if (
    normalized === prefix ||
    normalized.startsWith(prefix + '/') ||
    normalized.startsWith(prefix + '?') ||
    normalized.startsWith(prefix + '#')
  )
    return normalized;
  return prefix + normalized;
}
