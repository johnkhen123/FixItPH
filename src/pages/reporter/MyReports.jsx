import { useOutletContext } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useI18n } from '../../i18n/LanguageContext';
import Button from '../../components/ui/Button';
import ReportList from '../../components/reports/ReportList';
import ReportFilters from '../../components/reports/ReportFilters';
import SubmissionScopeToggle from '../../components/reports/SubmissionScopeToggle';

export default function MyReports() {
  const { user } = useAuth();
  const { t } = useI18n();
  const {
    reports, loading, error, reload, list, visible,
    mineOnly, setMineOnly, myCount, openForm, openDetail,
  } = useOutletContext();

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <h3 className="font-bold text-slate-900 text-lg">{user.isGuest ? t('reports.titleGuest') : t('reports.titleMine')}</h3>
          <p className="text-xs text-slate-400 mt-0.5">
            {loading ? t('common.loading') : t('reports.showing', { shown: visible.length, total: reports.length })}
          </p>
        </div>
        <ReportFilters filters={list.filters} setFilter={list.setFilter} reset={list.reset} isFiltered={list.isFiltered} />
      </div>

      <div className="space-y-2">
        <SubmissionScopeToggle
          mineOnly={mineOnly}
          onChange={setMineOnly}
          mineCount={myCount}
          totalCount={list.filtered.length}
        />
        {mineOnly && (
          <p className="text-xs text-slate-400 leading-relaxed">
            {t('reports.scopeNote')}
          </p>
        )}
      </div>

      <ReportList
        reports={visible}
        loading={loading}
        error={error}
        onRetry={reload}
        onSelect={openDetail}
        skeletonRows={4}
        emptyTitle={
          mineOnly
            ? t('reports.emptyMineTitle')
            : reports.length ? t('reports.emptyFilterTitle') : t('reports.emptyNoneTitle')
        }
        emptyDescription={
          mineOnly
            ? t('reports.emptyMineText')
            : reports.length ? t('reports.emptyFilterText') : t('reports.emptyNoneText')
        }
        emptyAction={!mineOnly && !reports.length && <Button onClick={openForm}><Plus className="w-4 h-4" /> {t('reports.emptyAction')}</Button>}
      />
    </div>
  );
}
