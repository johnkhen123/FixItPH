import { useMemo } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { CircleCheck, Clock, FileText, RotateCcw, TriangleAlert, Timer, Wrench } from 'lucide-react';
import StatCard from '../../components/ui/StatCard';
import Button from '../../components/ui/Button';
import { PriorityBadge } from '../../components/ui/Badges';
import { ErrorState } from '../../components/ui/EmptyState';
import { Skeleton } from '../../components/ui/Skeleton';
import ReactionSummary from '../../components/reports/ReactionSummary';
import { useAsyncData } from '../../hooks/useAsyncData';
import { useRealtime } from '../../hooks/useRealtime';
import { fetchReopenRequests } from '../../services/audit';
import { computeAnalytics } from '../../utils/analytics';
import { formatDuration, formatWhen } from '../../utils/format';
import { PRIORITY_STYLES, STATUS_STYLES } from '../../utils/constants';

function BarRow({ label, value, max, barClass }) {
  return (
    <div className="flex items-center gap-3 text-xs">
      <span className="w-32 truncate text-slate-600" title={label}>{label}</span>
      <div className="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${barClass}`} style={{ width: `${max ? (value / max) * 100 : 0}%` }} />
      </div>
      <span className="w-6 text-right font-semibold text-slate-700">{value}</span>
    </div>
  );
}

function Panel({ title, children, loading }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5">
      <h3 className="font-bold text-slate-900 mb-4">{title}</h3>
      {loading ? <div className="space-y-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-4 w-full" />)}</div> : children}
    </div>
  );
}

