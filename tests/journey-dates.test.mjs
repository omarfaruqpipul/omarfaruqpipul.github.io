/** Source documents have different date precision. Guard against invented months,
 * false ongoing credentials, and invalid ordering as more milestones are added.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatJourneyDate,
  journeyDate,
  compareJourneyDates,
  validJourneyRange,
} from '../src/lib/journey-dates.mjs';

test('journey dates retain source precision and distinguish completion from ongoing work', () => {
  assert.equal(formatJourneyDate('2021'), '2021');
  assert.equal(formatJourneyDate('2025-03'), 'Mar 2025');
  assert.equal(journeyDate({ type: 'certification' }), '');
  assert.equal(journeyDate({ type: 'education' }), '');
  assert.equal(journeyDate({ type: 'education', end: '2016' }), '2016');
  assert.equal(journeyDate({ type: 'experience', start: '2025-03' }), 'Mar 2025 — Present');
  assert.equal(journeyDate({ type: 'award', start: '2021' }), '2021');
  assert.equal(
    journeyDate({ type: 'education', start: '2020-02', end: '2024-06' }),
    'Feb 2020 — Jun 2024',
  );
  assert.equal(journeyDate({ type: 'education', start: '2016', end: '2016' }), '2016');
});

test('undated entries sort after dated entries unless explicitly ordered', () => {
  const entries = [
    { id: 'undated' },
    { id: 'completed', end: '2016' },
    { id: 'current', start: '2025-03' },
    { id: 'pinned', order: 1 },
  ];
  assert.deepEqual(
    entries.sort(compareJourneyDates).map((e) => e.id),
    ['pinned', 'current', 'completed', 'undated'],
  );
});

test('range checks tolerate partial dates but reject reversed periods', () => {
  assert.equal(validJourneyRange({ start: '2024-09', end: '2024' }), true);
  assert.equal(validJourneyRange({ start: '2024', end: '2024-01' }), true);
  assert.equal(validJourneyRange({ start: '2025', end: '2024' }), false);
  assert.equal(validJourneyRange({ start: '2024-09', end: '2024-08' }), false);
  assert.equal(validJourneyRange({ end: '2016' }), true);
});
