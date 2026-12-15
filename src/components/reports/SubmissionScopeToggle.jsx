import { useI18n } from '../../i18n/LanguageContext';

/**
 * Switches between the full community feed and the reports this browser submitted.
 * Used in the Community Reporter portal.
 */
export default function SubmissionScopeToggle({ mineOnly, onChange, mineCount = 0, totalCount = 0 }) {
  const { t } = useI18n();
  const base =
    'inline-flex min-h-11 flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs sm:text-[13px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50';
  const on = 'bg-white text-blue-700 shadow-sm';
  const off = 'text-slate-500 hover:text-slate-800';

  return (
    <div
      role="group"
      aria-label={t('scope.group')}
      className="flex w-full sm:w-auto items-stretch gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1"
    >
      <button
        type="button"
        aria-pressed={!mineOnly}
        onClick={() => onChange(false)}
        className={`${base} ${mineOnly ? off : on}`}
      >
        {t('scope.all')}
        <span className="tabular-nums text-[11px] font-bold text-slate-400">{totalCount}</span>
      </button>
      <button
        type="button"
        aria-pressed={mineOnly}
        onClick={() => onChange(true)}
        disabled={!mineCount}
        title={mineCount ? t('scope.mineHint') : t('scope.mineHintEmpty')}
        className={`${base} ${mineOnly ? on : off}`}
      >
        {t('scope.mine')}
        <span className="tabular-nums text-[11px] font-bold text-slate-400">{mineCount}</span>
      </button>
    </div>
  );
}
