import { useEffect, useState } from 'react';
import { getSettings, getSettingsSource, loadSettings, subscribeSettings } from '../services/settings';

/** Shared SLA policy and emergency hotlines, kept in sync across screens. */
export function useAppSettings() {
  const [state, setState] = useState(() => ({
    settings: getSettings(),
    source: getSettingsSource(),
    loading: true,
  }));

  useEffect(() => {
    let alive = true;
    const unsubscribe = subscribeSettings(({ settings, source }) => {
      if (alive) setState({ settings, source, loading: false });
    });
    loadSettings()
      .catch(() => {})
      .finally(() => {
        if (alive) setState((s) => ({ ...s, loading: false }));
      });
    return () => {
      alive = false;
      unsubscribe();
    };
  }, []);

  return state;
}
