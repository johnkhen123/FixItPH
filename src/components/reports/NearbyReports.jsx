import { MapPin } from 'lucide-react';
import { PriorityBadge, StatusBadge } from '../ui/Badges';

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
        Assign them to one staff member to fix everything in a single trip.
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

  return (
    <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <p className="flex items-start gap-2 text-sm font-semibold text-blue-800">
          <MapPin className="w-4 h-4 mt-0.5 shrink-0" />
          <span>
            {reports.length} other open {reports.length === 1 ? 'report' : 'reports'} found near this location
          </span>
        </p>
        <button
          type="button"
          onClick={() => onToggleAll(!allSelected)}
          className="shrink-0 text-xs font-semibold text-blue-700 hover:underline"
        >
          {allSelected ? 'Clear all' : 'Select all'}
        </button>
      </div>
      <p className="text-xs text-blue-700/80 leading-relaxed">
        Tick the reports this staff member should also handle. Each one gets its own work order with the same
        staff member and due date, so the crew can finish them in one trip.
      </p>
      <ul className="space-y-1.5">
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
