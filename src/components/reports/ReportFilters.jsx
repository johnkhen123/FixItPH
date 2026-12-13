import { X } from 'lucide-react';
import { PRIORITIES, STATUSES } from '../../utils/constants';

const selectClass =
  'min-w-0 flex-1 sm:flex-none bg-slate-50 text-slate-600 text-base sm:text-xs font-medium border border-slate-200 rounded-xl px-3 py-2 min-h-11 outline-none focus:border-blue-500';

export default function ReportFilters({
  filters, setFilter, reset, isFiltered,
  categories, staff, showPriority = false, showCategory = false, showAssignment = false, showAssignee = false,
}) {
  return (
    <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
      <select aria-label="Filter by status" value={filters.status} onChange={(e) => setFilter('status', e.target.value)} className={selectClass}>
        <option value="All">All statuses</option>
        {STATUSES.map((s) => <option key={s}>{s}</option>)}
      </select>
      {showPriority && (
        <select aria-label="Filter by priority" value={filters.priority} onChange={(e) => setFilter('priority', e.target.value)} className={selectClass}>
          <option value="All">All priorities</option>
          {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
        </select>
      )}
      {showCategory && (
        <select aria-label="Filter by category" value={filters.category} onChange={(e) => setFilter('category', e.target.value)} className={selectClass}>
          <option value="All">All categories</option>
          {(categories || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      )}
      {showAssignment && (
        <select aria-label="Filter by assignment" value={filters.assignment} onChange={(e) => setFilter('assignment', e.target.value)} className={selectClass}>
          <option value="All">Assigned & unassigned</option>
          <option value="unassigned">Unassigned only</option>
          <option value="assigned">Assigned only</option>
        </select>
      )}
      {showAssignee && (
        <select aria-label="Filter by staff" value={filters.assignee} onChange={(e) => setFilter('assignee', e.target.value)} className={selectClass}>
          <option value="All">All staff</option>
          {(staff || []).map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
        </select>
      )}
      {isFiltered && (
        <button onClick={reset} className="min-h-11 px-2 text-sm sm:text-xs font-semibold text-slate-500 hover:text-slate-800 flex items-center gap-1">
          <X className="w-3.5 h-3.5" /> Clear
        </button>
      )}
    </div>
  );
}
