/** Journey dates may be YYYY, YYYY-MM, or omitted when the source is undated.
 * Keep year-only values as years: never invent January as an issue/study date.
 */
export function formatJourneyDate(value) {
  if (!value) return '';
  if (/^\d{4}$/.test(value)) return value;
  return new Intl.DateTimeFormat('en', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${value}-01T00:00:00Z`));
}

/** An end without a start is a completion date. Only dated, open-ended career
 * entries retain the existing “Present” convention; undated credentials do not.
 */
export function journeyDate(item) {
  const start = formatJourneyDate(item.start);
  const end = formatJourneyDate(item.end);
  if (!start) return end;
  if (end) return start === end ? start : `${start} — ${end}`;
  return ['experience', 'education', 'volunteering', 'research'].includes(item.type)
    ? `${start} — Present`
    : start;
}

/** Explicit order wins; otherwise use newest start/completion first and put
 * undated entries last. Equal dates preserve the author's YAML ordering.
 */
export function compareJourneyDates(a, b) {
  return (
    (a.order ?? 99) - (b.order ?? 99) ||
    (b.start || b.end || '').localeCompare(a.start || a.end || '')
  );
}

/** A year-only end includes the whole year, so Sep 2024 → 2024 is valid.
 * @param {{ start?: string, end?: string }} period
 */
export function validJourneyRange({ start, end }) {
  if (!start || !end) return true;
  return (end.length === 4 ? `${end}-12` : end) >= (start.length === 4 ? `${start}-01` : start);
}
