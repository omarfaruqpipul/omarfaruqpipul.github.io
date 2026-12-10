/** Regression checks for public behavior. Keep fixture assertions aligned with
 * intentional content changes; do not weaken pagination or publishing guarantees.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { isPublished } from '../src/lib/publishing.mjs';

const now = new Date('2026-12-08T00:00:00Z');
test('drafts and scheduled articles stay private, even in sample mode', () => {
  assert.equal(isPublished({ draft: true, sample: true }, { showSamples: true, now }), false);
  assert.equal(isPublished({ date: '2027-01-01' }, { now }), false);
  assert.equal(isPublished({ date: '2026-12-08' }, { now }), true);
  assert.equal(isPublished({ date: '2026-12-07' }, { now }), true);
});
test('sample visibility does not affect real content', () => {
  assert.equal(isPublished({ sample: true }, { now }), false);
  assert.equal(isPublished({ sample: true }, { showSamples: true, now }), true);
  assert.equal(isPublished({ sample: false }, { showSamples: false, now }), true);
  assert.equal(isPublished({}, { now }), true);
});
