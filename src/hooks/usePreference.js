import { useCallback, useEffect, useState } from 'react';

const EVENT = 'fixitph:pref';

/** Reads a JSON preference from localStorage, or the fallback when it is not set. */
export function readPreference(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

/** Writes a preference and tells every mounted component about the change. */
export function writePreference(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* private mode: the value still applies for this session */
  }
  window.dispatchEvent(new CustomEvent(EVENT, { detail: { key } }));
}

/**
 * A small localStorage-backed setting, shared by every component that uses it.
 * Used for the reporter map layer and the staff work queue sort.
 */
export function usePreference(key, fallback) {
  const [value, setValue] = useState(() => readPreference(key, fallback));

  useEffect(() => {
    const sync = (event) => {
      if (event?.detail?.key && event.detail.key !== key) return;
      setValue(readPreference(key, fallback));
    };
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, [key, fallback]);

  const set = useCallback((next) => writePreference(key, next), [key]);
  return [value, set];
}
