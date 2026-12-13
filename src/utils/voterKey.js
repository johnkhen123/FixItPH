const STORAGE_KEY = 'fixitph_voter_key';

function createKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

/**
 * Anonymous identity for community reactions, kept in localStorage so guests never
 * need an account. Survives refreshes on the same browser; a blocked storage
 * (private mode) still works for the current page view.
 */
export function getVoterKey() {
  try {
    const existing = localStorage.getItem(STORAGE_KEY);
    if (existing && existing.trim()) return existing;
    const created = createKey();
    localStorage.setItem(STORAGE_KEY, created);
    return created;
  } catch {
    return createKey();
  }
}
