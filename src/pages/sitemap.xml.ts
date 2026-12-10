/** Generate canonical sitemap URLs at build time. Sample mode/unconfigured origins
 * yield an empty sitemap. Internal paths always pass through the base-path helper.
 */
import { posts, projects, url, profile } from '../lib/data';
import deployment from '../../site.config.mjs';
export async function GET() {
  const routes =
    !deployment.origin || profile.showSamples
      ? []
      : [
          '/',
          '/about/',
          '/journey/',
          '/projects/',
          '/blog/',
          '/contact/',
          '/resume/',
          ...(await posts()).map((p) => `/blog/${p.id}/`),
          ...(await projects()).map((p) => `/projects/${p.id}/`),
        ];
  const escape = (value: string) =>
    value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${routes.map((path) => `<url><loc>${escape(deployment.origin + url(path))}</loc></url>`).join('')}</urlset>`,
    { headers: { 'Content-Type': 'application/xml' } },
  );
}
