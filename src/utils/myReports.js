// Reports this browser submitted, remembered locally so residents can find them again.
// The community feed still shows every report; this list is only a shortcut.

const KEY = 'fixitph:my-reports';
const MAX = 100;

/** Ids of reports submitted from this browser, newest first. */
export function getMyReportIds() {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) || '[]');
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id) => typeof id === 'string' && id).slice(0, MAX);
  } catch {
    return [];
  }
}

/** Adds (or moves to the front) one submitted report id. */
export function rememberReport(id) {
  if (!id) return;
  const value = String(id);
  try {
    const next = [value, ...getMyReportIds().filter((existing) => existing !== value)].slice(0, MAX);
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Private mode or full storage: tracking is a convenience, never a blocker.
  }
}

/** Forgets one report id (used when a resident deletes their own report). */
export function forgetReport(id) {
  if (!id) return;
  const value = String(id);
  try {
    localStorage.setItem(KEY, JSON.stringify(getMyReportIds().filter((existing) => existing !== value)));
  } catch {
    // Ignore storage failures.
  }
}
