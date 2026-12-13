import { useNavigate, useOutletContext } from 'react-router-dom';
import { CircleCheck, Clock, FileText, Plus, ChevronRight } from 'lucide-react';
import StatCard from '../../components/ui/StatCard';
import Button from '../../components/ui/Button';
import ReportList from '../../components/reports/ReportList';
import ReportFilters from '../../components/reports/ReportFilters';
import SubmissionScopeToggle from '../../components/reports/SubmissionScopeToggle';
import { useAuth } from '../../context/AuthContext';
import { greeting, isThisMonth } from '../../utils/format';

export default function ReporterOverview() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const {
    reports, loading, error, reload, list, visible, pulse, pulseLoading,
    mineOnly, setMineOnly, myCount, openForm, openDetail,
  } = useOutletContext();

  const total = reports.length;
  const resolved = reports.filter((r) => r.status === 'Resolved').length;
  const inProgress = reports.filter((r) => r.status === 'In Progress').length;
  const open = total - resolved;
  const thisMonth = reports.filter((r) => isThisMonth(r.created_at)).length;
  const rate = total ? Math.round((resolved / total) * 100) : 0;
  const firstName = user.isGuest ? '' : (user.full_name || '').split(' ')[0];

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-blue-600 uppercase tracking-wider mb-1">Community Portal</p>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 break-words">{greeting()}{firstName ? `, ${firstName}` : ''}.</h2>
          <p className="text-sm text-slate-500 mt-1">Track your reports and help make our community safer.</p>
        </div>
        <div className="bg-emerald-50/70 border border-emerald-100 px-4 py-3 rounded-2xl flex items-center gap-3 self-start">
          <div className="w-8 h-8 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center">
            <CircleCheck className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-800">Community pulse</h4>
            <p className="text-xs text-slate-500">
              {pulseLoading ? 'Loading…' : `${pulse ?? 0} issue${pulse === 1 ? '' : 's'} resolved this month`}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <StatCard loading={loading} label="Total reports" value={total} hint={`+${thisMonth} this month`} icon={FileText} tone="blue" />
        <StatCard loading={loading} label="Open reports" value={open} hint={`${inProgress} currently in progress`} icon={Clock} tone="amber" />
        <StatCard loading={loading} label="Resolved" value={resolved} hint={`${rate}% resolution rate`} icon={CircleCheck} tone="emerald" />
      </div>

      <div className="bg-blue-600 rounded-2xl p-5 sm:p-6 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg shadow-blue-500/20">
        <div>
          <h3 className="text-lg font-bold">Spot an issue?</h3>
          <p className="text-sm text-blue-100 mt-0.5">Submit a report in under 2 minutes.</p>
        </div>
        <button onClick={openForm} className="w-full sm:w-auto min-h-12 bg-white text-blue-600 hover:bg-blue-50 font-semibold text-sm px-5 py-3 rounded-xl shadow-sm flex items-center justify-center gap-2 transition-colors">
          <Plus className="w-4 h-4" /> Start a report
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h3 className="font-bold text-slate-900 text-lg">{user.isGuest ? 'Recent community reports' : 'My submitted reports'}</h3>
            <p className="text-xs text-slate-400 mt-0.5">Updates on issues you've reported</p>
          </div>
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:gap-3">
            <ReportFilters filters={list.filters} setFilter={list.setFilter} reset={list.reset} isFiltered={list.isFiltered} />
            <button onClick={() => navigate('/reporter/reports')} className="min-h-11 px-1 text-sm sm:text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 whitespace-nowrap">
              View all <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <SubmissionScopeToggle
            mineOnly={mineOnly}
            onChange={setMineOnly}
            mineCount={myCount}
            totalCount={list.filtered.length}
          />
          <p className="text-xs text-slate-400">
            {mineOnly ? 'Only the reports you submitted from this browser.' : 'Every report is shown with its reference code and live status.'}
          </p>
        </div>

        <ReportList
          reports={visible.slice(0, 5)}
          loading={loading}
          error={error}
          onRetry={reload}
          onSelect={openDetail}
          emptyTitle={
            mineOnly
              ? 'No reports from this browser yet'
              : total ? 'No reports match your filters' : "You haven't reported anything yet"
          }
          emptyDescription={
            mineOnly
              ? 'Submit a report and it will be listed here for quick tracking.'
              : total ? 'Try a different search or status.' : 'Spotted a problem? Report it and track the repair here.'
          }
          emptyAction={!mineOnly && !total && <Button onClick={openForm}><Plus className="w-4 h-4" /> Report an issue</Button>}
        />
      </div>
    </>
  );
}
