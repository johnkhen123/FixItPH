// Location-based grouping for FixItPH.
// Reports are typed by hand ("Public Market entrance", "near the Public Market washroom"),
// so we compare the meaningful words and ignore filler words like "near" or "barangay".

import { parseCoordinates } from './maps';

/** Two reports count as neighbours within this distance (metres). */
export const NEARBY_RADIUS_METERS = 300;

/** Words that say nothing about which place it is. */
export const LOCATION_STOP_WORDS = [
  'near', 'nearby', 'beside', 'besides', 'at', 'in', 'on', 'of', 'the', 'a', 'an', 'and', 'or', 'to',
  'from', 'by', 'with', 'for', 'front', 'back', 'side', 'across', 'between', 'along', 'opposite',
  'outside', 'inside', 'before', 'after', 'this', 'that', 'area', 'corner', 'lane',
  'barangay', 'brgy', 'purok', 'sitio', 'street', 'st', 'road', 'rd', 'avenue', 'ave',
  'city', 'municipal', 'town',
  // Filipino fillers commonly typed by reporters
  'sa', 'ng', 'ang', 'mga', 'malapit', 'tabi', 'harap', 'likod',
];

const STOP = new Set(LOCATION_STOP_WORDS);

/** Meaningful, lower-cased words of a location, e.g. "near the Public Market" -> ["public","market"]. */
export function locationTokens(text) {
  const words = String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP.has(w));
  return [...new Set(words)];
}

function sharedCount(a, b) {
  let shared = 0;
  for (const word of a) if (b.has(word)) shared += 1;
  return shared;
}

/**
 * Two locations describe the same area when they share enough words.
 * "Public Market entrance" vs "Public Market washroom" share 2 of 3 words -> same area.
 * Threshold 0.6 keeps "Public Market" and "Public School" apart (they share only "public").
 */
export function locationsMatch(a, b, { threshold = 0.6 } = {}) {
  // Accepts text, a token array, or an already-built token Set.
  const toSet = (value) => (value instanceof Set ? value : new Set(Array.isArray(value) ? value : locationTokens(value)));
  const ta = toSet(a);
  const tb = toSet(b);
  if (!ta.size || !tb.size) return false;
  const shared = sharedCount(ta, tb);
  if (!shared) return false;
  return shared / Math.min(ta.size, tb.size) >= threshold;
}

/**
 * Cluster items into areas. Items without a usable location stay as single-item groups.
 * Returns [{ key, label, count, items }] with the biggest clusters first.
 */
export function groupByLocation(items, getLocation = (item) => item.location, { threshold = 0.6 } = {}) {
  const clusters = [];

  for (const item of items || []) {
    const location = String(getLocation(item) || '').trim();
    const tokens = locationTokens(location);

    if (tokens.length) {
      const match = clusters.find((cluster) => locationsMatch(cluster.tokens, tokens, { threshold }));
      if (match) {
        match.items.push(item);
        match.locations.push(location);
        continue;
      }
    }

    clusters.push({ tokens: new Set(tokens), items: [item], locations: location ? [location] : [] });
  }

  return clusters
    .map((cluster, index) => {
      // The shortest label is usually the clearest ("Public Market" beats "Public Market washroom").
      const label = [...cluster.locations].sort((a, b) => a.length - b.length)[0] || 'Location not given';
      return {
        key: `${label.toLowerCase()}-${index}`,
        label,
        tokens: cluster.tokens,
        count: cluster.items.length,
        items: cluster.items,
      };
    })
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

/** Great-circle distance in metres between two { lat, lng } points. */
export function haversineMeters(a, b) {
  if (!a || !b) return Number.POSITIVE_INFINITY;
  const R = 6_371_000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * The pin of a report: lat/lng columns when the database has them, otherwise the
 * "(lat, lng)" text the reporter's map writes into the location field.
 */
export function reportCoordinates(report) {
  if (!report) return null;
  if (Number.isFinite(report.lat) && Number.isFinite(report.lng)) return { lat: report.lat, lng: report.lng };
  return parseCoordinates(report.location);
}

/**
 * The one proximity rule used by every screen: two reports are neighbours when they
 * are within 300 m of each other OR their location text names the same street /
 * barangay. Reports without a pin fall back to the text comparison.
 */
export function isNearbyLocation(a, b, { radius = NEARBY_RADIUS_METERS } = {}) {
  const ca = reportCoordinates(a);
  const cb = reportCoordinates(b);
  if (ca && cb && haversineMeters(ca, cb) <= radius) return true;
  return locationsMatch(a?.location, b?.location);
}

/**
 * Other open reports near `target` (never the target itself).
 * `onlyUnassigned` keeps just the pending reports that have no work order yet, which
 * are the ones an admin can still bundle into one trip.
 */
export function nearbyOpenReports(target, reports, { onlyUnassigned = false, radius = NEARBY_RADIUS_METERS } = {}) {
  if (!target) return [];
  return (reports || []).filter(
    (r) =>
      r.id !== target.id &&
      r.status !== 'Resolved' &&
      (!onlyUnassigned || (r.status === 'Pending' && !r.work_order)) &&
      isNearbyLocation(target, r, { radius })
  );
}

/** Other open reports in the same area, excluding `target` itself. */
export function nearbyReports(target, reports) {
  return nearbyOpenReports(target, reports);
}

/** Pending reports with no work order yet, in the same area — good candidates for one trip. */
export function unassignedReportsNear(target, reports) {
  return nearbyOpenReports(target, reports, { onlyUnassigned: true });
}

/** Other unfinished work orders in the same area (staff route planning). */
export function nearbyWorkOrders(target, orders) {
  if (!target) return [];
  const targetReport = target.report ?? target;
  return (orders || []).filter(
    (o) => o.id !== target.id && o.status !== 'Resolved' && isNearbyLocation(targetReport, o.report ?? o)
  );
}
