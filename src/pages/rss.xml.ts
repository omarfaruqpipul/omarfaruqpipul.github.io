/** Generate RSS during the static build. Only real published articles enter the feed;
 * configure the origin in site.config.mjs to enable meaningful absolute URLs.
 */
import rss from '@astrojs/rss';
import { posts, profile, url } from '../lib/data';
import deployment from '../../site.config.mjs';
export async function GET() {
  if (!deployment.origin)
    return new Response(
      '<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Portfolio feed — destination not configured</title><link></link><description>Configure the site origin to enable this feed.</description></channel></rss>',
      { headers: { 'Content-Type': 'application/xml' } },
    );
  return rss({
    title: `${profile.name} — Writing`,
    description: profile.description,
    site: deployment.origin,
    items: (await posts())
      .filter((post) => !post.data.sample)
      .map((post) => ({
        title: post.data.title,
        description: post.data.description,
        pubDate: post.data.date,
        link: url(`/blog/${post.id}/`),
      })),
  });
}
