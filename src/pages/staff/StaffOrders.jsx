import { useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { Layers, MapPin } from 'lucide-react';
import ReportFilters from '../../components/reports/ReportFilters';
import WorkOrderListView from '../../components/workorders/WorkOrderListView';
import { groupByLocation } from '../../utils/locationGrouping';
import { usePreference } from '../../hooks/usePreference';
import { sortWorkOrders } from '../../utils/workOrderSort';

export default function StaffOrders() {
  const ctx = useOutletContext();
  const { list, orders, loading } = ctx;
  const [grouped, setGrouped] = useState(false);
  // Default order comes from Settings: nearest SLA deadline or highest priority.
  const [sort] = usePreference('fixitph_staff_sort', 'sla');
  const sorted = useMemo(() => sortWorkOrders(list.filtered, sort), [list.filtered, sort]);
  const clusters = grouped ? groupByLocation(sorted, (o) => o.report?.location) : [];

  const emptyTitle = orders.length ? 'No work orders match your filters' : 'No work orders yet';
  const emptyDescription = orders.length
    ? 'Try a different search or status.'
    : 'When an admin assigns you a report, it will show up here.';

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 sm:p-6 space-y-4">
      <div className="flex flex-col gap-3 pb-4 border-b border-slate-100">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
          <div>
            <h3 className="font-bold text-slate-900 text-lg">My work orders</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {loading ? 'Loading…' : `Showing ${list.filtered.length} of ${orders.length} • new assignments appear live`}
            </p>
            <p className="text-[11px] text-slate-400 mt-1">
              Sorted by {sort === 'priority' ? 'highest priority' : 'nearest SLA deadline'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setGrouped((v) => !v)}
              aria-pressed={grouped}
              className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                grouped
                  ? 'border-blue-500 bg-blue-50 text-blue-700'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:text-blue-700'
              }`}
            >
              <Layers className="w-4 h-4" />
              Group by location
            </button>
            <ReportFilters filters={list.filters} setFilter={list.setFilter} reset={list.reset} isFiltered={list.isFiltered} showPriority />
          </div>
        </div>
      </div>

      {grouped && clusters.length ? (
        <div className="space-y-5">
          {clusters.map((cluster) => (
            <section key={cluster.key} className="rounded-2xl border border-slate-200 bg-slate-50/50 p-3 sm:p-4">
              <header className="flex flex-wrap items-center gap-2 mb-3">
                <span className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4" />
                </span>
                <h4 className="font-semibold text-slate-800 text-sm">{cluster.label}</h4>
                <span className="text-[11px] font-bold uppercase tracking-wider text-blue-700 bg-blue-100 rounded-full px-2 py-0.5">
                  {cluster.count} {cluster.count === 1 ? 'task' : 'tasks'}
                </span>
                {cluster.count > 1 && (
                  <span className="text-xs text-slate-400">Do these in one trip</span>
                )}
              </header>
              <WorkOrderListView {...ctx} orders={cluster.items} emptyTitle={emptyTitle} emptyDescription={emptyDescription} />
            </section>
          ))}
        </div>
      ) : (
        <WorkOrderListView {...ctx} orders={sorted} emptyTitle={emptyTitle} emptyDescription={emptyDescription} />
      )}
    </div>
  );
}
