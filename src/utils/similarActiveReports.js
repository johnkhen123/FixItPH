import { locationTokens } from './locationGrouping';

// Words that appear in almost every report title, so they say nothing about the issue.
const TITLE_STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'near', 'from', 'this', 'that', 'there', 'have', 'has', 'been', 'still',
  'broken', 'damaged', 'leaking', 'leak', 'not', 'working', 'needs', 'need', 'please', 'very', 'some',
  'issue', 'problem', 'public', 'area',
]);

function titleWords(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 3 && !TITLE_STOP_WORDS.has(word));
}

/**
 * Finds active (not yet resolved) reports that may be the same issue.
 * A report counts as similar when it shares the category, the location/landmark
 * keywords, or a meaningful part of the issue title.
 * Returns up to `limit` matches, strongest first: [{ report, score, reasons }].
 */
export function findSimilarActiveReports(reports, { categoryId, title, location } = {}, limit = 3) {
  const category = categoryId ? String(categoryId) : '';
  const myLocation = locationTokens(location);
  const myTitle = new Set(titleWords(title));

  const matches = [];

  for (const report of reports || []) {
    if (!report || report.status === 'Resolved') continue;

    const sameCategory = !!category && String(report.category_id) === category;
    const sharedLocation = myLocation.filter((word) => locationTokens(report.location).includes(word));
    const theirTitle = new Set(titleWords(report.title));
    const sharedTitle = [...myTitle].filter((word) => theirTitle.has(word));
    const titleMatch =
      sharedTitle.length >= 2 || (myTitle.size > 0 && sharedTitle.length / myTitle.size >= 0.5);

    if (!sameCategory && !sharedLocation.length && !titleMatch) continue;

    const reasons = [];
    if (sharedLocation.length) reasons.push('same location');
    if (titleMatch) reasons.push('similar issue');
    if (sameCategory) reasons.push('same category');

    matches.push({
      report,
      score:
        (sharedLocation.length ? 3 : 0) +
        (titleMatch ? 2 : 0) +
        sharedTitle.length +
        (sameCategory ? 1 : 0),
      reasons,
    });
  }

  return matches
    .sort(
      (a, b) =>
        b.score - a.score ||
        new Date(b.report.created_at || 0) - new Date(a.report.created_at || 0)
    )
    .slice(0, limit);
}
