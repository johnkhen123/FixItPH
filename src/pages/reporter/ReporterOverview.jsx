import { useNavigate, useOutletContext } from 'react-router-dom';
import { CircleCheck, Clock, FileText, Plus, ChevronRight } from 'lucide-react';
import StatCard from '../../components/ui/StatCard';
import Button from '../../components/ui/Button';
import ReportList from '../../components/reports/ReportList';
import ReportFilters from '../../components/reports/ReportFilters';
import SubmissionScopeToggle from '../../components/reports/SubmissionScopeToggle';
import { useAuth } from '../../context/AuthContext';
import { useI18n } from '../../i18n/LanguageContext';
import { greetingKey, isThisMonth } from '../../utils/format';

export default function ReporterOverview() {
  const { user } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();
  const {
    reports, loading, error, reload, list, visible, pulse, pulseLoading,
    mineOnly, setMineOnly, myCount, openForm, openDetail,
  } = useOutletContext();

  const total = reports.length;
  const resolved = reports.filter((r) => r.status === 'Resolved').length;
  const inProgress = reports.filter((r) => r.status === 'In Progress').length;
  const open = total - resolved;
  const thisMonth = reports.filter((r) => isThisMonth(r.created_at)).length;
  const rate = total ? Math.round((resolved / total) * 100) : 0;
  const firstName = user.isGuest ? '' : (user.full_name || '').split(' ')[0];

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-blue-600 uppercase tracking-wider mb-1">{t('overview.eyebrow')}</p>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 break-words">
            {t(`overview.greeting.${greetingKey()}`)}{firstName ? `, ${firstName}` : ''}.
          </h2>
          <p className="text-sm text-slate-500 mt-1">{t('overview.subtitle')}</p>
        </div>
        <div className="bg-emerald-50/70 border border-emerald-100 px-4 py-3 rounded-2xl flex items-center gap-3 self-start">
          <div className="w-8 h-8 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center">
            <CircleCheck className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-800">{t('overview.pulseTitle')}</h4>
            <p className="text-xs text-slate-500">
              {pulseLoading
                ? t('common.loading')
                : pulse === 1
                  ? t('overview.pulseTextOne')
                  : t('overview.pulseText', { count: pulse ?? 0 })}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <StatCard loading={loading} label={t('overview.total')} value={total} hint={t('overview.totalHint', { count: thisMonth })} icon={FileText} tone="blue" />
        <StatCard loading={loading} label={t('overview.open')} value={open} hint={t('overview.openHint', { count: inProgress })} icon={Clock} tone="amber" />
        <StatCard loading={loading} label={t('overview.resolved')} value={resolved} hint={t('overview.resolvedHint', { rate })} icon={CircleCheck} tone="emerald" />
      </div>

      <div className="bg-blue-600 rounded-2xl p-5 sm:p-6 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg shadow-blue-500/20">
        <div>
          <h3 className="text-lg font-bold">{t('overview.ctaTitle')}</h3>
          <p className="text-sm text-blue-100 mt-0.5">{t('overview.ctaText')}</p>
        </div>
        <button onClick={openForm} className="w-full sm:w-auto min-h-12 bg-white text-blue-600 hover:bg-blue-50 font-semibold text-sm px-5 py-3 rounded-xl shadow-sm flex items-center justify-center gap-2 transition-colors">
          <Plus className="w-4 h-4" /> {t('overview.ctaButton')}
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h3 className="font-bold text-slate-900 text-lg">{user.isGuest ? t('overview.recentGuest') : t('overview.recentMine')}</h3>
            <p className="text-xs text-slate-400 mt-0.5">{t('overview.recentSub')}</p>
          </div>
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:gap-3">
            <ReportFilters filters={list.filters} setFilter={list.setFilter} reset={list.reset} isFiltered={list.isFiltered} />
            <button onClick={() => navigate('/reporter/reports')} className="min-h-11 px-1 text-sm sm:text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 whitespace-nowrap">
              {t('common.viewAll')} <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <SubmissionScopeToggle
            mineOnly={mineOnly}
            onChange={setMineOnly}
            mineCount={myCount}
            totalCount={list.filtered.length}
          />
          <p className="text-xs text-slate-400">
            {mineOnly ? t('overview.scopeMine') : t('overview.scopeAll')}
          </p>
        </div>

        <ReportList
          reports={visible.slice(0, 5)}
          loading={loading}
          error={error}
          onRetry={reload}
          onSelect={openDetail}
          emptyTitle={
            mineOnly
              ? t('overview.emptyMineTitle')
              : total ? t('overview.emptyFilterTitle') : t('overview.emptyNoneTitle')
          }
          emptyDescription={
            mineOnly
              ? t('overview.emptyMineText')
              : total ? t('overview.emptyFilterText') : t('overview.emptyNoneText')
          }
          emptyAction={!mineOnly && !total && <Button onClick={openForm}><Plus className="w-4 h-4" /> {t('overview.emptyAction')}</Button>}
        />
      </div>
    </>
  );
}
