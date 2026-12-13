import { useCallback, useMemo, useState } from 'react';
import { forgetReport, getMyReportIds, rememberReport } from '../utils/myReports';

/** Reactive view of the report ids this browser submitted (see utils/myReports). */
export function useMyReports() {
  const [ids, setIds] = useState(() => getMyReportIds());

  const remember = useCallback((id) => {
    rememberReport(id);
    setIds(getMyReportIds());
  }, []);

  const forget = useCallback((id) => {
    forgetReport(id);
    setIds(getMyReportIds());
  }, []);

  const set = useMemo(() => new Set(ids), [ids]);
  return { ids: set, count: ids.length, remember, forget };
}
