import { Check, MapPin } from 'lucide-react';
import Modal from '../ui/Modal';
import { PriorityBadge, StatusBadge } from '../ui/Badges';
import GoogleMapsLink from '../location/GoogleMapsLink';
import ReporterContactBox from './ReporterContactBox';
import ReportPhotos from './ReportPhotos';
import ReportReactions from './ReportReactions';
import { ReportEstimate } from './CostEstimate';
import { useAuth } from '../../context/AuthContext';
import { canViewEstimate } from '../../utils/estimator';
import { formatDate, formatDateTime, isOverdue } from '../../utils/format';

function Timeline({ report }) {
  const wo = report.work_order;
  const steps = [
    { label: 'Submitted', at: report.created_at, done: true, note: report.reporter_name || report.reporter?.full_name ? `by ${report.reporter_name || report.reporter.full_name}` : '' },
    { label: 'Assigned', at: wo?.assigned_at, done: !!wo, note: wo ? `to ${wo.assignee?.full_name || 'staff'}` : 'Waiting for assignment' },
    { label: 'In progress', at: wo?.started_at, done: !!wo?.started_at, note: wo?.started_at ? '' : 'Work has not started yet' },
    { label: 'Resolved', at: wo?.completed_at || report.resolved_at, done: report.status === 'Resolved', note: '' },
  ];
  return (
    <ol className="space-y-3">
      {steps.map((s) => (
        <li key={s.label} className="flex items-start gap-3">
          <span className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${s.done ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-300'}`}>
            {s.done ? <Check className="w-3 h-3" /> : <span className="w-1.5 h-1.5 rounded-full bg-current" />}
          </span>
          <div className="text-sm">
            <p className={s.done ? 'font-semibold text-slate-800' : 'text-slate-400'}>
              {s.label} {s.note && <span className="font-normal text-slate-400">{s.note}</span>}
            </p>
            {s.done && s.at && <p className="text-xs text-slate-400">{formatDateTime(s.at)}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}

export default function ReportDetailModal({ report, onClose, footer, extra, onUpdated }) {
  const { user } = useAuth();
  const showEstimate = canViewEstimate(user);
  const wo = report.work_order;
  const res = wo?.resolution;

  return (
    <Modal
      size="lg"
      title={report.title}
      subtitle={`${report.report_code} • ${report.category?.name || 'Uncategorized'}`}
      onClose={onClose}
      footer={footer}
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={report.status} />
          <PriorityBadge priority={report.priority} />
          {wo && isOverdue(wo.due_date, wo.status) && (
            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-red-100 text-red-700 uppercase">Overdue</span>
          )}
        </div>

        {report.status === 'Reopened' && (
          <div className="rounded-xl border border-orange-200 bg-orange-50 px-3.5 py-2.5 text-sm text-orange-800 leading-relaxed">
            This fix was reopened — the repair is being re-checked by the maintenance team.
          </div>
        )}

        {extra}

        {/* Cost estimates are for Admin / Maintenance Staff only. */}
        {showEstimate && <ReportEstimate report={report} onUpdated={onUpdated} />}

        <ReportReactions report={report} variant="detail" />

        <ReportPhotos report={report} variant="detail" />

        <div>
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Description</p>
          <p className="text-sm text-slate-700 whitespace-pre-wrap break-words">{report.description}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Location</p>
            <p className="text-slate-700 flex items-start gap-1 min-w-0 break-words"><MapPin className="w-4 h-4 mt-0.5 shrink-0 text-slate-400" /><span className="min-w-0 break-words">{report.location}</span></p>
            <GoogleMapsLink location={report.location} className="mt-1.5 py-1 -ml-1 px-1" />
          </div>
          {report.reporter && (
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Reported by</p>
              <p className="text-slate-700 break-words">{report.reporter_name || report.reporter.full_name}</p>
            </div>
          )}
          {wo && (
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Assigned to</p>
              <p className="text-slate-700 break-words">{wo.assignee?.full_name || '—'}</p>
            </div>
          )}
          {wo?.due_date && (
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Due</p>
              <p className="text-slate-700">{formatDate(wo.due_date)}</p>
            </div>
          )}
        </div>

        {/* Contact details are for signed-in Admin / Maintenance Staff only. */}
        {!user.isGuest && <ReporterContactBox report={report} />}

        {wo?.instructions && (
          <div className="bg-slate-50 rounded-xl p-3">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Work instructions</p>
            <p className="text-sm text-slate-700 whitespace-pre-wrap break-words">{wo.instructions}</p>
          </div>
        )}

        {res && (
          <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4 space-y-2">
            <p className="text-xs font-semibold text-emerald-700 uppercase tracking-wider">Resolution</p>
            <p className="text-sm text-slate-700 whitespace-pre-wrap break-words">{res.notes}</p>
            <p className="text-xs text-slate-400">
              {res.resolver?.full_name ? `${res.resolver.full_name} • ` : ''}{formatDateTime(res.resolved_at)}
            </p>

          </div>
        )}

        <div>
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">Progress</p>
          <Timeline report={report} />
        </div>
      </div>
    </Modal>
  );
}
