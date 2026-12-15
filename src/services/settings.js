import { supabase } from '../utils/supabaseClient';
import { EMERGENCY_CONTACTS } from '../utils/constants';

// Shared settings live in public.app_settings (see settings.sql). Until that SQL is
// run, the same values are kept in localStorage so every screen still works.
export const SETTINGS_KEY = 'fixitph_app_settings';

export const DEFAULT_SLA_HOURS = { Low: 72, Medium: 48, High: 24, Critical: 4 };

export const DEFAULT_HOTLINES = EMERGENCY_CONTACTS.map((c) => ({ ...c }));

const listeners = new Set();
let cache = null;
let source = 'local'; // 'db' when app_settings answered, 'local' otherwise

function readLocal() {
  try {
    return JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {};
  } catch {
    return {};
  }
}

function writeLocal(value) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(value));
  } catch {
    /* private mode: keep the values in memory for this session */
  }
}

function build(raw) {
  const hours = raw.sla_hours || {};
  const sla = {};
  for (const level of Object.keys(DEFAULT_SLA_HOURS)) {
    const value = Number(hours[level]);
    sla[level] = Number.isFinite(value) && value > 0 ? value : DEFAULT_SLA_HOURS[level];
  }
  const hotlines = Array.isArray(raw.emergency_contacts) && raw.emergency_contacts.length
    ? raw.emergency_contacts
    : DEFAULT_HOTLINES;
  return { sla_hours: sla, emergency_contacts: hotlines };
}

function notify() {
  const payload = { settings: cache, source };
  listeners.forEach((fn) => fn(payload));
}

/** Current values without waiting for the network. */
export function getSettings() {
  if (!cache) cache = build(readLocal());
  return cache;
}

export function getSettingsSource() {
  return source;
}

export function subscribeSettings(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Reads app_settings, falling back to the local copy when the table is not there yet. */
export async function loadSettings() {
  const local = readLocal();
  const { data, error } = await supabase.from('app_settings').select('key, value');
  const merged = { ...local };
  if (!error && Array.isArray(data)) {
    for (const row of data) merged[row.key] = row.value;
    source = 'db';
  } else {
    source = 'local';
  }
  cache = build(merged);
  notify();
  return cache;
}

/**
 * Saves one setting. The local copy is always written first, so the change is
 * visible at once; `shared` says whether the database accepted it too.
 */
export async function saveSetting(key, value) {
  const local = { ...readLocal(), [key]: value };
  writeLocal(local);
  cache = build(local);
  notify();

  const { error } = await supabase
    .from('app_settings')
    .upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: 'key' });
  if (!error) source = 'db';
  return { shared: !error, error };
}