export default function AdminOverview() {
  const navigate = useNavigate();
  const { reports, loading, error, reload, openAssign, requestReopen } = useOutletContext();
  const a = useMemo(() => computeAnalytics(reports), [reports]);

  // Residents flag "still not fixed" as audit entries; the admin team reopens from here.
  const reopenQ = useAsyncData(() => fetchReopenRequests(80), []);
  useRealtime(['audit_logs'], () => reopenQ.reload(true));
  const pendingRequests = useMemo(() => {
    const latest = new Map();
    for (const log of reopenQ.data || []) {
      if (!latest.has(log.entity_id)) latest.set(log.entity_id, log); // newest first
    }
    return [...latest.values()].filter((log) => log.action === 'report.reopen_requested').slice(0, 5);
  }, [reopenQ.data]);

  if (error) return <ErrorState message={error} onRetry={reload} />;

  const maxCat = Math.max(1, ...a.byCategory.map((c) => c.count));
  const maxPri = Math.max(1, ...a.byPriority.map((c) => c.count));
  const maxDay = Math.max(1, ...a.last7.map((d) => d.count));
  const rate = a.total ? Math.round((a.resolved / a.total) * 100) : 0;

  return (
    <>
      <div>
        <p className="text-xs font-semibold text-blue-600 uppercase tracking-wider mb-1">Administrator Portal</p>
        <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">System overview</h2>
        <p className="text-sm text-slate-500 mt-1">Live analytics across all community reports.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        <StatCard loading={loading} label="Total reports" value={a.total} hint={`${rate}% resolved`} icon={FileText} tone="blue" />
        <StatCard loading={loading} label="Pending" value={a.pending} hint={`${a.unassigned} not yet assigned`} icon={Clock} tone="amber" />
        <StatCard loading={loading} label="In progress" value={a.inProgress} hint="Being repaired" icon={Wrench} tone="purple" />
        <StatCard loading={loading} label="Resolved" value={a.resolved} hint="Completed" icon={CircleCheck} tone="emerald" />
        <StatCard loading={loading} label="Needs assignment" value={a.unassigned} hint="Unassigned open reports" icon={TriangleAlert} tone="red" />
        <StatCard loading={loading} label="Avg. resolution time" value={formatDuration(a.avgResolutionMs)} hint="Submitted → resolved" icon={Timer} tone="slate" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Panel title="Status breakdown" loading={loading}>
          <div className="flex h-3 rounded-full overflow-hidden bg-slate-100">
            {[['Pending', a.pending], ['In Progress', a.inProgress], ['Reopened', a.reopened], ['Resolved', a.resolved]].map(([s, n]) => (
              <div key={s} className={STATUS_STYLES[s].bar} style={{ width: `${a.total ? (n / a.total) * 100 : 0}%` }} title={`${s}: ${n}`} />
            ))}
          </div>
          <div className="flex flex-wrap gap-4 mt-3 text-xs text-slate-500">
            {[['Pending', a.pending], ['In Progress', a.inProgress], ['Reopened', a.reopened], ['Resolved', a.resolved]].map(([s, n]) => (
              <span key={s} className="flex items-center gap-1.5"><span className={`w-2.5 h-2.5 rounded-full ${STATUS_STYLES[s].bar}`} />{s} ({n})</span>
            ))}
          </div>
        </Panel>

        <Panel title="Reports — last 7 days" loading={loading}>
          <div className="flex items-end gap-2 h-28">
            {a.last7.map((d, i) => (
              <div key={i} className="flex-1 flex flex-col items-center justify-end gap-1 h-full">
                <span className="text-[10px] text-slate-500 font-semibold">{d.count}</span>
                <div className="w-full bg-blue-500 rounded-t" style={{ height: `${(d.count / maxDay) * 70 + 2}%` }} />
                <span className="text-[10px] text-slate-400">{d.label}</span>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="By category" loading={loading}>
          <div className="space-y-2.5">
            {a.byCategory.length ? a.byCategory.map((c) => <BarRow key={c.name} label={c.name} value={c.count} max={maxCat} barClass="bg-blue-500" />) : <p className="text-xs text-slate-400">No data yet.</p>}
          </div>
        </Panel>

        <Panel title="By priority" loading={loading}>
          <div className="space-y-2.5">
            {a.byPriority.map((p) => <BarRow key={p.name} label={p.name} value={p.count} max={maxPri} barClass={PRIORITY_STYLES[p.name].bar} />)}
          </div>
        </Panel>

        <Panel title="Staff workload" loading={loading}>
          {a.workload.length ? (
            <table className="w-full text-xs">
              <thead><tr className="text-left text-slate-400"><th className="pb-2 font-medium">Staff</th><th className="pb-2 font-medium text-right">Active</th><th className="pb-2 font-medium text-right">Resolved</th></tr></thead>
              <tbody>
                {a.workload.map((w) => (
                  <tr key={w.name} className="border-t border-slate-100">
                    <td className="py-2 text-slate-700 font-medium">{w.name}</td>
                    <td className="py-2 text-right">{w.active}</td>
                    <td className="py-2 text-right text-emerald-600">{w.resolved}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <p className="text-xs text-slate-400">No work orders assigned yet.</p>}
        </Panel>

        <Panel title="Re-check requests" loading={reopenQ.loading}>
          {pendingRequests.length ? (
            <div className="space-y-3">
              {pendingRequests.map((log) => {
                const report = reports.find((r) => String(r.id) === String(log.entity_id));
                return (
                  <div key={log.id} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-800 break-words">
                        {report?.title || log.details?.title || 'Report'}
                      </p>
                      <p className="text-xs text-slate-400 break-words">
                        {report?.report_code || log.details?.code || '—'} • {formatWhen(log.created_at)}
                        {log.details?.reason ? ` • “${log.details.reason}”` : ''}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => requestReopen(report || { id: log.entity_id, report_code: log.details?.code, title: log.details?.title })}
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Reopen
                    </Button>
                  </div>
                );
              })}
              <p className="text-[11px] text-slate-400">Residents asked for another look on these fixed reports.</p>
            </div>
          ) : <p className="text-xs text-slate-400">No re-check requests. Resolved fixes the community flags appear here.</p>}
        </Panel>

        <Panel title="Community reactions & staff performance" loading={loading}>
          <ReactionSummary reports={reports} />
        </Panel>

        <Panel title="Needs attention" loading={loading}>
          {a.needsAttention.length ? (
            <div className="space-y-3">
              {a.needsAttention.map((r) => (
                <div key={r.id} className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-800 truncate">{r.title}</p>
                    <p className="text-xs text-slate-400 flex items-center gap-2"><PriorityBadge priority={r.priority} /> {r.report_code} • {formatWhen(r.created_at)}</p>
                  </div>
                  <Button size="sm" onClick={() => openAssign(r)}>Assign</Button>
                </div>
              ))}
              <button onClick={() => navigate('/admin/reports')} className="text-xs font-semibold text-blue-600">View all reports →</button>
            </div>
          ) : <p className="text-xs text-slate-400">Every open report has been assigned. 🎉</p>}
        </Panel>
      </div>
    </>
  );
}
