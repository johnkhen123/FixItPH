import { useState } from 'react';
import { Clock } from 'lucide-react';

/**
 * Shared Before & After photo showcase.
 * - Before = reports.image_url
 * - After  = resolution.proof_url, labelled as the previous repair when the report
 *   has been reopened (the resolution row is kept on reopen).
 *
 * The Before photo always keeps its half-width, cropped proportions: while the report is
 * still open the After column shows a dashed "Pending resolution" slot instead of letting
 * the Before image stretch across the whole card. Renders nothing when no photo exists at
 * all, and hides any image that fails to load.
 */
export default function ReportPhotos({ report, variant = 'thumbnail' }) {
  const [failed, setFailed] = useState({});
  const title = report?.title || 'report';

  const before = typeof report?.image_url === 'string' && report.image_url.trim() ? report.image_url.trim() : null;
  const afterUrl = report?.work_order?.resolution?.proof_url;
  const after = typeof afterUrl === 'string' && afterUrl.trim() ? afterUrl.trim() : null;

  const showBefore = !!before && !failed.before;
  const showAfter = !!after && !failed.after;

  if (!showBefore && !showAfter) return null;

  const height = variant === 'detail' ? 'h-44 sm:h-56' : 'h-28 sm:h-32';
  const isResolved = report?.status === 'Resolved';
  // A reopened report still shows the earlier repair photo, clearly marked as such.
  const afterLabel = isResolved ? 'After' : 'After · previous fix';
  const badgeBase =
    'absolute top-2 left-2 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full shadow-sm';

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
      {showBefore && (
        <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
          <img
            src={before}
            alt={`Before photo for ${title}`}
            loading="lazy"
            onError={() => setFailed((prev) => ({ ...prev, before: true }))}
            className={`w-full ${height} object-cover`}
          />
          <span className={`${badgeBase} bg-slate-900/70 text-white`}>Before</span>
        </div>
      )}

      {showAfter ? (
        <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
          <img
            src={after}
            alt={`After photo for ${title}`}
            loading="lazy"
            onError={() => setFailed((prev) => ({ ...prev, after: true }))}
            className={`w-full ${height} object-cover`}
          />
          <span className={`${badgeBase} bg-emerald-600 text-white`}>{afterLabel}</span>
        </div>
      ) : (
        showBefore && (
          <div
            className={`relative flex ${height} flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-3 text-center`}
          >
            <span className={`${badgeBase} border border-slate-200 bg-white/90 text-slate-400`}>After</span>
            <Clock className="w-4 h-4 text-slate-300" />
            <p className="text-[11px] font-medium text-slate-400">
              {isResolved ? 'No after photo yet' : 'Pending resolution'}
            </p>
          </div>
        )
      )}
    </div>
  );
}
