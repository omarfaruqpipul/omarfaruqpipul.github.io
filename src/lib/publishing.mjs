/** Shared publication predicate. Drafts and future articles are never published.
 * Sample visibility is controlled centrally; tests use an explicit clock.
 */
export function isPublished(data, { showSamples = false, now = new Date() } = {}) {
  return !data.draft && (!data.sample || showSamples) && (!data.date || new Date(data.date) <= now);
}
