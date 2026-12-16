import { Check, Languages, Map as MapIcon, Satellite, Smartphone } from 'lucide-react';
import { useI18n } from '../../i18n/LanguageContext';
import { LANGUAGES } from '../../i18n/translations';
import { usePreference } from '../../hooks/usePreference';

const MAP_LAYERS = [
  { value: 'hybrid', icon: Satellite, titleKey: 'settings.satellite', hintKey: 'settings.satelliteHint' },
  { value: 'street', icon: MapIcon, titleKey: 'settings.street', hintKey: 'settings.streetHint' },
];

function OptionCard({ active, icon: Icon, title, hint, onClick, pressedLabel }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      aria-label={pressedLabel}
      onClick={onClick}
      className={`flex w-full items-start gap-3 rounded-xl border p-4 text-left transition-colors ${
        active
          ? 'border-blue-500 bg-blue-50/70 ring-1 ring-blue-500'
          : 'border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50'
      }`}
    >
      <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${active ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
        <Icon className="h-4.5 w-4.5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-start gap-2">
          <span className="min-w-0 break-words text-sm font-semibold text-slate-800">{title}</span>
          {active && <Check className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />}
        </span>
        <span className="mt-0.5 block break-words text-xs leading-relaxed text-slate-500">{hint}</span>
      </span>
    </button>
  );
}

export default function ReporterSettings() {
  const { t, lang, setLang } = useI18n();
  const [mapLayer, setMapLayer] = usePreference('fixitph_map_layer', 'hybrid');

  const card = 'bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 sm:p-6';

  return (
    <>
      <div>
        <p className="text-xs font-semibold text-blue-600 uppercase tracking-wider mb-1">{t('overview.eyebrow')}</p>
        <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">{t('settings.title')}</h2>
        <p className="break-words text-sm text-slate-500 mt-1">{t('settings.subtitle')}</p>
      </div>

      <section className={card}>
        <h3 className="font-bold text-slate-900 text-lg flex items-start gap-2">
          <Languages className="mt-0.5 w-5 h-5 shrink-0 text-blue-600" /> <span className="min-w-0 break-words">{t('settings.language')}</span>
        </h3>
        <p className="break-words text-xs text-slate-500 mt-1">{t('settings.languageHint')}</p>
        <div role="radiogroup" aria-label={t('settings.language')} className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {LANGUAGES.map((option) => (
            <OptionCard
              key={option.code}
              active={lang === option.code}
              icon={Languages}
              title={option.native}
              hint={t(option.hintKey)}
              pressedLabel={option.native}
              onClick={() => setLang(option.code)}
            />
          ))}
        </div>
      </section>

      <section className={card}>
        <h3 className="font-bold text-slate-900 text-lg flex items-start gap-2">
          <MapIcon className="mt-0.5 w-5 h-5 shrink-0 text-blue-600" /> <span className="min-w-0 break-words">{t('settings.mapLayer')}</span>
        </h3>
        <p className="break-words text-xs text-slate-500 mt-1">{t('settings.mapLayerHint')}</p>
        <div role="radiogroup" aria-label={t('settings.mapLayer')} className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {MAP_LAYERS.map((option) => (
            <OptionCard
              key={option.value}
              active={mapLayer === option.value}
              icon={option.icon}
              title={t(option.titleKey)}
              hint={t(option.hintKey)}
              pressedLabel={t(option.titleKey)}
              onClick={() => setMapLayer(option.value)}
            />
          ))}
        </div>
      </section>

      <p className="flex items-start gap-2 text-xs text-slate-400 px-1">
        <Smartphone className="w-4 h-4 shrink-0" /> {t('settings.deviceNote')}
      </p>
    </>
  );
}
