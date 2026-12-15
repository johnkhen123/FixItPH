import { Banknote, MapPin, Package, Route } from 'lucide-react';
import { PriorityBadge, StatusBadge } from '../ui/Badges';
import { MaterialsChips } from './CostEstimate';
import { combineEstimates } from '../../utils/estimator';
import { NEARBY_RADIUS_METERS } from '../../utils/locationGrouping';

const NEARBY_RULE = `within ${NEARBY_RADIUS_METERS} m or on the same street / barangay`;

/**
 * Read-only alert: "N other open reports near this location".
 * Used when an admin is looking at a report and could batch the work.
 */
export function NearbyReportsAlert({ reports = [], location, onOpen }) {
  if (!reports.length) return null;
  return (
    <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 space-y-2">
      <p className="flex items-start gap-2 text-sm font-semibold text-blue-800">
        <MapPin className="w-4 h-4 mt-0.5 shrink-0" />
        <span>
          {reports.length} other open {reports.length === 1 ? 'report' : 'reports'} found near “{location}”
        </span>
      </p>
      <p className="text-xs text-blue-700/80 leading-relaxed pl-6">
        Matched {NEARBY_RULE}. Assign them to one staff member to fix everything in a single trip.
      </p>
      <ul className="space-y-1.5">
        {reports.map((r) => (
          <li key={r.id}>
            <button
              type="button"
              onClick={() => onOpen?.(r)}
              disabled={!onOpen}
              className="w-full text-left flex flex-wrap items-center gap-2 rounded-lg bg-white/90 border border-blue-100 px-2.5 py-2 transition-colors enabled:hover:border-blue-300 disabled:cursor-default"
            >
              <span className="text-[11px] font-mono text-slate-400">{r.report_code}</span>
              <span className="flex-1 min-w-0 text-xs font-medium text-slate-700 truncate">{r.title}</span>
              <PriorityBadge priority={r.priority} />
              <StatusBadge status={r.status} />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Checkbox alert used inside the assignment modal, so one action can assign
 * the current report plus any unassigned reports in the same area.
 */
export function NearbyReportsPicker({ reports = [], selectedIds = [], onToggle, onToggleAll }) {
  if (!reports.length) return null;
  const allSelected = reports.every((r) => selectedIds.includes(r.id));
  const noneSelected = !reports.some((r) => selectedIds.includes(r.id));
  // Three or more items get their own scroll area so the form stays short.
  const listClass = reports.length >= 3 ? 'space-y-1.5 max-h-64 overflow-y-auto overscroll-contain pr-1' : 'space-y-1.5';

  return (
    <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="flex items-start gap-2 text-sm font-semibold text-blue-800">
          <MapPin className="w-4 h-4 mt-0.5 shrink-0" />
          <span>
            {reports.length} other open {reports.length === 1 ? 'report' : 'reports'} found near this location
          </span>
        </p>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => onToggleAll(true)}
            disabled={allSelected}
            className="min-h-9 rounded-lg px-2 text-xs font-semibold text-blue-700 hover:bg-white/70 hover:underline disabled:cursor-default disabled:text-blue-400 disabled:no-underline"
          >
            Select all
          </button>
          <span className="text-blue-300">|</span>
          <button
            type="button"
            onClick={() => onToggleAll(false)}
            disabled={noneSelected}
            className="min-h-9 rounded-lg px-2 text-xs font-semibold text-blue-700 hover:bg-white/70 hover:underline disabled:cursor-default disabled:text-blue-400 disabled:no-underline"
          >
            Clear all
          </button>
        </div>
      </div>
      <p className="text-xs text-blue-700/80 leading-relaxed">
        Matched {NEARBY_RULE}. Tick the reports this staff member should also handle. Each one gets its own work
        order with the same staff member and due date, so the crew can finish them in one trip.
      </p>
      <ul className={listClass}>
        {reports.map((r) => {
          const checked = selectedIds.includes(r.id);
          return (
            <li key={r.id}>
              <label
                className={`flex cursor-pointer items-start gap-2.5 rounded-lg border px-2.5 py-2 transition-colors ${
                  checked ? 'border-blue-300 bg-white' : 'border-blue-100 bg-white/60'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggle(r.id)}
                  className="mt-0.5 w-4 h-4 accent-blue-600 shrink-0"
                />
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-mono text-slate-400">{r.report_code}</span>
                    <PriorityBadge priority={r.priority} />
                    <StatusBadge status={r.status} />
                  </span>
                  <span className="block text-xs font-medium text-slate-700 mt-0.5">{r.title}</span>
                  <span className="block text-[11px] text-slate-400">{r.location}</span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * Live total for one trip: the summed cost range and the merged material list of the
 * primary report plus every ticked nearby report.
 */
export function CombinedTripSummary({ reports = [], className = '' }) {
  const combined = combineEstimates(reports);
  if (!reports.length) return null;

  return (
    <section className={`rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 space-y-3 min-w-0 ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="flex items-start gap-2 text-sm font-semibold text-emerald-900">
          <Route className="w-4 h-4 mt-0.5 shrink-0" />
          <span>Combined trip summary</span>
        </p>
        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-emerald-800">
          {combined.count} {combined.count === 1 ? 'report' : 'reports'}
        </span>
      </div>

      <div className="min-w-0">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
          <Banknote className="w-3.5 h-3.5" /> Estimated cost
        </p>
        <p className="text-xl font-bold text-slate-900 break-words">{combined.costLabel || 'Not set'}</p>
        <p className="text-[11px] text-slate-500">
          {combined.priced === combined.count
            ? 'Total of every report in this trip.'
            : `${combined.priced} of ${combined.count} reports have an estimate.`}
        </p>
      </div>

      {combined.materials.length > 0 && (
        <div className="min-w-0 space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
            <Package className="w-3.5 h-3.5" /> Needed materials ({combined.materials.length})
          </p>
          {combined.groups.map((group) => (
            <div key={group.category} className="min-w-0">
              <p className="text-[11px] font-semibold text-slate-500 mb-1">{group.category}</p>
              <MaterialsChips materials={group.materials} />
            </div>
          ))}
        </div>
      )}

      <p className="text-[11px] leading-relaxed text-slate-500">
        Each ticked report gets its own work order for the same staff member and due date.
      </p>
    </section>
  );
}
