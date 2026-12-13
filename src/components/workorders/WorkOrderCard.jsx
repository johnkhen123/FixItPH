import { Banknote, CalendarClock, MapPin, User } from 'lucide-react';
import Button from '../ui/Button';
import { PriorityBadge, StatusBadge } from '../ui/Badges';
import ReportReactions from '../reports/ReportReactions';
import { MaterialsChips } from '../reports/CostEstimate';
import { useAuth } from '../../context/AuthContext';
import { canViewEstimate, parseMaterials } from '../../utils/estimator';
import GoogleMapsLink from '../location/GoogleMapsLink';
import { getCategoryIcon } from '../../utils/categoryIcons';
import { formatDate, formatWhen, isOverdue } from '../../utils/format';

export default function WorkOrderCard({ order, readOnly = false, showAssignee = false, busy = false, onOpen, onStart, onResolve }) {
  const { user } = useAuth();
  const showEstimate = canViewEstimate(user);
  const report = order.report || {};
  const Icon = getCategoryIcon(report.category?.icon);
  const overdue = isOverdue(order.due_date, order.status);
  const materials = parseMaterials(report.needed_materials);

  return (
    <div className="p-4 rounded-xl border border-slate-100 hover:border-blue-200 transition-all space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <button type="button" onClick={onOpen} className="flex items-start gap-4 text-left min-w-0">
          <div className="w-10 h-10 bg-cyan-50 text-cyan-600 rounded-xl flex items-center justify-center shrink-0">
            <Icon className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-mono font-medium text-slate-400">{report.report_code}</span>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">• {report.category?.name || 'Uncategorized'}</span>
            </div>
            <h4 className="font-semibold text-slate-800 text-sm mt-0.5">{report.title}</h4>
            <p className="text-xs text-slate-400 mt-1 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 shrink-0" /> {report.location}
            </p>
          </div>
        </button>
        <div className="flex items-center gap-2 shrink-0">
          <PriorityBadge priority={report.priority} />
          <StatusBadge status={order.status} />
        </div>
      </div>

      {order.instructions && (
        <p className="text-xs text-slate-600 bg-slate-50 rounded-lg px-3 py-2 line-clamp-2">
          <span className="font-semibold">Instructions: </span>{order.instructions}
        </p>
      )}

      {showEstimate && (report.estimated_cost || materials.length > 0) && (
        <div className="rounded-lg border border-blue-100 bg-blue-50/60 px-3 py-2 space-y-1.5">
          <p className="text-xs font-semibold text-slate-700 flex items-start gap-1.5 min-w-0">
            <Banknote className="w-3.5 h-3.5 mt-0.5 shrink-0 text-blue-700" />
            <span className="break-words">Estimate: {report.estimated_cost || 'not set'}</span>
          </p>
          <MaterialsChips materials={materials} max={4} />
        </div>
      )}

      {order.status === 'Resolved' && report.id && (
        <div className="pt-1">
          <ReportReactions report={{ ...report, status: 'Resolved' }} readOnly />
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
          {showAssignee && <span className="flex items-center gap-1"><User className="w-3.5 h-3.5" />{order.assignee?.full_name || 'Unassigned'}</span>}
          <span>Assigned {formatWhen(order.assigned_at)}</span>
          {order.due_date && (
            <span className={`flex items-center gap-1 ${overdue ? 'text-red-600 font-semibold' : ''}`}>
              <CalendarClock className="w-3.5 h-3.5" /> Due {formatDate(order.due_date)}{overdue && ' (overdue)'}
            </span>
          )}
          {order.status === 'Resolved' && <span>Resolved {formatWhen(order.completed_at)}</span>}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <GoogleMapsLink location={report.location} compact className="px-1.5 py-1" />
          <Button size="sm" variant="secondary" onClick={onOpen}>Details</Button>
          {!readOnly && order.status === 'Pending' && (
            <Button size="sm" loading={busy} onClick={onStart}>Start work</Button>
          )}
          {!readOnly && order.status === 'In Progress' && (
            <Button size="sm" variant="success" disabled={busy} onClick={onResolve}>Mark resolved</Button>
          )}
        </div>
      </div>
    </div>
  );
}
