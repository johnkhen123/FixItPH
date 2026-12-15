import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Camera, ClipboardCheck, MapPin, Phone, Send, Wrench } from 'lucide-react';
import { PRIORITY_GUIDE, PRIORITY_STYLES } from '../../utils/constants';
import { useI18n } from '../../i18n/LanguageContext';
import { priorityLabel } from '../../i18n/labels';
import { useAppSettings } from '../../hooks/useAppSettings';

const STEPS = [
  { icon: Send, title: 'help.step1Title', text: 'help.step1Text' },
  { icon: MapPin, title: 'help.step2Title', text: 'help.step2Text' },
  { icon: ClipboardCheck, title: 'help.step3Title', text: 'help.step3Text' },
  { icon: Wrench, title: 'help.step4Title', text: 'help.step4Text' },
];

const FAQ = [
  ['help.faq1Q', 'help.faq1A'],
  ['help.faq2Q', 'help.faq2A'],
  ['help.faq3Q', 'help.faq3A'],
  ['help.faq4Q', 'help.faq4A'],
];

const TIPS = ['help.tip1', 'help.tip2', 'help.tip3', 'help.tip4', 'help.tip5'];

const PRIORITY_TEXT = {
  Critical: 'help.priorityCritical',
  High: 'help.priorityHigh',
  Medium: 'help.priorityMedium',
  Low: 'help.priorityLow',
};

export default function HelpGuidelines() {
  const { hash } = useLocation();
  const { t } = useI18n();
  const { settings } = useAppSettings();
  const contacts = settings.emergency_contacts;

  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [hash]);

  const card = 'bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 sm:p-6';

  return (
    <>
      <div>
        <p className="text-xs font-semibold text-blue-600 uppercase tracking-wider mb-1">{t('overview.eyebrow')}</p>
        <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">{t('help.title')}</h2>
        <p className="text-sm text-slate-500 mt-1">{t('help.subtitle')}</p>
      </div>

      <section id="emergency" className="bg-red-50/60 border border-red-100 rounded-2xl p-5 sm:p-6 scroll-mt-24">
        <h3 className="font-bold text-red-800 text-lg flex items-center gap-2"><Phone className="w-5 h-5" /> {t('help.emergencyTitle')}</h3>
        <p className="text-xs text-red-700/80 mt-1">{t('help.emergencyText')}</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-4">
          {contacts.map((c) => (
            <div key={c.name} className="bg-white rounded-xl border border-red-100 p-4">
              <p className="text-sm font-semibold text-slate-800">{c.name}</p>
              {c.number ? (
                <a href={`tel:${c.number}`} className="text-2xl font-bold text-red-600 block mt-1">{c.number}</a>
              ) : (
                <p className="text-sm font-medium text-slate-400 mt-1">{t('help.numberNotSet')}</p>
              )}
              <p className="text-xs text-slate-500 mt-1">{c.note}</p>
            </div>
          ))}
        </div>
      </section>

      <section className={card}>
        <h3 className="font-bold text-slate-900 text-lg mb-4">{t('help.howTitle')}</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <div key={title} className="space-y-2">
              <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center"><Icon className="w-5 h-5" /></div>
              <p className="text-sm font-semibold text-slate-800">{i + 1}. {t(title)}</p>
              <p className="text-xs text-slate-500 leading-relaxed">{t(text)}</p>
            </div>
          ))}
        </div>
      </section>

      <section className={card}>
        <h3 className="font-bold text-slate-900 text-lg mb-4">{t('help.priorityTitle')}</h3>
        <div className="space-y-3">
          {PRIORITY_GUIDE.map((p) => (
            <div key={p.level} className="flex items-start gap-3">
              <span className={`text-[10px] font-bold px-2 py-1 rounded uppercase w-16 text-center shrink-0 ${PRIORITY_STYLES[p.level].badge}`}>{priorityLabel(t, p.level)}</span>
              <p className="text-sm text-slate-600">{t(PRIORITY_TEXT[p.level])}</p>
            </div>
          ))}
        </div>
      </section>

      <section className={card}>
        <h3 className="font-bold text-slate-900 text-lg mb-3 flex items-center gap-2"><Camera className="w-5 h-5 text-blue-600" /> {t('help.tipsTitle')}</h3>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-600">
          {TIPS.map((key) => <li key={key}>{t(key)}</li>)}
        </ul>
      </section>

      <section className={card}>
        <h3 className="font-bold text-slate-900 text-lg mb-3">{t('help.faqTitle')}</h3>
        <div className="divide-y divide-slate-100">
          {FAQ.map(([q, a]) => (
            <details key={q} className="py-3 group">
              <summary className="cursor-pointer text-sm font-semibold text-slate-800 list-none flex justify-between gap-4">
                {t(q)}<span className="text-slate-400 group-open:rotate-45 transition-transform">+</span>
              </summary>
              <p className="text-sm text-slate-500 mt-2">{t(a)}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
