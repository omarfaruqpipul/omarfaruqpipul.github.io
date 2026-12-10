/** Fail deployment early if site.config.mjs has no valid destination. This check
 * only validates local configuration; it does not create or publish a GitHub repository.
 */
import deployment from '../site.config.mjs';

if (!deployment.origin) {
  console.error(
    'Set origin and base in site.config.mjs before deploying. See README.md → GitHub Pages.',
  );
  process.exit(1);
}
try {
  const parsed = new URL(deployment.origin);
  if (parsed.protocol !== 'https:' || parsed.origin !== deployment.origin)
    throw new Error('Use only the HTTPS origin, with no trailing slash or path.');
  if (deployment.base !== '/' && !/^\/[A-Za-z0-9._-]+$/.test(deployment.base))
    throw new Error('Use / or /repository-name as the base path.');
  console.log(
    `Deployment destination: ${deployment.origin}${deployment.base === '/' ? '/' : deployment.base + '/'}`,
  );
} catch (error) {
  console.error(`Invalid deployment configuration: ${error.message}`);
  process.exit(1);
}
