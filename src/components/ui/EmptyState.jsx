import { useI18n } from '../../i18n/LanguageContext';

export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="text-center py-12 px-4">
      {Icon && (
        <div className="w-12 h-12 mx-auto mb-3 bg-slate-100 text-slate-400 rounded-2xl flex items-center justify-center">
          <Icon className="w-6 h-6" />
        </div>
      )}
      <h4 className="font-semibold text-slate-700 text-sm">{title}</h4>
      {description && <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  const { t } = useI18n();
  return (
    <div className="text-center py-10 px-4 bg-red-50/50 border border-red-100 rounded-xl">
      <p className="text-sm font-semibold text-red-700">{t('common.errorTitle')}</p>
      <p className="text-xs text-red-500 mt-1">{message}</p>
      {onRetry && (
        <button onClick={() => onRetry()} className="mt-3 text-xs font-semibold text-red-700 underline">
          {t('common.retry')}
        </button>
      )}
    </div>
  );
}
