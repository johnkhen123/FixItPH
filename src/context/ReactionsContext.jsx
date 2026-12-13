import { createContext, useCallback, useContext, useMemo } from 'react';
import { fetchReactionRows, removeReaction, saveReaction } from '../services/reactions';
import { useAsyncData } from '../hooks/useAsyncData';
import { useRealtime } from '../hooks/useRealtime';
import { getVoterKey } from '../utils/voterKey';
import { REACTION_KEYS } from '../utils/constants';

const ReactionsContext = createContext(null);

/**
 * Loads every reaction once, derives per-report counts + the current browser's own
 * reactions, and refreshes live when `report_reactions` changes.
 * One vote per browser per report: insert, switch, or toggle off.
 */
export function ReactionsProvider({ children }) {
  const voterKey = useMemo(() => getVoterKey(), []);
  const q = useAsyncData(fetchReactionRows, []);
  const rows = useMemo(() => q.data || [], [q.data]);
  const { reload } = q;

  useRealtime(['report_reactions'], () => reload(true));

  const counts = useMemo(() => {
    const map = new Map();
    for (const row of rows) {
      if (!row?.report_id || !REACTION_KEYS.includes(row.reaction_type)) continue;
      const tally = map.get(row.report_id) || { like: 0, heart: 0, wow: 0, angry: 0, total: 0 };
      tally[row.reaction_type] += 1;
      tally.total += 1;
      map.set(row.report_id, tally);
    }
    return map;
  }, [rows]);

  const mine = useMemo(() => {
    const map = new Map();
    for (const row of rows) {
      if (row?.report_id && row.voter_key === voterKey) map.set(row.report_id, row.reaction_type);
    }
    return map;
  }, [rows, voterKey]);

  const toggle = useCallback(
    async (reportId, type) => {
      if (!reportId || !REACTION_KEYS.includes(type)) return;
      if (mine.get(reportId) === type) await removeReaction({ reportId, voterKey });
      else await saveReaction({ reportId, voterKey, type });
      await reload(true);
    },
    [mine, reload, voterKey]
  );

  const value = useMemo(
    () => ({ counts, mine, error: q.error, toggle }),
    [counts, mine, q.error, toggle]
  );
  return <ReactionsContext.Provider value={value}>{children}</ReactionsContext.Provider>;
}

export function useReactions() {
  const ctx = useContext(ReactionsContext);
  if (!ctx) throw new Error('useReactions must be used inside <ReactionsProvider>');
  return ctx;
}
