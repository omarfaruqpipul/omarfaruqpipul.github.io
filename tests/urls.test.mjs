/** Regression checks for public behavior. Keep fixture assertions aligned with
 * intentional content changes; do not weaken pagination or publishing guarantees.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { withBase } from '../src/lib/urls.mjs';

test('repository links receive the prefix exactly once', () => {
  assert.equal(withBase('/', '/portfolio'), '/portfolio/');
  assert.equal(withBase('/about/', '/portfolio'), '/portfolio/about/');
  assert.equal(withBase('images/photo.jpg', '/portfolio/'), '/portfolio/images/photo.jpg');
  assert.equal(withBase('/portfolio/about/', '/portfolio'), '/portfolio/about/');
  assert.equal(withBase('/portfolio', '/portfolio'), '/portfolio');
  assert.equal(withBase('/portfolio-extra/', '/portfolio'), '/portfolio/portfolio-extra/');
});
test('root sites and query strings are preserved', () => {
  assert.equal(withBase('/', '/'), '/');
  assert.equal(
    withBase('/blog/?tag=learning#posts', '/portfolio'),
    '/portfolio/blog/?tag=learning#posts',
  );
  assert.equal(withBase('/portfolio?tag=learning', '/portfolio'), '/portfolio?tag=learning');
});
test('external URLs, protocols, fragments, and queries remain unchanged', () => {
  for (const value of [
    'https://example.com/path',
    '//example.com/a',
    'mailto:hello@example.com',
    'tel:+12345',
    'data:image/svg+xml,a',
    'blob:https://example.com/id',
    '#heading',
    '?tag=learning',
    '',
  ]) {
    assert.equal(withBase(value, '/portfolio'), value);
  }
});
