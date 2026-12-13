import { useOutletContext } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Button from '../../components/ui/Button';
import ReportList from '../../components/reports/ReportList';
import ReportFilters from '../../components/reports/ReportFilters';
import SubmissionScopeToggle from '../../components/reports/SubmissionScopeToggle';

export default function MyReports() {
  const { user } = useAuth();
  const {
    reports, loading, error, reload, list, visible,
    mineOnly, setMineOnly, myCount, openForm, openDetail,
  } = useOutletContext();

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <h3 className="font-bold text-slate-900 text-lg">{user.isGuest ? 'Community reports' : 'My reports'}</h3>
          <p className="text-xs text-slate-400 mt-0.5">
            {loading ? 'Loading…' : `Showing ${visible.length} of ${reports.length} reports • updates appear live`}
          </p>
        </div>
        <ReportFilters filters={list.filters} setFilter={list.setFilter} reset={list.reset} isFiltered={list.isFiltered} />
      </div>

      <div className="space-y-2">
        <SubmissionScopeToggle
          mineOnly={mineOnly}
          onChange={setMineOnly}
          mineCount={myCount}
          totalCount={list.filtered.length}
        />
        {mineOnly && (
          <p className="text-xs text-slate-400 leading-relaxed">
            Reports you submitted from this browser, saved on this device. Search, status and priority filters still apply.
          </p>
        )}
      </div>

      <ReportList
        reports={visible}
        loading={loading}
        error={error}
        onRetry={reload}
        onSelect={openDetail}
        skeletonRows={4}
        emptyTitle={
          mineOnly
            ? 'No reports from this browser yet'
            : reports.length ? 'No reports match your filters' : "You haven't reported anything yet"
        }
        emptyDescription={
          mineOnly
            ? 'Submit a report and it will be listed here for quick tracking.'
            : reports.length ? 'Try a different search or status.' : 'Your submitted reports will show up here.'
        }
        emptyAction={!mineOnly && !reports.length && <Button onClick={openForm}><Plus className="w-4 h-4" /> Report an issue</Button>}
      />
    </div>
  );
}
