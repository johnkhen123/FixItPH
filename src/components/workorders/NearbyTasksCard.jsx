import { Route } from 'lucide-react';
import Button from '../ui/Button';
import { PriorityBadge, StatusBadge } from '../ui/Badges';
import { CombinedTripSummary } from '../reports/NearbyReports';

/**
 * Staff route helper shown on a work order: other unfinished jobs in the same area,
 * plus the combined cost and materials for the whole trip.
 */
export default function NearbyTasksCard({ current, items = [], onOpen, onStart, onResolve }) {
  if (!items.length) return null;
  const tripReports = [current?.report, ...items.map((o) => o.report || o)].filter(Boolean);

  return (
    <>
    <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 space-y-2">
      <p className="flex items-start gap-2 text-sm font-semibold text-amber-900">
        <Route className="w-4 h-4 mt-0.5 shrink-0" />
        <span>
          Nearby tasks on your route ({items.length})
        </span>
      </p>
      <p className="text-xs text-amber-800/80 leading-relaxed pl-6">
        Same area as this job — you can start or finish these during the same visit. Bring the combined
        materials below so one trip covers every issue.
      </p>
      <ul className="space-y-2">
        {items.map((o) => {
          const report = o.report || o;
          return (
            <li
              key={o.id}
              className="rounded-lg bg-white/90 border border-amber-100 px-2.5 py-2 space-y-2"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-mono text-slate-400">{report.report_code}</span>
                <PriorityBadge priority={report.priority} />
                <StatusBadge status={o.status} />
              </div>
              <p className="text-xs font-medium text-slate-700">{report.title}</p>
              <p className="text-[11px] text-slate-400">{report.location}</p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" onClick={() => onOpen?.(o)}>Open</Button>
                {o.status === 'Pending' && onStart && (
                  <Button size="sm" onClick={() => onStart(o)}>Start work</Button>
                )}
                {o.status === 'In Progress' && onResolve && (
                  <Button size="sm" variant="success" onClick={() => onResolve(o)}>Mark resolved</Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
    <CombinedTripSummary reports={tripReports} className="mt-3" />
    </>
  );
}
