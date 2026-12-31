/** Static Astro/Tailwind configuration. Edit deployment values in site.config.mjs.
 * The Markdown plugin prefixes local links for GitHub Pages without touching external URLs.
 */
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import { unified } from '@astrojs/markdown-remark';
import { resumeDevDownload } from './scripts/generate-resume.mjs';
import deployment from './site.config.mjs';
import { withBase } from './src/lib/urls.mjs';

const base = process.env.PORTFOLIO_TEST_BASE || deployment.base;
function prefixMarkdownLinks() {
  return (tree) => {
    function visit(node) {
      if (typeof node.url === 'string' && node.url.startsWith('/'))
        node.url = withBase(node.url, base);
      if (node.children) node.children.forEach(visit);
    }
    visit(tree);
  };
}

export default defineConfig({
  site: deployment.origin || undefined,
  base,
  output: 'static',
  trailingSlash: 'always',
  vite: {
    plugins: [tailwindcss(), { name: 'resume-dev-download', configureServer: resumeDevDownload }],
  },
  markdown: { processor: unified({ remarkPlugins: [prefixMarkdownLinks] }) },
});
