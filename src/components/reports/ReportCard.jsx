import { Banknote, ChevronRight, MapPin } from 'lucide-react';
import { PriorityBadge, StatusBadge } from '../ui/Badges';
import ReportPhotos from './ReportPhotos';
import ReportReactions from './ReportReactions';
import { useAuth } from '../../context/AuthContext';
import { useI18n } from '../../i18n/LanguageContext';
import { getCategoryIcon } from '../../utils/categoryIcons';
import { canViewEstimate } from '../../utils/estimator';
import { formatWhen } from '../../utils/format';

export default function ReportCard({ report, onClick, showReporter = false, footer }) {
  const { user } = useAuth();
  const { t } = useI18n();
  const showEstimate = canViewEstimate(user);
  const Icon = getCategoryIcon(report.category?.icon);
  return (
    <div className="rounded-xl border border-slate-100 hover:border-blue-200 hover:bg-blue-50/20 transition-all">
      <button type="button" onClick={onClick} className="w-full min-w-0 text-left p-4 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <div className="w-10 h-10 bg-cyan-50 text-cyan-600 rounded-xl flex items-center justify-center shrink-0">
              <Icon className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-mono font-medium text-slate-400">{report.report_code}</span>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">• {report.category?.name || t('card.uncategorized')}</span>
              </div>
              <h4 className="font-semibold text-slate-800 text-sm mt-0.5 truncate">{report.title}</h4>
              <p className="text-xs text-slate-400 mt-1 flex items-center gap-1 flex-wrap">
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <span className="min-w-0 break-words">{report.location}</span>
                <span>• {formatWhen(report.created_at)}</span>
                {showReporter && report.reporter && <span>• {t('card.by')} {report.reporter.full_name}</span>}
              </p>
              {showEstimate && report.estimated_cost && (
                <p className="text-xs font-medium text-slate-500 mt-1 flex items-center gap-1 min-w-0">
                  <Banknote className="w-3.5 h-3.5 shrink-0 text-blue-600" />
                  <span className="break-words">{t('card.estimate')} {report.estimated_cost}</span>
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <PriorityBadge priority={report.priority} />
            <StatusBadge status={report.status} />
            <ChevronRight className="w-5 h-5 text-slate-300 hidden sm:block" />
          </div>
        </div>
        <ReportPhotos report={report} />
      </button>
      {report.status === 'Resolved' && (
        <div className="px-3 sm:px-4 pb-3">
          <ReportReactions report={report} />
        </div>
      )}
      {footer && <div className="px-4 pb-3 pt-3 border-t border-slate-100">{footer}</div>}
    </div>
  );
}
