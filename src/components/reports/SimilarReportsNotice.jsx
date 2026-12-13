import { Info } from 'lucide-react';
import { StatusBadge } from '../ui/Badges';

/**
 * Non-blocking notice shown in the report form when similar active reports exist.
 * It never prevents submitting — the crew can still merge the reports later.
 */
export default function SimilarReportsNotice({ matches = [], loading = false }) {
  if (loading || !matches.length) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-2xl border border-amber-200 bg-amber-50/80 p-3.5 sm:p-4 space-y-3"
    >
      <div className="flex items-start gap-2.5">
        <span className="w-7 h-7 shrink-0 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
          <Info className="w-4 h-4" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-bold text-amber-900">
            Maybe this has already been reported?
          </p>
          <p className="text-[13px] text-amber-800/90 mt-0.5 leading-relaxed">
            These active reports look related. You can still send yours — we&apos;ll connect them for the crew.
          </p>
        </div>
      </div>

      <ul className="space-y-2">
        {matches.map(({ report, reasons }) => (
          <li
            key={report.id}
            className="rounded-xl border border-amber-200/80 bg-white/80 px-3 py-2.5 min-w-0"
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-mono font-medium text-slate-500">{report.report_code}</span>
              <StatusBadge status={report.status} />
              {reasons?.length > 0 && (
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700">
                  • {reasons.join(' · ')}
                </span>
              )}
            </div>
            <p className="text-sm font-semibold text-slate-800 mt-1 break-words">{report.title}</p>
            <p className="text-xs text-slate-500 mt-0.5 break-words">{report.location}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
